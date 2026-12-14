/**
 * MotorTraducao
 * Pipeline de tradução em 3 níveis:
 * 1. Correspondência de expressão/frase completa
 * 2. Resolução palavra a palavra com metadados gramaticais e fonte lexicográfica
 * 3. Fallback por Distância de Levenshtein (MotorSugestao)
 */
const CompositorFrases = require('./CompositorFrases');
const CompositorKriolu = require('./CompositorKriolu');

class MotorTraducao {
  constructor({ normalizador, repositorio, motorSugestao, compositor, compositorKriolu }) {
    this.normalizador = normalizador;
    this.repositorio = repositorio;
    this.motorSugestao = motorSugestao;
    this.compositor = compositor || new CompositorFrases();
    this.compositorKriolu = compositorKriolu || new CompositorKriolu();
  }

  capitalizarFrase(texto) {
    if (!texto) return '';
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }

  aplicarPontuacao(textoTraduzido, textoOriginal) {
    const traducao = (textoTraduzido || '').trim();
    const original = (textoOriginal || '').trim();
    if (/\?\s*$/.test(original)) return `${traducao.replace(/[.!?]+$/, '')}?`;
    if (/!\s*$/.test(original)) return `${traducao.replace(/[.!?]+$/, '')}!`;
    if (!/[.!?]$/.test(traducao)) return `${traducao}.`;
    return traducao;
  }

  async traduzirKrioluParaPortugues(textoBruto) {
    const textoLimpo = this.normalizador.limparTexto(textoBruto);
    const normalizacao = this.normalizador.normalizarTexto(textoBruto);
    const fraseAlupec = normalizacao.textoNormalizado;
    const todasEntradas = await this.repositorio.listarTodasEntradas();

    // Nível 1: expressão completa — primeiro na grafia exata, depois normalizada.
    // A consulta exata evita que palavras já em ALUPEC sejam reescritas pelas regras.
    const fraseExata = textoLimpo ? await this.repositorio.buscarPorKriolu(textoLimpo) : [];
    const fraseEncontrada =
      fraseExata.length > 0
        ? fraseExata
        : fraseAlupec
          ? await this.repositorio.buscarPorKriolu(fraseAlupec)
          : [];

    if (fraseEncontrada.length > 0) {
      const entrada = fraseEncontrada[0];
      return {
        variante: 'Santiago (STG)',
        direcao: 'kriolu-pt',
        entradaOriginal: textoBruto,
        grafiaAlupec: entrada.kriolu_alupec,
        houveCorrecaoAlupec: normalizacao.houveAlteracao,
        regrasAplicadas: normalizacao.regrasAplicadas,
        traducaoFinal: this.capitalizarFrase(
          this.aplicarPontuacao(entrada.portugues, textoBruto)
        ),
        tokens: [
          {
            termoAlupec: entrada.kriolu_alupec,
            traduzido: entrada.portugues,
            encontrado: true,
            detalhes: entrada,
            sugestoes: [],
          },
        ],
      };
    }

    // Nível 2 & 3: token a token + sugestões Levenshtein
    const tokens = (textoLimpo || fraseAlupec).split(' ').filter(Boolean);
    const resultadosTokens = [];
    const regrasAplicadas = [];
    const formasFinais = [];

    for (let indice = 0; indice < tokens.length; indice++) {
      const tokenBruto = tokens[indice];
      const normalizadoToken = this.normalizador.normalizarPalavra(tokenBruto, indice);

      // 1) tentar a grafia tal como o utilizador escreveu (oficial ou informal registada)
      let correspondencias = await this.repositorio.buscarPorKriolu(tokenBruto);
      if (correspondencias.length === 0) {
        // 2) só depois aplicar a normalização ALUPEC
        correspondencias = await this.repositorio.buscarPorKriolu(normalizadoToken.normalizada);
        regrasAplicadas.push(...normalizadoToken.regrasAplicadas);
      }

      if (correspondencias.length > 0) {
        const item = correspondencias[0];
        formasFinais.push(item.kriolu_alupec);
        resultadosTokens.push({
          termoAlupec: item.kriolu_alupec,
          traduzido: item.portugues,
          encontrado: true,
          detalhes: item,
          sugestoes: [],
        });
      } else {
        const sugestoes = this.motorSugestao.sugerirParecidas(
          normalizadoToken.normalizada || tokenBruto,
          todasEntradas,
          'kriolu_alupec'
        );
        formasFinais.push(normalizadoToken.normalizada || tokenBruto);
        resultadosTokens.push({
          termoAlupec: normalizadoToken.normalizada || tokenBruto,
          traduzido: null,
          encontrado: false,
          detalhes: null,
          sugestoes,
        });
      }
    }

    const traduzidaComposta = this.compositor.comporPortugues(resultadosTokens, {
      original: textoBruto,
    });

    const traducaoFinal =
      traduzidaComposta ||
      this.capitalizarFrase(
        resultadosTokens
          .map((t) => (t.encontrado ? t.traduzido.split('/')[0].trim() : `[${t.termoAlupec}?]`))
          .join(' ')
      );

    return {
      variante: 'Santiago (STG)',
      direcao: 'kriolu-pt',
      entradaOriginal: textoBruto,
      grafiaAlupec: formasFinais.join(' '),
      houveCorrecaoAlupec: normalizacao.houveAlteracao,
      regrasAplicadas,
      traducaoFinal,
      tokens: resultadosTokens,
    };
  }

