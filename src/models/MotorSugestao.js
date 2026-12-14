/**
 * MotorSugestao
 * Calcula sugestões ortográficas próximas via Distância de Levenshtein (<= 3 edições).
 */
class MotorSugestao {
  calcularDistanciaLevenshtein(a, b) {
    const s1 = (a || '').toLowerCase();
    const s2 = (b || '').toLowerCase();

    const matriz = Array.from({ length: s1.length + 1 }, () =>
      new Array(s2.length + 1).fill(0)
    );

    for (let i = 0; i <= s1.length; i++) matriz[i][0] = i;
    for (let j = 0; j <= s2.length; j++) matriz[0][j] = j;

    for (let i = 1; i <= s1.length; i++) {
      for (let j = 1; j <= s2.length; j++) {
        const custo = s1[i - 1] === s2[j - 1] ? 0 : 1;
        matriz[i][j] = Math.min(
          matriz[i - 1][j] + 1,
          matriz[i][j - 1] + 1,
          matriz[i - 1][j - 1] + custo
        );
      }
    }

    return matriz[s1.length][s2.length];
  }

  sugerirParecidas(termo, entradasDicionario, campoAlvo = 'kriolu_alupec', limite = 3, distanciaMaxima = 3) {
    const consulta = (termo || '').trim().toLowerCase();
    if (!consulta) return [];

    return entradasDicionario
      .filter((entrada) => !entrada[campoAlvo].includes(' '))
      .map((entrada) => {
        const candidato = entrada[campoAlvo];
        const distancia = this.calcularDistanciaLevenshtein(consulta, candidato);
        return {
          ...entrada,
          distancia,
        };
      })
      .filter((item) => item.distancia <= distanciaMaxima)
      .sort((a, b) => a.distancia - b.distancia)
      .slice(0, limite);
  }
}

module.exports = MotorSugestao;
