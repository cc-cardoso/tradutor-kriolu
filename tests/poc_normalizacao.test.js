/**
 * Prova de Conceito (M2) e Casos de Teste Verificáveis
 * Execução: npm test
 */
const assert = require('assert');
const NormalizadorALUPEC = require('../src/models/NormalizadorALUPEC');
const MotorSugestao = require('../src/models/MotorSugestao');

const regrasSantiago = [
  { padrao_informal: 'qu([ei])', substituicao_alupec: 'k$1', regra_fonetica: 'Grafema <k>', ordem_aplicacao: 1, descricao: 'qu -> k' },
  { padrao_informal: 'c([aou])', substituicao_alupec: 'k$1', regra_fonetica: 'Grafema <k>', ordem_aplicacao: 2, descricao: 'c -> k' },
  { padrao_informal: 'ch', substituicao_alupec: 'tx', regra_fonetica: 'Dígrafo <tx>', ordem_aplicacao: 3, descricao: 'ch -> tx' },
  { padrao_informal: '([aeiou])s([aeiou])', substituicao_alupec: '$1z$2', regra_fonetica: 'Grafema <z>', ordem_aplicacao: 4, descricao: 's intervocálico -> z' },
  { padrao_informal: 'o$', substituicao_alupec: 'u', regra_fonetica: 'Fechamento /u/', ordem_aplicacao: 5, descricao: '-o -> -u' },
];

const normalizador = new NormalizadorALUPEC(regrasSantiago);
const motor = new MotorSugestao();

console.log('=== Bateria de Testes PoC (NormalizadorALUPEC + MotorSugestao) ===');

// Teste 1: Frase do Paper Prototype
const frase = normalizador.normalizarTexto('N sta ku tcheu fomi');
assert.strictEqual(frase.textoNormalizado, 'n sta ku txeu fomi');
assert.strictEqual(frase.houveAlteracao, true);
console.log('[OK] Frase "N sta ku tcheu fomi" -> "n sta ku txeu fomi"');

// Teste 2: Palavras isoladas
const casos = [
  { entrada: 'tcheu', esperado: 'txeu' },
  { entrada: 'kasa', esperado: 'kaza' },
  { entrada: 'casa', esperado: 'kaza' },
  { entrada: 'ja', esperado: 'dja' },
  { entrada: 'chuva', esperado: 'txuba' },
  { entrada: 'amigo', esperado: 'amigu' },
];

for (const c of casos) {
  const res = normalizador.normalizarPalavra(c.entrada);
  assert.strictEqual(res.normalizada, c.esperado);
  console.log(`[OK] "${c.entrada}" -> "${res.normalizada}"`);
}

// Teste 3: Sugestões Levenshtein (morabesa -> morabeza)
const dicionarioMock = [
  { kriolu_alupec: 'kaza', portugues: 'casa' },
  { kriolu_alupec: 'morabeza', portugues: 'hospitalidade' },
  { kriolu_alupec: 'txeu', portugues: 'muito' },
];
const sugestoes = motor.sugerirParecidas('morabesa', dicionarioMock, 'kriolu_alupec');
assert.strictEqual(sugestoes[0].kriolu_alupec, 'morabeza');
console.log(`[OK] Sugestão para "morabesa" -> "${sugestoes[0].kriolu_alupec}"`);

console.log('=== Todos os testes passaram com sucesso! ===');