  async traduzirPortuguesParaKriolu(textoBruto) {
    const frasePtLimpa = this.normalizador.limparTexto(textoBruto);
    const todasEntradas = await this.repositorio.listarTodasEntradas();

    // Nível 1: Expressão completa em Português
    const fraseEncontrada = await this.repositorio.buscarPorPortugues(frasePtLimpa);
    if (fraseEncontrada.length > 0) {
      const entrada = fraseEncontrada[0];
      return {
        variante: 'Santiago (STG)',
        direcao: 'pt-kriolu',
        entradaOriginal: textoBruto,
        grafiaAlupec: entrada.kriolu_alupec,
        houveCorrecaoAlupec: false,
        regrasAplicadas: [],
        traducaoFinal: this.capitalizarFrase(entrada.kriolu_alupec),
        tokens: [
          {
            termoOrigem: frasePtLimpa,
            termoAlupec: entrada.kriolu_alupec,
            traduzido: entrada.kriolu_alupec,
            encontrado: true,
            detalhes: entrada,
            sugestoes: [],
          },
        ],
      };
    }

    // Nível 2: composição gramatical determinística (pronome + aspeto + verbo + complemento)
    const tokensPt = frasePtLimpa.split(' ').filter(Boolean);
    const composto = await this.compositorKriolu.compor(tokensPt, {
      repositorio: this.repositorio,
      original: textoBruto,
    });

    if (composto && composto.texto) {
      // enriquecer tokens com sugestões Levenshtein para os desconhecidos
      const tokens = [];
      for (const t of composto.tokens) {
        if (t.encontrado) {
          tokens.push(t);
        } else {
          const termo = t.termoOrigem || '';
          const sugestoes = this.motorSugestao.sugerirParecidas(termo, todasEntradas, 'portugues');
          tokens.push({ ...t, sugestoes });
        }
      }

      // também expor palavras não mapeadas pelo compositor como tokens desconhecidos
      // (o compositor já as marca com [x?] no texto)
      const saidaFinal = composto.texto;
      return {
        variante: 'Santiago (STG)',
        direcao: 'pt-kriolu',
        entradaOriginal: textoBruto,
        grafiaAlupec: saidaFinal,
        houveCorrecaoAlupec: false,
        regrasAplicadas: [],
        traducaoFinal: this.capitalizarFrase(saidaFinal),
        tokens,
      };
    }

    // Nível 3 (fallback): token a token
    const resultadosTokens = [];
    const palavrasKriolu = [];
    const artigosPt = new Set(['o', 'a', 'os', 'as']);

    for (const token of tokensPt) {
      if (artigosPt.has(token.toLowerCase())) continue;
      const correspondencias = await this.repositorio.buscarPorPortugues(token);
      if (correspondencias.length > 0) {
        const item = correspondencias[0];
        palavrasKriolu.push(item.kriolu_alupec);
        resultadosTokens.push({
          termoOrigem: token,
          termoAlupec: item.kriolu_alupec,
          traduzido: item.kriolu_alupec,
          encontrado: true,
          detalhes: item,
          sugestoes: [],
        });
      } else {
        const sugestoes = this.motorSugestao.sugerirParecidas(token, todasEntradas, 'portugues');
        palavrasKriolu.push(`[${token}?]`);
        resultadosTokens.push({
          termoOrigem: token,
          termoAlupec: null,
          traduzido: null,
          encontrado: false,
          detalhes: null,
          sugestoes,
        });
      }
    }

    const saidaFinal = palavrasKriolu.join(' ');
    return {
      variante: 'Santiago (STG)',
      direcao: 'pt-kriolu',
      entradaOriginal: textoBruto,
      grafiaAlupec: saidaFinal,
      houveCorrecaoAlupec: false,
      regrasAplicadas: [],
      traducaoFinal: this.capitalizarFrase(saidaFinal),
      tokens: resultadosTokens,
    };
  }
}

module.exports = MotorTraducao;
