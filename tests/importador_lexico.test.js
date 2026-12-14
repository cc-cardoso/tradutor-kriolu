/**
 * Testes da ingestão automática do léxico (data/lexico.csv -> migração SQL).
 * Execução: npm run test:import
 */
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { inicializarBaseDados } = require('../database/init');
const { Database, DB_PATH } = require('../database/db');
const RepositorioDicionario = require('../src/models/RepositorioDicionario');
const NormalizadorALUPEC = require('../src/models/NormalizadorALUPEC');
const ImportadorLexico = require('../src/models/ImportadorLexico');

async function executar() {
  console.log('=== TESTES DE INGESTÃO AUTOMÁTICA DO LÉXICO ===');
  await inicializarBaseDados();

  const db = new Database(DB_PATH);
  const repositorio = new RepositorioDicionario(db, 'STG');
  const entradas = await repositorio.listarTodasEntradas();
  const normalizador = new NormalizadorALUPEC(
    await repositorio.obterRegrasAtivas(),
    entradas.map((entrada) => entrada.kriolu_alupec)
  );
  const csvCanonico = path.join(__dirname, '..', 'data', 'lexico.csv');
  const temporario = fs.mkdtempSync(path.join(os.tmpdir(), 'tradutor-import-'));

  try {
    // 1. O CSV canónico está sincronizado com a base
    const importador = new ImportadorLexico({
      repositorio,
      normalizador,
      caminhoCsv: csvCanonico,
      diretorioMigracoes: path.join(temporario, 'migracoes-sincronizado'),
    });

    const registros = await importador.carregar();
    assert.strictEqual(registros.length, entradas.length);
    const { erros, avisos } = await importador.validar();
    assert.deepStrictEqual(erros, []);
    // Colisões históricas conhecidas (ex.: "da"/"dos" em "di") são avisos, não erros.
    assert.ok(avisos.every((aviso) => aviso.includes('colide')));
    const alteracoes = await importador.calcularAlteracoes();
    assert.strictEqual(alteracoes.insercoes.length, 0);
    assert.strictEqual(alteracoes.atualizacoes.length, 0);
    assert.strictEqual(importador.gerarMigracao(alteracoes), null);
    console.log(`[OK] CSV canónico: ${registros.length} entradas, sem alterações pendentes.`);

    // 2. Validação rejeita fonte inexistente e formas duplicadas
    const baseCsv = fs.readFileSync(csvCanonico, 'utf8').trimEnd().split('\n');
    const csvInvalido = path.join(temporario, 'invalido.csv');
    fs.writeFileSync(
      csvInvalido,
      [
        ...baseCsv,
        'STG,FONTE_INEXISTENTE,palavra_teste,,teste,substantivo,',
        'STG,LANG2012,palavra_teste,,teste,substantivo,',
      ].join('\n') + '\n',
      'utf8'
    );

    const invalido = new ImportadorLexico({
      repositorio,
      normalizador,
      caminhoCsv: csvInvalido,
      diretorioMigracoes: path.join(temporario, 'migracoes-invalido'),
    });
    await invalido.carregar();
    const validacao = await invalido.validar();
    assert.ok(validacao.erros.some((erro) => erro.includes('FONTE_INEXISTENTE')));
    assert.ok(validacao.erros.some((erro) => erro.includes('duplicada')));
    await assert.rejects(() => invalido.executar());
    console.log('[OK] Validação: fonte inexistente e duplicados rejeitados.');

    // 3. Uma nova entrada gera uma migração aplicável e idempotente
    const csvNovo = path.join(temporario, 'novo.csv');
    fs.writeFileSync(
      csvNovo,
      [...baseCsv, 'STG,LANG2012,palavra_teste_importacao,,teste de importação,substantivo,'].join('\n') + '\n',
      'utf8'
    );

    const comNovo = new ImportadorLexico({
      repositorio,
      normalizador,
      caminhoCsv: csvNovo,
      diretorioMigracoes: path.join(temporario, 'migracoes-novo'),
    });
    const resultado = await comNovo.executar();
    assert.ok(resultado.migracao);
    assert.strictEqual(resultado.insercoes, 1);

    const sql = fs.readFileSync(resultado.migracao, 'utf8');
    assert.ok(sql.includes('INSERT INTO entradas_dicionario'));
    assert.ok(sql.includes('palavra_teste_importacao'));

    const caminhoTempDb = path.join(temporario, 'base-teste.sqlite');
    await inicializarBaseDados(caminhoTempDb);
    const dbTemp = new Database(caminhoTempDb);
    try {
      await dbTemp.exec(sql);
      await dbTemp.exec(sql); // a migração deve ser idempotente
      const total = await dbTemp.get('SELECT COUNT(*) AS total FROM entradas_dicionario');
      assert.strictEqual(total.total, entradas.length + 1);
      const encontrada = await dbTemp.get(
        "SELECT portugues FROM entradas_dicionario WHERE kriolu_alupec = 'palavra_teste_importacao'"
      );
      assert.strictEqual(encontrada.portugues, 'teste de importação');
    } finally {
      await dbTemp.close();
    }
    console.log('[OK] Migração gerada, aplicada duas vezes e com +1 entrada.');

    console.log('=== TODOS OS TESTES DE INGESTÃO AUTOMÁTICA PASSARAM ===');
  } finally {
    await db.close();
    fs.rmSync(temporario, { recursive: true, force: true });
  }
}

executar().catch((erro) => {
  console.error('[FALHA]', erro.message);
  process.exit(1);
});
