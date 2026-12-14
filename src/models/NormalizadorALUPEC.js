/**
 * NormalizadorALUPEC
 * Converte escrita informal de Kriolu (variante de Santiago) para a ortografia
 * oficial ALUPEC através de regras fonológicas e morfossintáticas auditáveis.
 *
 * Fundamentação:
 * - Decreto-Lei n.º 67/98 e Decreto-Lei n.º 8/2009 (ALUPEC)
 * - Manuel Veiga (1995): Introdução à Gramática do Crioulo (pronome clítico 'N')
 * - Baltasar Lopes da Silva (1957): Fechamento vocálico átono vs. tónico acentuado
 */
class NormalizadorALUPEC {
  constructor(regras = [], formasOficiais = []) {
    this.regras = [...regras].sort((a, b) => a.ordem_aplicacao - b.ordem_aplicacao);
    this.definirFormasOficiais(formasOficiais);
  }

  definirRegras(regras) {
    this.regras = [...regras].sort((a, b) => a.ordem_aplicacao - b.ordem_aplicacao);
  }

  /**
   * Guarda o léxico já validado em ALUPEC. Uma forma oficial nunca deve ser
   * reescrita pelas regras fonéticas (ex.: trabadju, dja, kre, kume, oji).
   */
  definirFormasOficiais(formasOficiais = []) {
    this.formasOficiais = new Map();
    for (const forma of formasOficiais) {
      if (typeof forma !== 'string') continue;
      const canonica = forma.trim();
      if (!canonica) continue;
      this.formasOficiais.set(canonica.toLowerCase(), canonica);
    }
  }

  limparTexto(texto) {
    if (typeof texto !== 'string') return '';
    return texto
      .trim()
      .toLowerCase()
      .replace(/[.,!?;:"()\[\]{}]/g, '')
      .replace(/\s+/g, ' ');
  }

  temVogalFinalTonicaAcentuada(palavra) {
    return /[áéíóúâêô]$/.test(palavra);
  }

  normalizarPalavra(palavra, indiceToken = 0) {
    const originalLimpo = this.limparTexto(palavra);
    let atual = originalLimpo;
    const regrasAplicadas = [];

    if (!atual) {
      return { original: palavra, normalizada: '', regrasAplicadas };
    }

    // 0. Forma já validada em ALUPEC: preservar exatamente como está no léxico
    if (this.formasOficiais && this.formasOficiais.has(atual)) {
      return {
        original: palavra,
        normalizada: this.formasOficiais.get(atual),
        regrasAplicadas,
      };
    }

    // 1. Pronome clítico da 1.ª pessoa do singular ('N' maiúsculo obrigatório no ALUPEC)
    // Veiga (1995) / DL 67/98: escreve-se 'N' mesmo quando realizado como [m] antes de p/b/m
    if (atual === 'n' || (atual === 'm' && indiceToken === 0)) {
      regrasAplicadas.push({
        regra: 'Pronome clítico sujeito <N> em maiúscula',
        fundamento: 'Decreto-Lei n.º 67/98; Veiga (1995)',
        antes: palavra.trim(),
        depois: 'N',
      });
      return {
        original: palavra,
        normalizada: 'N',
        regrasAplicadas,
      };
    }

    // 2. Exceções lexicais irregulares muito frequentes na escrita aportuguesada
    const excecoesLexicais = {
      ja: 'dja',
      já: 'dja',
      ca: 'ka',
      nao: 'ka',
      não: 'ka',
      tcheu: 'txeu',
      cheu: 'txeu',
      casa: 'kaza',
      trabalho: 'trabadju',
      mulher: 'mudjer',
      homem: 'omi',
      menino: 'mininu',
      bonito: 'bunitu',
      vento: 'bentu',
      escola: 'skola',
      agua: 'agu',
      água: 'agu',
      chuva: 'txuba',
      tchuba: 'txuba',
      ajuda: 'djuda',
      olhar: 'odja',
      chegar: 'txiga',
      comer: 'kume',
      estou: 'sta',
      com: 'ku',
      fome: 'fomi',
      hoje: 'oji',
      amanha: 'manhan',
      amanhã: 'manhan',
      gente: 'djenti',
      genti: 'djenti',
      cachupa: 'katxupa',
      kachupa: 'katxupa',
      coração: 'korason',
      coracao: 'korason',
    };

    if (excecoesLexicais[atual]) {
      const resultado = excecoesLexicais[atual];
      if (resultado !== atual) {
        regrasAplicadas.push({
          regra: 'Adaptação lexical informal → ALUPEC (Santiago)',
          fundamento: 'Lang (2012); Quint (1999)',
          antes: atual,
          depois: resultado,
        });
      }
      return {
        original: palavra,
        normalizada: resultado,
        regrasAplicadas,
      };
    }

    // 3. Regras fonéticas ordenadas vindas da base de dados SQLite
    for (const regra of this.regras) {
      const regex = new RegExp(regra.padrao_informal, 'g');
      const proximo = atual.replace(regex, regra.substituicao_alupec);
      if (proximo !== atual) {
        regrasAplicadas.push({
          regra: regra.regra_fonetica,
          fundamento: regra.fundamento_teorico || 'Decreto-Lei n.º 67/98',
          descricao: regra.descricao,
          antes: atual,
          depois: proximo,
        });
        atual = proximo;
      }
    }

    // 4. Fechamento vocálico final átono (-o -> -u, -e -> -i)
    // Lopes da Silva (1957): só ocorre em sílaba final átona; vogais tónicas acentuadas (kafé, avó, pó) são preservadas
    if (atual.length > 2 && !this.temVogalFinalTonicaAcentuada(atual)) {
      if (atual.endsWith('o')) {
        const proximo = atual.slice(0, -1) + 'u';
        regrasAplicadas.push({
          regra: 'Fechamento vocálico final átono /u/',
          fundamento: 'Lopes da Silva (1957); DL 67/98',
          antes: atual,
          depois: proximo,
        });
        atual = proximo;
      } else if (atual.endsWith('e')) {
        const proximo = atual.slice(0, -1) + 'i';
        regrasAplicadas.push({
          regra: 'Fechamento vocálico final átono /i/',
          fundamento: 'Lopes da Silva (1957); DL 67/98',
          antes: atual,
          depois: proximo,
        });
        atual = proximo;
      }
    }

    return {
      original: palavra,
      normalizada: atual,
      regrasAplicadas,
    };
  }

  normalizarTexto(texto) {
    if (typeof texto !== 'string' || !texto.trim()) {
      return {
        entradaOriginal: texto || '',
        textoNormalizado: '',
        houveAlteracao: false,
        tokens: [],
        regrasAplicadas: [],
      };
    }

    const palavrasBrutas = texto
      .trim()
      .replace(/[.,!?;:"()\[\]{}]/g, '')
      .split(/\s+/)
      .filter(Boolean);

    const tokens = palavrasBrutas.map((p, idx) => this.normalizarPalavra(p, idx));
    const todasRegras = tokens.flatMap((t) => t.regrasAplicadas);
    const textoNormalizado = tokens.map((t) => t.normalizada).join(' ');

    const comparacaoBase = palavrasBrutas.join(' ');

    return {
      entradaOriginal: texto,
      textoNormalizado,
      houveAlteracao: textoNormalizado !== comparacaoBase,
      tokens,
      regrasAplicadas: todasRegras,
    };
  }
}

module.exports = NormalizadorALUPEC;
