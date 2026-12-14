/**
 * CompositorFrases
 * Constrói a frase em Português a partir dos tokens já resolvidos pelo
 * RepositorioDicionario. Mantém a tradução determinística e auditável:
 * - pronomes e partículas aspectuais têm tratamento gramatical explícito;
 * - verbos são conjugados em presente ou pretérito;
 * - o complemento é traduzido com preposições, artigos e concordância básica.
 */
class CompositorFrases {
  constructor() {
    this.pronomes = {
      N: { portugues: 'eu', pessoa: '1s' },
      bu: { portugues: 'tu', pessoa: '2s' },
      el: { portugues: 'ele', pessoa: '3s' },
      nu: { portugues: 'nós', pessoa: '1p' },
      nhos: { portugues: 'vocês', pessoa: '2p' },
      es: { portugues: 'eles', pessoa: '3p' },
    };

    this.particulas = new Set(['ta', 'sta', 'ka', 'dja', 'ba']);

    this.preposicoes = {
      ku: 'com',
      di: 'de',
      na: 'em',
      pa: 'para',
      sobri: 'sobre',
      entre: 'entre',
      sen: 'sem',
    };

    this.nomesMasculinos = new Set([
      'dia', 'problema', 'sistema', 'idioma', 'planeta', 'mapa', 'tema',
      'clima', 'poema', 'programa', 'telefone', 'carro', 'hospital', 'banco',
    ]);

    this.nomesFemininos = new Set([
      'mãe', 'mulher', 'gente', 'terra', 'paz', 'carne', 'dor', 'mão',
      'água', 'noite', 'tarde', 'cidade', 'viagem', 'arte', 'sorte', 'saúde',
      'sede', 'fome', 'escola', 'música', 'praia', 'rua', 'casa', 'porta',
      'janela', 'cama', 'cadeira', 'cozinha', 'conta', 'farmácia',
      'biblioteca', 'universidade', 'avó', 'irmã', 'tia', 'prima', 'amiga',
      'minina', 'galinha', 'banana',
    ]);
  }

  capitalizar(texto) {
    if (!texto) return '';
    return texto.charAt(0).toUpperCase() + texto.slice(1);
  }

  classe(token) {
    return ((token && token.detalhes && token.detalhes.classe_gramatical) || '').toLowerCase();
  }

  termo(token) {
    return ((token && token.termoAlupec) || '').toLowerCase();
  }

  /**
   * Devolve a primeira aceção utilizável do campo "portugues".
   * Para adjetivos, evita aceções verbais (ex.: sabi -> "bom", não "saber").
   */
  glosa(token, papel = 'nome') {
    if (!token || !token.detalhes) return token ? token.termoAlupec : '';
    const alternativas = (token.detalhes.portugues || '')
      .split('/')
      .map((g) => g.trim())
      .filter(Boolean);

    if (alternativas.length === 0) return token.termoAlupec;
    const cls = this.classe(token);

    if (papel === 'adjetivo' && cls.includes('adjetivo')) {
      const verbal = alternativas.findIndex((g) => /(ar|er|ir)$/.test(g));
      if (verbal === 0 && alternativas.length > 1) return alternativas[1];
    }

    return alternativas[0];
  }

