/**
 * Comando: npm run db:import
 *
 * Lê data/lexico.csv (fonte canónica), valida-o e gera — quando há alterações —
 * uma migração append-only em database/migrations/. O push dessa migração em
 * main dispara o deploy automático na Vercel, onde a base é recriada com ela.
 */
const path = require('path');
const { inicializarBaseDados } = require('./init');
const { Database, DB_PATH } = require('./db');
const RepositorioDicionario = require('../src/models/RepositorioDicionario');
const NormalizadorALUPEC = require('../src/models/NormalizadorALUPEC');
const ImportadorLexico = require('../src/models/ImportadorLexico');

async function importar() {
  await inicializarBaseDados();

  const db = new Database(DB_PATH);
  try {
    const repositorio = new RepositorioDicionario(db, 'STG');
    const entradas = await repositorio.listarTodasEntradas();
    const normalizador = new NormalizadorALUPEC(
      await repositorio.obterRegrasAtivas(),
      entradas.map((entrada) => entrada.kriolu_alupec)
    );

    const importador = new ImportadorLexico({
      repositorio,
      normalizador,
      caminhoCsv: path.join(__dirname, '..', 'data', 'lexico.csv'),
      diretorioMigracoes: path.join(__dirname, 'migrations'),
    });

    const resultado = await importador.executar();

    console.log(`[IMPORT] ${resultado.total} entradas validadas em data/lexico.csv.`);
    for (const aviso of resultado.avisos) {
      console.warn(`[IMPORT][AVISO] ${aviso}`);
    }

    if (resultado.migracao) {
      console.log(
        `[IMPORT] Migração criada: ${path.relative(process.cwd(), resultado.migracao)} ` +
          `(novas: ${resultado.insercoes}, atualizações: ${resultado.atualizacoes}).`
      );
      console.log('[IMPORT] Corre npm run db:init e valida antes de fazer push.');
    } else {
      console.log('[IMPORT] Sem alterações pendentes — base e CSV estão sincronizados.');
    }

    return resultado;
  } finally {
    await db.close();
  }
}

if (require.main === module) {
  importar().catch((erro) => {
    console.error('[IMPORT] Falha:', erro.message);
    process.exit(1);
  });
}

module.exports = { importar };
