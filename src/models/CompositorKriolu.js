/**
 * CompositorKriolu
 * Constrói uma frase em Kriolu (ALUPEC / Santiago) a partir de tokens em Português.
 * Estratégia determinística:
 * - normaliza e procura cada token no léxico PT->Kriolu;
 * - identifica sujeito, negação, verbo e complementos;
 * - aplica partículas aspectuais (ta, sta, dja) conforme o tempo verbal detectado;
 * - usa a forma infinitiva/ALUPEC do léxico como radical verbal.
 */
class CompositorKriolu {
  constructor() {
    this.pronomes = {
      eu: 'N',
      tu: 'bu',
      voce: 'bu',
      você: 'bu',
      ele: 'el',
      ela: 'el',
      nos: 'nu',
      nós: 'nu',
      voces: 'nhos',
      vocês: 'nhos',
      eles: 'es',
      elas: 'es',
    };

    this.pronomesObjeto = {
      me: 'N',
      te: 'bu',
      lhe: 'el',
      nos: 'nu',
      vos: 'nhos',
      lhes: 'es',
    };

    this.artigos = new Set(['o', 'a', 'os', 'as', 'um', 'uma', 'uns', 'umas']);
    this.contracoes = {
      do: { preposicao: 'di', artigo: 'o' },
      da: { preposicao: 'di', artigo: 'a' },
      dos: { preposicao: 'di', artigo: 'os' },
      das: { preposicao: 'di', artigo: 'as' },
      no: { preposicao: 'na', artigo: 'o' },
      na: { preposicao: 'na', artigo: 'a' },
      nos: { preposicao: 'na', artigo: 'os' },
      nas: { preposicao: 'na', artigo: 'as' },
      ao: { preposicao: 'pa', artigo: 'o' },
      aos: { preposicao: 'pa', artigo: 'os' },
      à: { preposicao: 'pa', artigo: 'a' },
      às: { preposicao: 'pa', artigo: 'as' },
      pelo: { preposicao: 'pa', artigo: 'o' },
      pela: { preposicao: 'pa', artigo: 'a' },
      pelos: { preposicao: 'pa', artigo: 'os' },
      pelas: { preposicao: 'pa', artigo: 'as' },
      num: { preposicao: 'na', artigo: 'um' },
      numa: { preposicao: 'na', artigo: 'uma' },
      dum: { preposicao: 'di', artigo: 'um' },
      duma: { preposicao: 'di', artigo: 'uma' },
    };

    this.possessivos = {
      meu: 'nha', minha: 'nha', meus: 'nha', minhas: 'nha',
      teu: 'bu', tua: 'bu', teus: 'bu', tuas: 'bu',
      seu: 'se', sua: 'se', seus: 'se', suas: 'se',
      nosso: 'nos', nossa: 'nos', nossos: 'nos', nossas: 'nos',
    };

    this.preposicoes = {
      com: 'ku',
      de: 'di',
      em: 'na',
      para: 'pa',
      por: 'pa',
      sobre: 'sobri',
      entre: 'entre',
      sem: 'sen',
      ate: 'ti',
      até: 'ti',
    };

    this.negacoes = new Set(['nao', 'não', 'nunca', 'nem']);

    // Cópula e auxiliares em Português que não devem ser vertidos palavra a palavra.
    this.copulas = new Set([
      'sou', 'es', 'e', 'somos', 'sao', 'era', 'eras', 'eram', 'é',
      'fui', 'foi', 'fomos', 'foram',
      'estou', 'esta', 'estamos', 'estao', 'está', 'estão', 'são',
      'estava', 'estavas', 'estavam', 'esteve', 'estiveram',
    ]);

    this.irregulares = {
      sou: { base: 'ser', tempo: 'presente' }, é: { base: 'ser', tempo: 'presente' },
      es: { base: 'ser', tempo: 'presente' }, somos: { base: 'ser', tempo: 'presente' },
      sao: { base: 'ser', tempo: 'presente' }, são: { base: 'ser', tempo: 'presente' },
      era: { base: 'ser', tempo: 'passado' }, foi: { base: 'ser', tempo: 'passado' },
      fui: { base: 'ser', tempo: 'passado' }, foram: { base: 'ser', tempo: 'passado' },
      estou: { base: 'estar', tempo: 'presente' }, esta: { base: 'estar', tempo: 'presente' },
      está: { base: 'estar', tempo: 'presente' }, estamos: { base: 'estar', tempo: 'presente' },
      estao: { base: 'estar', tempo: 'presente' }, estão: { base: 'estar', tempo: 'presente' },
      estava: { base: 'estar', tempo: 'passado' }, esteve: { base: 'estar', tempo: 'passado' },
      vou: { base: 'ir', tempo: 'futuro' }, vai: { base: 'ir', tempo: 'futuro' },
      vamos: { base: 'ir', tempo: 'futuro' }, vao: { base: 'ir', tempo: 'futuro' }, vão: { base: 'ir', tempo: 'futuro' },
      fuii: { base: 'ir', tempo: 'passado' },
      tenho: { base: 'ter', tempo: 'presente' }, tem: { base: 'ter', tempo: 'presente' },
      temos: { base: 'ter', tempo: 'presente' }, tinha: { base: 'ter', tempo: 'passado' },
      teve: { base: 'ter', tempo: 'passado' },
      quero: { base: 'querer', tempo: 'presente' }, quer: { base: 'querer', tempo: 'presente' },
      quis: { base: 'querer', tempo: 'passado' },
      gosto: { base: 'gostar', tempo: 'presente' }, gosta: { base: 'gostar', tempo: 'presente' },
      gostamos: { base: 'gostar', tempo: 'presente' }, gostei: { base: 'gostar', tempo: 'passado' },
      faço: { base: 'fazer', tempo: 'presente' }, faco: { base: 'fazer', tempo: 'presente' },
      faz: { base: 'fazer', tempo: 'presente' }, fiz: { base: 'fazer', tempo: 'passado' },
      posso: { base: 'poder', tempo: 'presente' }, pode: { base: 'poder', tempo: 'presente' },
      pude: { base: 'poder', tempo: 'passado' },
      sei: { base: 'saber', tempo: 'presente' }, sabe: { base: 'saber', tempo: 'presente' },
      soube: { base: 'saber', tempo: 'passado' },
      vejo: { base: 'ver', tempo: 'presente' }, ve: { base: 'ver', tempo: 'presente' },
      vê: { base: 'ver', tempo: 'presente' }, vi: { base: 'ver', tempo: 'passado' },
      vouu: null,
    };
  }

