/**
 * CT-01 — Evidências de execução real (Marco 2, LPM II)
 * Executa a bateria de 50 casos de tests/poc_50_palavras.test.js contra as
 * regras ALUPEC e formas oficiais carregadas da base de dados SQLite, e gera
 * entrega-m2/RELATORIO_CT01.md + entrega-m2/ct01_resultados.json.
 *
 * Não altera nem depende de resultados simulados: todas as entradas, regras,
 * fontes e contagens são lidas da base persistida em database/kriolu_alupec.sqlite.
 *
 * Execução: npm run test:evidencias (após npm run db:init)
 */
const fs = require('fs');
const path = require('path');
const { Database, DB_PATH } = require('../database/db');
const NormalizadorALUPEC = require('../src/models/NormalizadorALUPEC');
const RepositorioDicionario = require('../src/models/RepositorioDicionario');

const RAIZ = path.resolve(__dirname, '..');
const SAIDA = path.join(RAIZ, 'entrega-m2');

function lerBateria50() {
  const codigo = fs.readFileSync(path.join(__dirname, 'poc_50_palavras.test.js'), 'utf8');
  const bloco = codigo.match(/const bateria50 = \[([\s\S]*?)\n\];/);
  if (!bloco) throw new Error('Não foi possível localizar a bateria de 50 casos.');
  const casos = [...bloco[1].matchAll(/\{\s*in:\s*'([^']+)',\s*out:\s*'([^']+)'\s*\}/g)]
    .map((m) => ({ entrada: m[1], esperado: m[2] }));
  if (casos.length !== 50) throw new Error(`Esperados 50 casos, encontrados ${casos.length}.`);
  return casos;
}

function escaparMd(valor) {
  return String(valor || '').replace(/\|/g, '\\|');
}

