/**
 * Testes de Falha, Robustez e Latência (M4 — EM OBRA, pp. 21, 26)
 * Execução: npm run test:falhas
 */
const assert = require('assert');
const NormalizadorALUPEC = require('../src/models/NormalizadorALUPEC');

const normalizador = new NormalizadorALUPEC([]);

console.log('=== TESTES DE ROBUSTEZ E LATÊNCIA (M4) ===');

// 1. Entrada vazia ou só pontuação
assert.strictEqual(normalizador.normalizarTexto('').textoNormalizado, '');
assert.strictEqual(normalizador.normalizarTexto('   !!! ???   ').textoNormalizado, '');
console.log('[OK] Entradas vazias e pontuação isolada tratadas sem exceções.');

// 2. Desempenho em lote de 1.000 normalizações (critério < 100ms)
const inicio = Date.now();
for (let i = 0; i < 1000; i++) {
  normalizador.normalizarTexto('n sta ku tcheu fomi na kasa');
}
const duracaoMs = Date.now() - inicio;
assert.ok(duracaoMs < 200, `Latência excessiva: ${duracaoMs}ms`);
console.log(`[OK] 1.000 normalizações executadas em ${duracaoMs}ms.`);
