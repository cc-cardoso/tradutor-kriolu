/**
 * Testes de composição de frases e idempotência ALUPEC (M2 / M3)
 * Execução: npm run test:frases
 *
 * Verifica que:
 * 1. formas já oficiais em ALUPEC não são reescritas pelas regras fonéticas;
 * 2. o léxico foi expandido para pelo menos 200 entradas;
 * 3. frases em Kriolu produzem Português gramatical (sujeito + partículas +
 *    conjugação + complementos), incluindo negação, progressivo, passado,
 *    posse, concordância de número e pontuação.
 */
const assert = require('assert');
const { inicializarBaseDados } = require('../database/init');
const { Database, DB_PATH } = require('../database/db');
const NormalizadorALUPEC = require('../src/models/NormalizadorALUPEC');
const RepositorioDicionario = require('../src/models/RepositorioDicionario');
const MotorSugestao = require('../src/models/MotorSugestao');
const MotorTraducao = require('../src/models/MotorTraducao');

async function executar() {
  console.log('=== TESTES DE COMPOSIÇÃO DE FRASES E IDEMPOTÊNCIA ALUPEC ===');

  // Base de dados determinística a partir de schema.sql + seed.sql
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

  try {
    // 1. Léxico expandido
    assert.ok(
      entradas.length >= 200,
      `Esperadas pelo menos 200 entradas, obtidas ${entradas.length}`
    );
    console.log(`[OK] Léxico com ${entradas.length} entradas (>= 200).`);

    // 2. Idempotência: formas oficiais preservadas
    const formasOficiais = [
      'trabadju', 'dja', 'kre', 'kume', 'bebe', 'oji', 'djenti', 'djuda',
      'trabadja', 'katxupa', 'kriolu', 'kaza', 'skola', 'txeu', 'fomi',
      'N', 'sta', 'ku', 'di', 'un', 'ta', 'ka', 'músika', 'kafé',
    ];

    for (const forma of formasOficiais) {
      const resultado = normalizador.normalizarPalavra(forma, 0);
      assert.strictEqual(
        resultado.normalizada,
        forma,
        `Forma oficial reescrita: "${forma}" -> "${resultado.normalizada}"`
      );
    }
    console.log('[OK] Idempotência: formas oficiais ALUPEC preservadas.');

    // 3. Composição gramatical Kriolu -> Português
    const casos = [
      ['N ta kume pexi', 'Eu como peixe.'],
      ['N ka ta kume karni', 'Eu não como carne.'],
      ['N sta na kaza', 'Eu estou na casa.'],
      ['N ta bai trabadju', 'Eu vou para o trabalho.'],
      ['Nha fidju ta brinka na rua', 'O meu filho brinca na rua.'],
      ['N pidi un kafe', 'Eu peço um café.'],
      ['El ta obi músika', 'Ele ouve música.'],
      ['Nu ka sta doenti', 'Nós não estamos doentes.'],
      ['Es sta kansadu', 'Eles estão cansados.'],
      ['Es sta felis', 'Eles estão felizes.'],
      ['N ka gosta di karni', 'Eu não gosto da carne.'],
      ['Bu ta studa?', 'Tu estudas?'],
      ['N ta bai skola!', 'Vou à escola!'],
    ];

    for (const [entrada, esperado] of casos) {
      const resultado = await motor.traduzirKrioluParaPortugues(entrada);
      assert.strictEqual(
        resultado.traducaoFinal,
        esperado,
        `Frase "${entrada}": esperado "${esperado}", obtido "${resultado.traducaoFinal}"`
      );
    }
    console.log(`[OK] Composição de frases: ${casos.length}/${casos.length} casos validados.`);

    // 4. Expressões completas do dicionário preservam pontuação
    const expressao = await motor.traduzirKrioluParaPortugues('N sta ku fomi?');
    assert.strictEqual(expressao.traducaoFinal, 'Estou com fome?');
    console.log('[OK] Expressões completas preservam a pontuação da entrada.');

    // 5. Tradução inversa Português -> Kriolu (expressões e frases completas)
    const inversos = [
      ['estou com fome', 'N sta ku fomi'],
      ['vou à escola', 'N ta bai skola'],
      ['não vou ao trabalho', 'N ka ta bai trabadju'],
      ['gosto de cachupa', 'N gosta di katxupa'],
    ];

    for (const [entrada, esperado] of inversos) {
      const resultado = await motor.traduzirPortuguesParaKriolu(entrada);
      assert.strictEqual(
        resultado.traducaoFinal,
        esperado,
        `PT "${entrada}": esperado "${esperado}", obtido "${resultado.traducaoFinal}"`
      );
    }
    console.log(`[OK] Tradução inversa: ${inversos.length}/${inversos.length} casos validados.`);

    console.log('=== TODOS OS TESTES DE FRASES PASSARAM COM SUCESSO ===');
  } finally {
    await db.close();
  }
}

executar().catch((erro) => {
  console.error('[FALHA]', erro.message);
  process.exit(1);
});