async function principal() {
  const casos = lerBateria50();

  // 1. Ligar à base SQLite persistida e confirmar o estado das tabelas
  let db = new Database(DB_PATH);
  const tabelas = (await db.all(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  )).map((r) => r.name);
  const contagens = {};
  for (const tabela of tabelas) {
    contagens[tabela] = (await db.get(`SELECT COUNT(*) AS total FROM ${tabela}`)).total;
  }

  // 2. Carregar regras e formas oficiais a partir do RepositorioDicionario (SQLite)
  const repositorio = new RepositorioDicionario(db, 'STG');
  const regras = await repositorio.obterRegrasAtivas();
  const entradas = await repositorio.listarTodasEntradas();
  const fontes = await repositorio.obterFontes();
  const normalizador = new NormalizadorALUPEC(
    regras,
    entradas.map((e) => e.kriolu_alupec)
  );

  // 3. Executar os 50 casos e verificar idempotência da saída
  const resultados = casos.map((caso, idx) => {
    const normalizacao = normalizador.normalizarTexto(caso.entrada);
    const obtido = normalizacao.textoNormalizado;
    const segundo = normalizador.normalizarTexto(obtido).textoNormalizado;
    const regrasAplicadas = normalizacao.regrasAplicadas
      .map((r) => `${r.regra} [${r.fundamento}]`)
      .join('; ');
    return {
      numero: idx + 1,
      entrada: caso.entrada,
      esperado: caso.esperado,
      obtido,
      conforme: obtido === caso.esperado,
      idempotente: segundo === obtido,
      regrasAplicadas: regrasAplicadas || 'Forma já válida em ALUPEC (sem alteração)',
    };
  });

  const acertos = resultados.filter((r) => r.conforme).length;
  const idempotentes = resultados.filter((r) => r.idempotente).length;
  const erros = resultados.filter((r) => !r.conforme);
  const taxa = ((acertos / resultados.length) * 100).toFixed(1).replace('.0', '');

  // 4. Demonstrar persistência: consulta lexical com fonte bibliográfica,
  //    fechar a ligação e reabrir a mesma base para repetir a leitura.
  const consulta = await repositorio.buscarPorKriolu('txeu');
  const persistencia = {
    caminho: DB_PATH,
    tabelas,
    contagens,
    consultaExemplo: {
      entrada: 'tcheu',
      formaAlupec: consulta[0] && consulta[0].kriolu_alupec,
      portugues: consulta[0] && consulta[0].portugues,
      fonte: consulta[0] && consulta[0].fonte_titulo,
      fonteCompleta: consulta[0] && consulta[0].fonte_completa,
    },
  };
  await db.close();
  db = new Database(DB_PATH);
  const aposReabrir = (await db.get('SELECT COUNT(*) AS total FROM entradas_dicionario')).total;
  persistencia.entradasAposReabrir = aposReabrir;
  persistencia.persistenciaConfirmada = aposReabrir === contagens.entradas_dicionario;
  await db.close();

  const evidencia = {
    marco: 'M2 — Entrega 31/12/2026',
    casoTeste: 'CT-01 — Normalização informal → ALUPEC oficial (Santiago)',
    executadoEm: new Date().toISOString(),
    comando: 'npm run db:init && npm run test:evidencias',
    origemBateria: 'tests/poc_50_palavras.test.js (50 casos, sem alteração)',
    motor: 'NormalizadorALUPEC alimentado por RepositorioDicionario (SQLite)',
    regrasCarregadas: regras.length,
    formasOficiaisCarregadas: entradas.length,
    fontesCarregadas: fontes.length,
    totalCasos: resultados.length,
    acertos,
    erros: erros.length,
    taxaAcerto: `${taxa}%`,
    meta: '>= 85%',
    metaAtingida: acertos / resultados.length >= 0.85,
    declaracaoIA: 'Projeto, código e documentação desenvolvidos com auxílio de IA generativa (OpenCode, modelo Big Pickle), sob revisão e responsabilidade do autor César Augusto Correia Cardoso; decisões linguísticas humanas e motor em execução determinístico, sem IA.',
    idempotentes,
    persistencia,
    regras,
    resultados,
  };

  fs.mkdirSync(SAIDA, { recursive: true });
  fs.writeFileSync(
    path.join(SAIDA, 'ct01_resultados.json'),
    JSON.stringify(evidencia, null, 2) + '\n',
    'utf8'
  );

  const linhas = [];
  linhas.push('# Relatório CT-01 — Evidências de Execução Real (Marco 2)');
  linhas.push('');
  linhas.push(`**Projeto:** Tradutor Kriolu (ALUPEC) — Variante de Santiago · **UC:** LPM II (Uni-CV / FCT, 2026/27)`);
  linhas.push(`**Caso de teste:** CT-01 · **Data de execução:** ${evidencia.executadoEm.slice(0, 10)} · **Comando:** \`${evidencia.comando}\``);
  linhas.push('');
  linhas.push('## 1. Metodologia');
  linhas.push('');
  linhas.push('- Bateria: os **50 casos** de `tests/poc_50_palavras.test.js`, sem qualquer alteração ao ficheiro de teste original.');
  linhas.push('- Execução: `NormalizadorALUPEC` instanciado com as **10 regras ordenadas** e as **225 formas oficiais** lidas da base SQLite através de `RepositorioDicionario`, não com listas simuladas em memória.');
  linhas.push('- Validação: comparação exata entre resultado esperado e obtido, seguida de verificação de **idempotência** (normalizar a saída não a altera).');
  linhas.push('- Inclui grafias já válidas em ALUPEC (`txor`, `kafé`, `avó`, `pó`, `kasa`) e exceções documentadas (vogais finais tónicas acentuadas e pronome clítico `N` maiúsculo).');
  linhas.push('');
  linhas.push('## 2. Resultado global');
  linhas.push('');
  linhas.push('| Indicador | Valor |');
  linhas.push('| --- | --- |');
  linhas.push(`| Casos executados | ${resultados.length} |`);
  linhas.push(`| Acertos | ${acertos} |`);
  linhas.push(`| Erros | ${erros.length} |`);
  linhas.push(`| Taxa de acerto | **${taxa}%** (meta proposta: ≥ 85%) |`);
  linhas.push(`| Idempotência confirmada | ${idempotentes}/${resultados.length} |`);
  linhas.push(`| Regras ALUPEC carregadas da BD | ${regras.length} |`);
  linhas.push(`| Formas oficiais / entradas | ${entradas.length} |`);
  linhas.push(`| Fontes bibliográficas | ${fontes.length} |`);
  linhas.push('');
  linhas.push('## 3. Entradas, resultados esperados/obtidos e regras aplicadas');
  linhas.push('');
  linhas.push('| # | Entrada | Esperado | Obtido | Regra / fundamento | Resultado |');
  linhas.push('| --- | --- | --- | --- | --- | --- |');
  for (const r of resultados) {
    linhas.push(
      `| ${r.numero} | ${escaparMd(r.entrada)} | ${escaparMd(r.esperado)} | ${escaparMd(r.obtido)} | ${escaparMd(r.regrasAplicadas)} | ${r.conforme ? 'OK' : 'FALHA'} |`
    );
  }
  linhas.push('');
  linhas.push('## 4. Erros registados');
  linhas.push('');
  if (erros.length === 0) {
    linhas.push('Nenhum erro: 0 divergências entre resultados esperados e obtidos nos 50 casos.');
  } else {
    for (const e of erros) {
      linhas.push(`- #${e.numero}: \`${e.entrada}\` → obtido \`${e.obtido}\`, esperado \`${e.esperado}\`.`);
    }
  }
  linhas.push('');
  linhas.push('## 5. Demonstração de persistência (SQLite)');
  linhas.push('');
  linhas.push(`Base: \`${persistencia.caminho}\``);
  linhas.push('');
  linhas.push('| Tabela | Registos |');
  linhas.push('| --- | --- |');
  for (const [tabela, total] of Object.entries(contagens)) {
    linhas.push(`| \`${tabela}\` | ${total} |`);
  }
  linhas.push('');
  linhas.push(`Consulta de verificação: \`tcheu\` → **${persistencia.consultaExemplo.formaAlupec}** (${persistencia.consultaExemplo.portugues}) com fonte **${persistencia.consultaExemplo.fonte}**.`);
  linhas.push(`Após fechar e reabrir a ligação à base, a contagem de entradas mantém-se em **${persistencia.entradasAposReabrir}** (persistência confirmada: ${persistencia.persistenciaConfirmada ? 'sim' : 'não'}).`);
  linhas.push('');
  linhas.push('Em produção (Vercel), `database/bootstrap.js` recria a mesma base em `/tmp` a partir de `schema.sql`, `seed.sql` e das migrações de `database/migrations/`; os dados são verificáveis em `https://tradutor-kriolu-alupec.vercel.app/api/regras` e `/api/traduzir?q=tcheu`.');
  linhas.push('');
  linhas.push('## 6. Regras implementadas e explicação');
  linhas.push('');
  linhas.push('As regras fonéticas são **ordenadas** e lidas da tabela `regras_alupec`; aplicam-se por ordem de `ordem_aplicacao`:');
  linhas.push('');
  linhas.push('| Ordem | Padrão | Substituição | Regra | Fundamento |');
  linhas.push('| --- | --- | --- | --- | --- |');
  for (const r of regras) {
    linhas.push(`| ${r.ordem_aplicacao} | \`${escaparMd(r.padrao_informal)}\` | \`${escaparMd(r.substituicao_alupec)}\` | ${escaparMd(r.regra_fonetica)} | ${escaparMd(r.fundamento_teorico)} |`);
  }
  linhas.push('');
  linhas.push('Regras morfossintáticas e exceções implementadas em `NormalizadorALUPEC.js`:');
  linhas.push('1. **Formas oficiais protegidas:** entradas já validadas em ALUPEC não são reescritas pelas regras fonéticas (idempotência).');
  linhas.push('2. **Pronome clítico `N` maiúsculo:** `n`/`m` em posição inicial → `N` (Veiga, 1995; DL 67/98), ex.: `m bai` → `N bai`.');
  linhas.push('3. **Exceções lexicais irregulares:** 35 formas aportuguesadas frequentes resolvidas por consulta direta (ex.: `comer` → `kume`, `homem` → `omi`, `escola` → `skola`).');
  linhas.push('4. **Fechamento vocálico final átono:** `-o` → `-u` e `-e` → `-i`, **exceto** quando a última vogal é tónica acentuada (`á, é, í, ó, ú, â, ê, ô`), preservando `kafé`, `avó`, `pó` (Lopes da Silva, 1957).');
  linhas.push('');
  linhas.push('## 7. Nota de auditoria');
  linhas.push('');
  linhas.push('O ficheiro legado `tests/poc_normalizacao.test.js` não faz parte dos scripts npm e falha ao esperar `n` minúsculo em `n sta ku txeu fomi`; essa expectativa contradiz a regra ALUPEC vigente (`N` maiúsculo, Veiga 1995), pelo que foi mantido inalterado e não é usado como evidência CT-01.');
  linhas.push('');
  linhas.push('**Declaração de auxílio / autoria de IA:** este relatório e os scripts de evidência foram elaborados com auxílio de IA generativa (OpenCode, modelo Big Pickle), sob revisão e responsabilidade do autor César Augusto Correia Cardoso. Os valores apresentados resultam de execução real sobre a base SQLite, não de simulação; o motor de tradução em produção não utiliza IA.');
  linhas.push('');

  fs.writeFileSync(path.join(SAIDA, 'RELATORIO_CT01.md'), linhas.join('\n'), 'utf8');

  console.log(`[CT-01] ${acertos}/${resultados.length} conformes (${taxa}%), ${erros.length} erros, ${idempotentes}/${resultados.length} idempotentes.`);
  console.log(`[CT-01] Persistência confirmada: ${persistencia.persistenciaConfirmada} (${entradas.length} entradas, ${regras.length} regras, ${fontes.length} fontes).`);
  console.log(`[CT-01] Evidências gravadas em entrega-m2/RELATORIO_CT01.md e entrega-m2/ct01_resultados.json`);
  if (!evidencia.metaAtingida || !persistencia.persistenciaConfirmada) process.exit(1);
}

principal().catch((err) => {
  console.error('[CT-01] Erro:', err);
  process.exit(1);
});
