/**
 * Testes da composição gramatical Português -> Kriolu (ALUPEC / Santiago).
 * Execução: npm run test:pt-kriolu
 */
const assert = require('assert');
const { inicializarBaseDados } = require('../database/init');
const { Database, DB_PATH } = require('../database/db');
const NormalizadorALUPEC = require('../src/models/NormalizadorALUPEC');
const RepositorioDicionario = require('../src/models/RepositorioDicionario');
const MotorSugestao = require('../src/models/MotorSugestao');
const MotorTraducao = require('../src/models/MotorTraducao');

async function executar() {
  console.log('=== TESTES DE COMPOSIÇÃO PORTUGUÊS -> KRIOLU (ALUPEC) ===');
  await inicializarBaseDados();

  const db = new Database(DB_PATH);
  const repositorio = new RepositorioDicionario(db, 'STG');
  const entradas = await repositorio.listarTodasEntradas();
  const normalizador = new NormalizadorALUPEC(
    await repositorio.obterRegrasAtivas(),
    entradas.map((entrada) => entrada.kriolu_alupec)
  );
  const motor = new MotorTraducao({
    normalizador,
    repositorio,
    motorSugestao: new MotorSugestao(),
  });

  const casos = [
    // expressões completas continuam a ter prioridade
    ['estou com fome', 'N sta ku fomi'],
    ['vou à escola', 'N ta bai skola'],
    ['não vou ao trabalho', 'N ka ta bai trabadju'],
    ['gosto de cachupa', 'N gosta di katxupa'],
    // compositor gramatical
    ['eu como peixe', 'N ta kume pexi.'],
    ['eu não gosto de carne', 'N ka ta gosta di karni.'],
    ['a minha casa', 'Nha kaza'],
    ['eu estou a comer peixe', 'N sta kume pexi.'],
    ['eles estão felizes', 'Es sta felis.'],
    ['estou doente', 'N sta doenti.'],
  ];

  try {
    for (const [entrada, esperado] of casos) {
      const resultado = await motor.traduzirPortuguesParaKriolu(entrada);
      assert.strictEqual(
        resultado.traducaoFinal,
        esperado,
        `PT "${entrada}": esperado "${esperado}", obtido "${resultado.traducaoFinal}"`
      );
    }
    console.log(`[OK] Composição PT -> Kriolu: ${casos.length}/${casos.length} casos validados.`);
    console.log('=== TODOS OS TESTES DE COMPOSIÇÃO PT -> KRIOLU PASSARAM ===');
  } finally {
    await db.close();
  }
}

executar().catch((erro) => {
  console.error('[FALHA]', erro.message);
  process.exit(1);
});
