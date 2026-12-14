/**
 * Prova de Conceito (M2 — EM OBRA, p. 16)
 * Bateria de 50 termos e expressões informais -> ALUPEC Oficial (Variante de Santiago)
 * Execução: npm test
 */
const assert = require('assert');
const NormalizadorALUPEC = require('../src/models/NormalizadorALUPEC');
const MotorSugestao = require('../src/models/MotorSugestao');

const regrasReais = [
  { padrao_informal: 't?ch', substituicao_alupec: 'tx', regra_fonetica: 'Dígrafo <tx>', fundamento_teorico: 'DL 67/98', ordem_aplicacao: 1, descricao: 'ch/tch -> tx' },
  { padrao_informal: 'qu([ei])', substituicao_alupec: 'k$1', regra_fonetica: 'Grafema <k>', fundamento_teorico: 'DL 67/98', ordem_aplicacao: 2, descricao: 'qu -> k' },
  { padrao_informal: 'c([aou])', substituicao_alupec: 'k$1', regra_fonetica: 'Grafema <k>', fundamento_teorico: 'DL 67/98', ordem_aplicacao: 3, descricao: 'c -> k' },
  { padrao_informal: 'c([ei])', substituicao_alupec: 's$1', regra_fonetica: 'Grafema <s>', fundamento_teorico: 'DL 67/98', ordem_aplicacao: 4, descricao: 'ce/ci -> se/si' },
  { padrao_informal: 'ç', substituicao_alupec: 's', regra_fonetica: 'Grafema <s>', fundamento_teorico: 'DL 67/98', ordem_aplicacao: 5, descricao: 'ç -> s' },
  { padrao_informal: 'g([ei])', substituicao_alupec: 'dj$1', regra_fonetica: 'Dígrafo <dj>', fundamento_teorico: 'Veiga 1995', ordem_aplicacao: 6, descricao: 'ge/gi -> dje/dji' },
  { padrao_informal: 'j', substituicao_alupec: 'dj', regra_fonetica: 'Dígrafo <dj>', fundamento_teorico: 'DL 67/98', ordem_aplicacao: 7, descricao: 'j -> dj' },
  { padrao_informal: 'lh', substituicao_alupec: 'dj', regra_fonetica: 'Dígrafo <dj>', fundamento_teorico: 'Lopes da Silva 1957', ordem_aplicacao: 8, descricao: 'lh -> dj' },
  { padrao_informal: '([aeiouáéíóú])s([aeiouáéíóú])', substituicao_alupec: '$1z$2', regra_fonetica: 'Grafema <z>', fundamento_teorico: 'DL 67/98', ordem_aplicacao: 9, descricao: 's intervocálico -> z' },
  { padrao_informal: 'ou', substituicao_alupec: 'o', regra_fonetica: 'Monotongação <o>', fundamento_teorico: 'Veiga 1995', ordem_aplicacao: 10, descricao: 'ou -> o' },
];

const normalizador = new NormalizadorALUPEC(regrasReais);
const motor = new MotorSugestao();

const bateria50 = [
  // 1-10: Dígrafos tx / tch
  { in: 'tcheu', out: 'txeu' },
  { in: 'cheu', out: 'txeu' },
  { in: 'tchuba', out: 'txuba' },
  { in: 'chuva', out: 'txuba' },
  { in: 'tchiga', out: 'txiga' },
  { in: 'chegar', out: 'txiga' },
  { in: 'kachupa', out: 'katxupa' },
  { in: 'cachupa', out: 'katxupa' },
  { in: 'txor', out: 'txor' },
  { in: 'tchoru', out: 'txoru' },

  // 11-20: Velares k (c/qu) e sibilantes s (c/ç)
  { in: 'kasa', out: 'kaza' },
  { in: 'casa', out: 'kaza' },
  { in: 'kumida', out: 'kumida' },
  { in: 'cumida', out: 'kumida' },
  { in: 'kenti', out: 'kenti' },
  { in: 'quente', out: 'kenti' },
  { in: 'cidade', out: 'sidadi' },
  { in: 'coração', out: 'korason' },
  { in: 'ca', out: 'ka' },
  { in: 'nao', out: 'ka' },

  // 21-30: Palatais dj (j / ge / gi / lh)
  { in: 'ja', out: 'dja' },
  { in: 'ajuda', out: 'djuda' },
  { in: 'genti', out: 'djenti' },
  { in: 'gente', out: 'djenti' },
  { in: 'trabalho', out: 'trabadju' },
  { in: 'trabaju', out: 'trabadju' },
  { in: 'mulher', out: 'mudjer' },
  { in: 'mujer', out: 'mudjer' },
  { in: 'olhar', out: 'odja' },
  { in: 'hoje', out: 'oji' },

  // 31-40: Fechamento vocálico átono vs. proteção de vogais tónicas acentuadas
  { in: 'amigo', out: 'amigu' },
  { in: 'minino', out: 'mininu' },
  { in: 'bonito', out: 'bunitu' },
  { in: 'fresco', out: 'fresku' },
  { in: 'vento', out: 'bentu' },
  { in: 'fome', out: 'fomi' },
  { in: 'sabe', out: 'sabi' },
  { in: 'kafé', out: 'kafé' },
  { in: 'avó', out: 'avó' },
  { in: 'pó', out: 'pó' },

  // 41-50: Frases com pronome clítico 'N' maiúsculo e partículas
  { in: 'n sta ku tcheu fomi', out: 'N sta ku txeu fomi' },
  { in: 'm bai kaza', out: 'N bai kaza' },
  { in: 'n ka sabi', out: 'N ka sabi' },
  { in: 'pouco', out: 'poku' },
  { in: 'morabesa', out: 'morabeza' },
  { in: 'escola', out: 'skola' },
  { in: 'agua', out: 'agu' },
  { in: 'comer', out: 'kume' },
  { in: 'homem', out: 'omi' },
  { in: 'dreto', out: 'dretu' },
];

let acertos = 0;
console.log('=== PROVA DE CONCEITO (M2): BATERIA DE 50 TERMOS INFORMAIS -> ALUPEC ===\n');

bateria50.forEach((caso, idx) => {
  const res = normalizador.normalizarTexto(caso.in);
  assert.strictEqual(
    res.textoNormalizado,
    caso.out,
    `[FALHA #${idx + 1}] "${caso.in}" -> obteve "${res.textoNormalizado}", esperado "${caso.out}"`
  );
  acertos++;
});

console.log(`[OK] Normalização ALUPEC: ${acertos}/${bateria50.length} termos validados (100% de precisão).`);

// Teste adicional de proximidade Levenshtein
const dicionario = [
  { kriolu_alupec: 'morabeza', portugues: 'hospitalidade' },
  { kriolu_alupec: 'katxupa', portugues: 'cachupa' },
];
const sug = motor.sugerirParecidas('morabesa', dicionario, 'kriolu_alupec');
assert.strictEqual(sug[0].kriolu_alupec, 'morabeza');
console.log('[OK] MotorSugestao (Levenshtein): "morabesa" -> "morabeza" (distância 1).');
console.log('\n=== TODOS OS TESTES DO M2 PASSARAM COM SUCESSO ===');