  normalizarToken(token) {
    return (token || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]/g, '');
  }

  capitalizar(texto) {
    if (!texto) return '';
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }

  detectarVerbo(tokenNorm, tokenOriginal) {
    const original = (tokenOriginal || '').toLowerCase();
    if (this.irregulares[original]) return this.irregulares[original];
    if (this.irregulares[tokenNorm]) return this.irregulares[tokenNorm];

    // gerúndio: comendo, falando, partindo
    if (/(ando|endo|indo)$/.test(tokenNorm) && tokenNorm.length > 5) {
      const base = tokenNorm.replace(/(ando|endo|indo)$/, (m) => (m === 'ando' ? 'ar' : m === 'endo' ? 'er' : 'ir'));
      return { base, tempo: 'progressivo', confianca: 'alta' };
    }

    // infinitivo explícito
    if (/(ar|er|ir|or)$/.test(tokenNorm) && tokenNorm.length > 3) {
      return { base: tokenNorm, tempo: 'infinitivo', confianca: 'alta' };
    }

    // pretérito simples comum
    if (/(ei|ou|amos|aram|aste|eu|emos|eram|este|iu|imos|iram|iste)$/.test(tokenNorm) && tokenNorm.length > 4) {
      let base = tokenNorm;
      if (tokenNorm.endsWith('aram')) base = tokenNorm.slice(0, -4) + 'ar';
      else if (tokenNorm.endsWith('eram') || tokenNorm.endsWith('iram')) base = tokenNorm.slice(0, -4) + (tokenNorm.endsWith('eram') ? 'er' : 'ir');
      else if (tokenNorm.endsWith('amos') || tokenNorm.endsWith('emos') || tokenNorm.endsWith('imos')) base = tokenNorm.slice(0, -4) + (tokenNorm.endsWith('amos') ? 'ar' : tokenNorm.endsWith('emos') ? 'er' : 'ir');
      else if (tokenNorm.endsWith('ou')) base = tokenNorm.slice(0, -2) + 'ar';
      else if (tokenNorm.endsWith('eu') || tokenNorm.endsWith('iu')) base = tokenNorm.slice(0, -2) + (tokenNorm.endsWith('eu') ? 'er' : 'ir');
      else if (tokenNorm.endsWith('ei')) base = tokenNorm.slice(0, -2) + 'ar';
      else if (tokenNorm.endsWith('aste') || tokenNorm.endsWith('este') || tokenNorm.endsWith('iste')) {
        base = tokenNorm.replace(/(aste|este|iste)$/, (m) => (m === 'aste' ? 'ar' : m === 'este' ? 'er' : 'ir'));
      }
      return { base, tempo: 'passado', confianca: 'baixa' };
    }

    // presente 1a/3a pessoa (conservador: precisa validação no léxico)
    if (tokenNorm.length > 3) {
      const candidatos = [];
      if (tokenNorm.endsWith('amos')) candidatos.push({ base: tokenNorm.slice(0, -4) + 'ar', tempo: 'presente' });
      else if (tokenNorm.endsWith('emos')) candidatos.push({ base: tokenNorm.slice(0, -4) + 'er', tempo: 'presente' });
      else if (tokenNorm.endsWith('imos')) candidatos.push({ base: tokenNorm.slice(0, -4) + 'ir', tempo: 'presente' });
      else if (tokenNorm.endsWith('am')) candidatos.push({ base: tokenNorm.slice(0, -2) + 'ar', tempo: 'presente' });
      else if (tokenNorm.endsWith('em')) candidatos.push({ base: tokenNorm.slice(0, -2) + 'er', tempo: 'presente' }, { base: tokenNorm.slice(0, -2) + 'ir', tempo: 'presente' });
      else if (tokenNorm.endsWith('o')) candidatos.push({ base: tokenNorm.slice(0, -1) + 'ar', tempo: 'presente' }, { base: tokenNorm.slice(0, -1) + 'er', tempo: 'presente' }, { base: tokenNorm.slice(0, -1) + 'ir', tempo: 'presente' });
      else if (tokenNorm.endsWith('as')) candidatos.push({ base: tokenNorm.slice(0, -2) + 'ar', tempo: 'presente' });
      else if (tokenNorm.endsWith('es')) candidatos.push({ base: tokenNorm.slice(0, -2) + 'er', tempo: 'presente' }, { base: tokenNorm.slice(0, -2) + 'ir', tempo: 'presente' });
      else if (tokenNorm.endsWith('a')) candidatos.push({ base: tokenNorm.slice(0, -1) + 'ar', tempo: 'presente' });
      else if (tokenNorm.endsWith('e')) candidatos.push({ base: tokenNorm.slice(0, -1) + 'er', tempo: 'presente' }, { base: tokenNorm.slice(0, -1) + 'ir', tempo: 'presente' });
      if (candidatos.length > 0) return { ...candidatos[0], candidatos, confianca: 'baixa' };
    }

    return null;
  }

  async traduzirPalavraPt(tokenOriginal, tokenNorm, repositorio) {
    if (!tokenOriginal) return null;
    const direto = await repositorio.buscarPorPortugues(tokenOriginal.toLowerCase());
    if (direto.length > 0) return direto[0];
    const norm = await repositorio.buscarPorPortugues(tokenNorm);
    if (norm.length > 0) return norm[0];
    return null;
  }

  async compor(tokens, opcoes = {}) {
    const repositorio = opcoes.repositorio;
    if (!repositorio || !Array.isArray(tokens) || tokens.length === 0) {
      return { texto: '', tokens: [] };
    }

    const original = (opcoes.original || '').trim();
    const pergunta = /\?\s*$/.test(original);
    const exclama = /!\s*$/.test(original);

    let sujeito = null;
    let negacao = false;
    let marcadorTempo = null; // presente | passado | progressivo | futuro
    let verboEntrada = null;
    const saidaTokens = [];

    // expandir contrações em tokens virtuais
    const expandido = [];
    for (const t of tokens) {
      const norm = this.normalizarToken(t);
      const c = this.contracoes[t.toLowerCase()] || this.contracoes[norm];
      if (c) {
        expandido.push(c.preposicao);
        // artigo é opcional em Kriolu; não acrescentamos "o/a" como palavra solta
      } else {
        expandido.push(t);
      }
    }

    // sujeito
    let i = 0;
    if (expandido.length > 0) {
      const p = this.pronomes[this.normalizarToken(expandido[0])] || this.pronomes[expandido[0].toLowerCase()];
      if (p) { sujeito = p; i = 1; }
    }

    // marcador "não"
    if (i < expandido.length && this.negacoes.has(expandido[i].toLowerCase())) {
      negacao = true;
      i++;
    }

    // Cópula "ser/estar" antes de adjetivo: em Kriolu usa-se a partícula sta.
    // Verificamos todos os pares cópula+palavra subsequentes, não só o imediato.
    let copulaAdjetivo = false;
    const copulaIndices = new Set();
    for (let j = i; j < expandido.length; j++) {
      const normCop = this.normalizarToken(expandido[j]);
      if (!(this.copulas.has(expandido[j].toLowerCase()) || this.copulas.has(normCop))) continue;

      // tentar a palavra seguinte; se for artigo/advérbio, avançar mais uma
      for (let k = j + 1; k < Math.min(j + 4, expandido.length); k++) {
        const prox = this.normalizarToken(expandido[k]);
        if (!prox || this.artigos.has(prox) || this.negacoes.has(prox)) continue;
        let entradaProx = await this.traduzirPalavraPt(expandido[k], prox, repositorio);
        if (!entradaProx && prox.endsWith('s') && prox.length > 3) {
          entradaProx = await this.traduzirPalavraPt(prox.slice(0, -1), prox.slice(0, -1), repositorio);
          if (!entradaProx && prox.endsWith('es')) {
            entradaProx = await this.traduzirPalavraPt(prox.slice(0, -2), prox.slice(0, -2), repositorio);
          }
        }
        const proxDet = this.detectarVerbo(prox, expandido[k]);
        if (entradaProx && entradaProx.classe_gramatical && entradaProx.classe_gramatical.toLowerCase().includes('adjetivo')) {
          copulaAdjetivo = true;
          marcadorTempo = 'progressivo';
          copulaIndices.add(j);
          break;
        }
        if (proxDet && proxDet.tempo === 'progressivo') {
          copulaAdjetivo = true;
          marcadorTempo = 'progressivo';
          copulaIndices.add(j);
          break;
        }
      }
      if (copulaAdjetivo) break;
    }

    // detetar "estar/ir a + gerúndio/infinitivo" e locuções comuns
    // "estou a comer" / "estou comendo" / "vou comer"
    // Mapa de pessoa da cópula para pronome clítico, quando o sujeito está implícito.
    const copulaPessoa = {
      estou: 'N', sou: 'N', fui: 'N', era: 'N',
      esta: 'bu', está: 'bu', es: 'bu', és: 'bu',
      estamos: 'nu', somos: 'nu', fomos: 'nu',
      estao: 'es', estão: 'es', sao: 'es', são: 'es', foram: 'es',
    };
    if (copulaAdjetivo && !sujeito) {
      for (const idx of copulaIndices) {
        const p = copulaPessoa[expandido[idx].toLowerCase()] || copulaPessoa[this.normalizarToken(expandido[idx])];
        if (p) { sujeito = p; break; }
      }
    }

    let verboIdx = -1;
    let posVerbo = i; // por omissão, o complemento começa onde o sujeito terminou
    for (let j = i; j < expandido.length; j++) {
      if (copulaIndices.has(j)) continue;
      const norm = this.normalizarToken(expandido[j]);
      const det = this.detectarVerbo(norm, expandido[j]);
      if (!det) continue;
      // Validação conservadora: só aceita flexões hipotéticas se a base existir no léxico.
      if (det.confianca === 'baixa' && det.candidatos) {
        const baseAprovada = [];
        for (const cand of det.candidatos) {
          const ach = await this.traduzirPalavraPt(cand.base, this.normalizarToken(cand.base), repositorio);
          if (ach) baseAprovada.push(cand);
        }
        if (baseAprovada.length === 0) continue;
        det.base = baseAprovada[0].base;
        det.tempo = baseAprovada[0].tempo;
      }
      // O léxico preferencial decide a classe: se o token é substantivo/adjetivo, não é verbo.
      const entrada = await this.traduzirPalavraPt(expandido[j], norm, repositorio);
      if (entrada && entrada.classe_gramatical && !entrada.classe_gramatical.toLowerCase().includes('verbo')) {
        continue;
      }
      // auxiliar "estar" + gerúndio / a+infinitivo
      if (det.base === 'estar') {
        const prox = expandido[j + 1] ? this.normalizarToken(expandido[j + 1]) : '';
        const prox2 = expandido[j + 2] ? this.normalizarToken(expandido[j + 2]) : '';
        const proxDet = this.detectarVerbo(prox2, expandido[j + 2]);
        const proxDet1 = this.detectarVerbo(prox, expandido[j + 1]);
        if (prox === 'a' && proxDet) {
          marcadorTempo = 'progressivo';
          verboEntrada = proxDet.base;
          verboIdx = j + 2;
          posVerbo = j + 3;
          break;
        }
        if (proxDet1 && proxDet1.tempo === 'progressivo') {
          marcadorTempo = 'progressivo';
          verboEntrada = proxDet1.base;
          verboIdx = j + 1;
          posVerbo = j + 2;
          break;
        }
        // "está bom" -> usa estar como verbo de estado
      }
      // auxiliar "ir" + infinitivo -> futuro
      if (det.base === 'ir' && det.tempo === 'futuro') {
        const prox = expandido[j + 1] ? this.normalizarToken(expandido[j + 1]) : '';
        const proxDet = this.detectarVerbo(prox, expandido[j + 1]);
        if (proxDet && (proxDet.tempo === 'infinitivo' || /(ar|er|ir)$/.test(prox))) {
          marcadorTempo = 'futuro';
          verboEntrada = proxDet.base;
          verboIdx = j + 1;
          posVerbo = j + 2;
          break;
        }
      }
      verboIdx = j;
      verboEntrada = det.base;
      marcadorTempo = det.tempo === 'infinitivo' ? (marcadorTempo || 'presente') : det.tempo;
      posVerbo = j + 1;
      break;
    }

    const partes = [];
    if (sujeito) partes.push(sujeito);
    if (negacao) partes.push('ka');
    if (copulaAdjetivo) partes.push('sta');
    else if (marcadorTempo === 'progressivo') partes.push('sta');
    else if (marcadorTempo === 'passado') partes.push('dja');
    else if (marcadorTempo === 'presente' || marcadorTempo === 'futuro') partes.push('ta');

    // resolver verbo
    if (verboEntrada) {
      const achado = await this.traduzirPalavraPt(verboEntrada, this.normalizarToken(verboEntrada), repositorio);
      if (achado) {
        partes.push(achado.kriolu_alupec);
        saidaTokens.push({ termoOrigem: verboEntrada, termoAlupec: achado.kriolu_alupec, encontrado: true, detalhes: achado, sugestoes: [] });
      } else {
        // tentar forma original do token
        const tokVerbo = expandido[verboIdx] || verboEntrada;
        const achado2 = await this.traduzirPalavraPt(tokVerbo, this.normalizarToken(tokVerbo), repositorio);
        if (achado2) {
          partes.push(achado2.kriolu_alupec);
          saidaTokens.push({ termoOrigem: tokVerbo, termoAlupec: achado2.kriolu_alupec, encontrado: true, detalhes: achado2, sugestoes: [] });
        } else {
          partes.push(`[${tokVerbo}?]`);
          saidaTokens.push({ termoOrigem: tokVerbo, termoAlupec: null, encontrado: false, detalhes: null, sugestoes: [] });
        }
      }
    }

    // complemento
    for (let k = posVerbo; k < expandido.length; k++) {
      const raw = expandido[k];
      const norm = this.normalizarToken(raw);
      if (!norm) continue;
      if (this.artigos.has(norm)) continue; // Kriolu dispensa artigo definido na maioria dos casos
      if (negacao && this.negacoes.has(raw.toLowerCase())) continue;
      if (k === 0 && sujeito) continue;

      const pos = this.possessivos[raw.toLowerCase()] || this.possessivos[norm];
      if (pos) { partes.push(pos); continue; }

      const prep = this.preposicoes[raw.toLowerCase()] || this.preposicoes[norm];
      // preposição "a" antes de verbo no infinitivo já tratada; manter como "pa" quando faz sentido
      if (prep) {
        // evitar duplicar 'pa' quando futuro já tratado
        if (prep === 'pa' && marcadorTempo === 'futuro') continue;
        partes.push(prep);
        continue;
      }

      if (copulaIndices.has(k)) continue;
      if (this.artigos.has(norm)) continue;

      let achado = await this.traduzirPalavraPt(raw, norm, repositorio);
      // plural simples: tentar singular quando não encontrado
      if (!achado && norm.endsWith('s') && norm.length > 3) {
        achado = await this.traduzirPalavraPt(norm.slice(0, -1), norm.slice(0, -1), repositorio);
        if (!achado && norm.endsWith('es')) {
          achado = await this.traduzirPalavraPt(norm.slice(0, -2), norm.slice(0, -2), repositorio);
        }
      }
      if (achado) {
        partes.push(achado.kriolu_alupec);
        saidaTokens.push({ termoOrigem: raw, termoAlupec: achado.kriolu_alupec, encontrado: true, detalhes: achado, sugestoes: [] });
      } else {
        // pode ser uma forma flexionada que não detectámos como verbo principal
        const det = this.detectarVerbo(norm, raw);
        if (det && det.base !== verboEntrada) {
          const achadoV = await this.traduzirPalavraPt(det.base, this.normalizarToken(det.base), repositorio);
          if (achadoV) { partes.push(achadoV.kriolu_alupec); saidaTokens.push({ termoOrigem: raw, termoAlupec: achadoV.kriolu_alupec, encontrado: true, detalhes: achadoV, sugestoes: [] }); continue; }
        }
        partes.push(`[${raw}?]`);
        saidaTokens.push({ termoOrigem: raw, termoAlupec: null, encontrado: false, detalhes: null, sugestoes: [] });
      }
    }

    let texto = partes.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    if (!texto) return { texto: '', tokens: saidaTokens };
    // manter N maiúsculo
    texto = texto.replace(/^n\b/, 'N').replace(/\bn\b/g, 'N');
    const pontuacao = pergunta ? '?' : exclama ? '!' : '.';
    texto = this.capitalizar(texto.replace(/[.!?]+$/, '')) + pontuacao;
    return { texto, tokens: saidaTokens };
  }
}

module.exports = CompositorKriolu;