  infinitivo(token) {
    const g = this.glosa(token, 'verbo');
    return g.replace(/^estar \(.*$/, 'estar');
  }

  pessoaDoSujeito(sujeito) {
    return (sujeito && sujeito.pessoa) || '3s';
  }

  indicePessoa(pessoa) {
    return { '1s': 0, '2s': 1, '3s': 2, '1p': 3, '2p': 4, '3p': 5 }[pessoa] ?? 2;
  }

  genero(glosa) {
    const g = (glosa || '').toLowerCase();
    if (this.nomesFemininos.has(g)) return 'f';
    if (this.nomesMasculinos.has(g)) return 'm';
    if (/(ção|são|dade|agem|ice|eza|a)$/.test(g)) return 'f';
    return 'm';
  }

  artigo(glosa) {
    return this.genero(glosa) === 'f' ? 'a' : 'o';
  }

  pluralizarAdjetivo(glosa) {
    const g = (glosa || '').toLowerCase();
    if (!g || g.endsWith('s')) return glosa;
    if (g.endsWith('z')) return `${glosa.slice(0, -1)}zes`;
    if (/[aeiouáéíóúâêôãõ]$/.test(g)) return `${glosa}s`;
    return `${glosa}es`;
  }

  contrair(preposicao, glosa) {
    const genero = this.genero(glosa);
    if (preposicao === 'de') return genero === 'f' ? 'da' : 'do';
    if (preposicao === 'em') return genero === 'f' ? 'na' : 'no';
    if (preposicao === 'a') return genero === 'f' ? 'à' : 'ao';
    return `${preposicao} ${this.artigo(glosa)}`;
  }

  conjugar(infinitivo, pessoa = '3s', tempo = 'presente') {
    const inf = (infinitivo || '').toLowerCase().trim();
    if (!inf) return '';

    const i = this.indicePessoa(pessoa);
    const presenteIrregular = {
      ser: ['sou', 'és', 'é', 'somos', 'sois', 'são'],
      estar: ['estou', 'estás', 'está', 'estamos', 'estais', 'estão'],
      ir: ['vou', 'vais', 'vai', 'vamos', 'ides', 'vão'],
      ter: ['tenho', 'tens', 'tem', 'temos', 'tendes', 'têm'],
      saber: ['sei', 'sabes', 'sabe', 'sabemos', 'sabeis', 'sabem'],
      querer: ['quero', 'queres', 'quer', 'queremos', 'quereis', 'querem'],
      fazer: ['faço', 'fazes', 'faz', 'fazemos', 'fazeis', 'fazem'],
      poder: ['posso', 'podes', 'pode', 'podemos', 'podeis', 'podem'],
      dever: ['devo', 'deves', 'deve', 'devemos', 'deveis', 'devem'],
      dar: ['dou', 'dás', 'dá', 'damos', 'dais', 'dão'],
      vir: ['venho', 'vens', 'vem', 'vimos', 'vindes', 'vêm'],
      ver: ['vejo', 'vês', 'vê', 'vemos', 'vedes', 'veem'],
      ler: ['leio', 'lês', 'lê', 'lemos', 'ledes', 'leem'],
      ouvir: ['ouço', 'ouves', 'ouve', 'ouvimos', 'ouvis', 'ouvem'],
      dormir: ['durmo', 'dormes', 'dorme', 'dormimos', 'dormis', 'dormem'],
      pedir: ['peço', 'pedes', 'pede', 'pedimos', 'pedis', 'pedem'],
      perder: ['perco', 'perdes', 'perde', 'perdemos', 'perdeis', 'perdem'],
      dizer: ['digo', 'dizes', 'diz', 'dizemos', 'dizeis', 'dizem'],
      trazer: ['trago', 'trazes', 'traz', 'trazemos', 'trazeis', 'trazem'],
      conseguir: ['consigo', 'consegues', 'consegue', 'conseguimos', 'conseguis', 'conseguem'],
      começar: ['começo', 'começas', 'começa', 'começamos', 'começais', 'começam'],
    };

    const preteritoIrregular = {
      ser: ['fui', 'foste', 'foi', 'fomos', 'fostes', 'foram'],
      ir: ['fui', 'foste', 'foi', 'fomos', 'fostes', 'foram'],
      estar: ['estive', 'estiveste', 'esteve', 'estivemos', 'estivestes', 'estiveram'],
      ter: ['tive', 'tiveste', 'teve', 'tivemos', 'tivestes', 'tiveram'],
      fazer: ['fiz', 'fizeste', 'fez', 'fizemos', 'fizestes', 'fizeram'],
      vir: ['vim', 'vieste', 'veio', 'viemos', 'viestes', 'vieram'],
      ver: ['vi', 'viste', 'viu', 'vimos', 'vistes', 'viram'],
      dar: ['dei', 'deste', 'deu', 'demos', 'destes', 'deram'],
      poder: ['pude', 'pudeste', 'pôde', 'pudemos', 'pudestes', 'puderam'],
      saber: ['soube', 'soubeste', 'soube', 'soubemos', 'soubestes', 'souberam'],
      querer: ['quis', 'quiseste', 'quis', 'quisemos', 'quisestes', 'quiseram'],
      dizer: ['disse', 'disseste', 'disse', 'dissemos', 'dissestes', 'disseram'],
      trazer: ['trouxe', 'trouxeste', 'trouxe', 'trouxemos', 'trouxestes', 'trouxeram'],
      conseguir: ['consegui', 'conseguiste', 'conseguiu', 'conseguimos', 'conseguistes', 'conseguiram'],
      começar: ['comecei', 'começaste', 'começou', 'começámos', 'começastes', 'começaram'],
    };

    if (tempo === 'pretérito') {
      if (preteritoIrregular[inf]) return preteritoIrregular[inf][i];
      if (inf.endsWith('ar')) {
        return ['ei', 'aste', 'ou', 'amos', 'astes', 'aram'][i]
          ? inf.slice(0, -2) + ['ei', 'aste', 'ou', 'amos', 'astes', 'aram'][i]
          : inf;
      }
      return inf.slice(0, -2) + ['i', 'este', 'eu', 'emos', 'estes', 'eram'][i];
    }

    if (presenteIrregular[inf]) return presenteIrregular[inf][i];
    if (inf.endsWith('ar')) return inf.slice(0, -2) + ['o', 'as', 'a', 'amos', 'ais', 'am'][i];
    if (inf.endsWith('er')) return inf.slice(0, -2) + ['o', 'es', 'e', 'emos', 'eis', 'em'][i];
    if (inf.endsWith('ir')) return inf.slice(0, -2) + ['o', 'es', 'e', 'imos', 'is', 'em'][i];
    return inf;
  }

  frasePossessiva(determinante, nome) {
    if (!nome) return '';
    const glosaNome = this.glosa(nome);
    if (this.termo(determinante) === 'nha') {
      const possessivo = this.genero(glosaNome) === 'f' ? 'minha' : 'meu';
      return `${this.artigo(glosaNome)} ${possessivo} ${glosaNome}`;
    }
    if (this.termo(determinante) === 'kel') {
      return `${this.genero(glosaNome) === 'f' ? 'aquela' : 'aquele'} ${glosaNome}`;
    }
    return `${this.artigo(glosaNome)} ${glosaNome}`;
  }

  fraseSujeito(tokens) {
    if (!tokens.length) return { sujeito: null, consumidos: 0 };

    const primeiro = tokens[0];
    const termo = this.termo(primeiro);
    const pronome = this.pronomes[termo] || this.pronomes[primeiro.termoAlupec];

    if (pronome) {
      return {
        sujeito: { portugues: pronome.portugues, pessoa: pronome.pessoa },
        consumidos: 1,
      };
    }

    const cls = this.classe(primeiro);
    if (cls.includes('determinante') && tokens[1]) {
      return {
        sujeito: { portugues: this.frasePossessiva(primeiro, tokens[1]), pessoa: '3s' },
        consumidos: 2,
      };
    }

    if (cls.includes('substantivo') && tokens[1]) {
      const glosaNome = this.glosa(primeiro);
      return {
        sujeito: { portugues: `${this.artigo(glosaNome)} ${glosaNome}`, pessoa: '3s' },
        consumidos: 1,
      };
    }

    return { sujeito: null, consumidos: 0 };
  }

  eParticula(token) {
    return this.particulas.has(this.termo(token)) || this.classe(token).includes('partícula');
  }

  eVerbo(token) {
    const cls = this.classe(token);
    return cls.includes('verbo') && !cls.includes('partícula');
  }

  traduzirComplemento(tokens, contexto = {}) {
    const partes = [];
    let i = 0;

    while (i < tokens.length) {
      const token = tokens[i];
      if (!token || !token.detalhes) {
        partes.push(`[${token ? token.termoAlupec : '?'}?]`);
        i++;
        continue;
      }

      const termo = this.termo(token);
      const cls = this.classe(token);

      if (termo === 'nha' || termo === 'kel') {
        partes.push(this.frasePossessiva(token, tokens[i + 1]));
        i += 2;
        continue;
      }

      if (this.preposicoes[termo]) {
        const preposicao = this.preposicoes[termo];
        const proximo = tokens[i + 1];
        if (proximo && this.classe(proximo).includes('substantivo')) {
          const glosaNome = this.glosa(proximo);
          const anterior = partes[partes.length - 1];
          const depoisDeQuantificador = ['pouco', 'muito', 'bastante', 'um', 'uma'].includes(anterior);
          if (preposicao === 'de' && depoisDeQuantificador) {
            partes.push(`de ${glosaNome}`);
          } else if (['de', 'em', 'a'].includes(preposicao)) {
            partes.push(`${this.contrair(preposicao, glosaNome)} ${glosaNome}`);
          } else if (preposicao === 'para') {
            partes.push(`para ${this.artigo(glosaNome)} ${glosaNome}`);
          } else {
            partes.push(`${preposicao} ${glosaNome}`);
          }
          i += 2;
          continue;
        }
        partes.push(preposicao);
        i++;
        continue;
      }

      if (termo === 'un') {
        const proximo = tokens[i + 1];
        const glosaNome = proximo ? this.glosa(proximo) : '';
        partes.push(this.genero(glosaNome) === 'f' ? 'uma' : 'um');
        i++;
        continue;
      }

      // Adjetivos (mesmo quando a classe é "verbo / adjetivo", ex.: sabi -> bom)
      if (cls.includes('adjetivo')) {
        const adjetivo = this.glosa(token, 'adjetivo');
        partes.push(contexto.plural ? this.pluralizarAdjetivo(adjetivo) : adjetivo);
        i++;
        continue;
      }

      if (cls.includes('verbo') && !cls.includes('partícula')) {
        partes.push(this.infinitivo(token));
        i++;
        continue;
      }

      partes.push(this.glosa(token, 'nome'));
      i++;
    }

    return partes.join(' ').replace(/\s+/g, ' ').trim();
  }

  comporPortugues(tokens, opcoes = {}) {
    if (!Array.isArray(tokens) || tokens.length === 0) return '';

    const resolvidos = tokens.filter((t) => t && t.termoAlupec);
    if (resolvidos.length === 0) return '';

    const original = (opcoes.original || '').trim();
    const pergunta = /\?\s*$/.test(original);
    const exclama = /!\s*$/.test(original);

    let indice = 0;
    const { sujeito, consumidos } = this.fraseSujeito(resolvidos);
    indice += consumidos;

    const marcadores = { ka: false, dja: false, sta: false, ta: false, ba: false };
    while (indice < resolvidos.length && this.eParticula(resolvidos[indice])) {
      const termo = this.termo(resolvidos[indice]);
      if (Object.prototype.hasOwnProperty.call(marcadores, termo)) marcadores[termo] = true;
      indice++;
    }

    let verbo = null;
    if (indice < resolvidos.length && this.eVerbo(resolvidos[indice])) {
      const cls = this.classe(resolvidos[indice]);
      const adjetivoComCopula = marcadores.sta && cls.includes('adjetivo') && !marcadores.ta;
      if (!adjetivoComCopula) {
        verbo = resolvidos[indice];
        indice++;
      }
    }

    const complemento = resolvidos.slice(indice);
    const pessoa = this.pessoaDoSujeito(sujeito);
    const plural = ['1p', '2p', '3p'].includes(pessoa);
    const contexto = { plural };
    const partes = [];

    if (sujeito) partes.push(sujeito.portugues);
    if (marcadores.ka) partes.push('não');
    if (marcadores.dja) partes.push('já');

    if (marcadores.sta) {
      if (verbo) {
        partes.push(`${this.conjugar('estar', pessoa, 'presente')} a ${this.infinitivo(verbo)}`);
      } else {
        partes.push(this.conjugar('estar', pessoa, 'presente'));
      }
    } else if (verbo) {
      const tempo = marcadores.dja || marcadores.ba ? 'pretérito' : 'presente';
      partes.push(this.conjugar(this.infinitivo(verbo), pessoa, tempo));
    } else if (complemento.length > 0) {
      partes.push(this.conjugar('ser', pessoa, 'presente'));
    }

    if (verbo && ['ir', 'chegar'].includes(this.infinitivo(verbo)) && complemento.length > 0) {
      const primeiro = complemento[0];
      if (primeiro && this.classe(primeiro).includes('substantivo')) {
        const glosaNome = this.glosa(primeiro);
        const preposicao = this.infinitivo(verbo) === 'ir' ? 'para' : 'a';
        partes.push(
          preposicao === 'para'
            ? `para ${this.artigo(glosaNome)} ${glosaNome}`
            : `${this.contrair('a', glosaNome)} ${glosaNome}`
        );
        partes.push(this.traduzirComplemento(complemento.slice(1), contexto));
      } else {
        partes.push(this.traduzirComplemento(complemento, contexto));
      }
    } else if (complemento.length > 0) {
      partes.push(this.traduzirComplemento(complemento, contexto));
    }

    const frase = partes.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    if (!frase) return '';

    const pontuacao = pergunta ? '?' : exclama ? '!' : '.';
    return `${this.capitalizar(frase)}${pontuacao}`;
  }
}

module.exports = CompositorFrases;
