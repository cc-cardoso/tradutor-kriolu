/**
 * ImportadorLexico
 * Responsabilidade única: transformar o ficheiro canónico data/lexico.csv
 * numa migração SQL auditável, validando variante, fonte bibliográfica,
 * duplicados e colisões entre grafias informais e formas oficiais.
 *
 * O motor determinístico continua a ler as regras e o léxico da base de dados;
 * este modelo apenas automatiza a entrada de dados, nunca a decisão linguística.
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const COLUNAS = [
  'variante_codigo',
  'fonte_sigla',
  'kriolu_alupec',
  'grafias_informais',
  'portugues',
  'classe_gramatical',
  'exemplo_uso',
];

const OBRIGATORIAS = [
  'variante_codigo',
  'fonte_sigla',
  'kriolu_alupec',
  'portugues',
  'classe_gramatical',
];

const CAMPOS_COMPARAVEIS = [
  'grafias_informais',
  'portugues',
  'classe_gramatical',
  'exemplo_uso',
  'fonte_sigla',
];

class ImportadorLexico {
  constructor({
    repositorio,
    normalizador = null,
    caminhoCsv,
    diretorioMigracoes,
    agora = () => new Date(),
  }) {
    this.repositorio = repositorio;
    this.normalizador = normalizador;
    this.caminhoCsv = caminhoCsv;
    this.diretorioMigracoes = diretorioMigracoes;
    this.agora = agora;
    this.registros = [];
    this.hashCsv = '';
  }

  /** Parser CSV minimalista com suporte a vírgulas, aspas duplas e CRLF. */
  analisarCsv(conteudo) {
    const linhas = [];
    let registro = [];
    let campo = '';
    let dentroAspas = false;
    let numeroLinha = 1;

    for (let i = 0; i < conteudo.length; i++) {
      const caractere = conteudo[i];

      if (dentroAspas) {
        if (caractere === '"') {
          if (conteudo[i + 1] === '"') {
            campo += '"';
            i++;
          } else {
            dentroAspas = false;
          }
        } else {
          campo += caractere;
        }
        continue;
      }

      if (caractere === '"') {
        dentroAspas = true;
      } else if (caractere === ',') {
        registro.push(campo);
        campo = '';
      } else if (caractere === '\n') {
        registro.push(campo);
        if (!(registro.length === 1 && registro[0].trim() === '')) {
          linhas.push({ numero: numeroLinha, campos: registro });
        }
        registro = [];
        campo = '';
        numeroLinha++;
      } else if (caractere !== '\r') {
        campo += caractere;
      }
    }

    if (campo.length > 0 || registro.length > 0) {
      registro.push(campo);
      linhas.push({ numero: numeroLinha, campos: registro });
    }

    return linhas;
  }

  async carregar() {
    const conteudo = fs
      .readFileSync(this.caminhoCsv, 'utf8')
      .replace(/^\uFEFF/, '');

    const linhas = this.analisarCsv(conteudo);
    if (linhas.length === 0) {
      throw new Error('O ficheiro CSV está vazio.');
    }

    const cabecalho = linhas[0].campos.map((coluna) => coluna.trim());
    if (cabecalho.join(',') !== COLUNAS.join(',')) {
      throw new Error(
        `Cabeçalho inválido. Esperado: ${COLUNAS.join(',')}. Obtido: ${cabecalho.join(',')}`
      );
    }

    this.registros = linhas.slice(1).map(({ numero, campos }) => {
      const registro = { linha: numero };
      COLUNAS.forEach((coluna, indice) => {
        registro[coluna] = (campos[indice] || '').trim();
      });
      return registro;
    });

    this.hashCsv = crypto.createHash('sha256').update(conteudo).digest('hex').slice(0, 12);
    return this.registros;
  }

  async validar() {
    const erros = [];
    const avisos = [];

    const variantes = new Set((await this.repositorio.listarVariantes()).map((v) => v.codigo));
    const fontes = new Set((await this.repositorio.obterFontes()).map((f) => f.sigla));
    const vistas = new Map();
    const oficiais = new Set();

    for (const registro of this.registros) {
      for (const coluna of OBRIGATORIAS) {
        if (!registro[coluna]) {
          erros.push(`linha ${registro.linha}: campo obrigatório "${coluna}" vazio.`);
        }
      }

      if (!variantes.has(registro.variante_codigo)) {
        erros.push(`linha ${registro.linha}: variante "${registro.variante_codigo}" não existe.`);
      }
      if (!fontes.has(registro.fonte_sigla)) {
        erros.push(
          `linha ${registro.linha}: fonte "${registro.fonte_sigla}" não está registada em fontes_referencia.`
        );
      }

      const chave = registro.kriolu_alupec.toLowerCase();
      if (vistas.has(chave)) {
        erros.push(
          `linha ${registro.linha}: forma oficial "${registro.kriolu_alupec}" duplicada (já na linha ${vistas.get(chave)}).`
        );
      } else {
        vistas.set(chave, registro.linha);
      }
      oficiais.add(chave);
    }

    for (const registro of this.registros) {
      const informais = registro.grafias_informais
        .split(',')
        .map((grafia) => grafia.trim().toLowerCase())
        .filter(Boolean);

      for (const grafia of informais) {
        if (oficiais.has(grafia) && grafia !== registro.kriolu_alupec.toLowerCase()) {
          // Aviso, não erro: o léxico atual já contém casos legítimos (ex.: "da"
          // e "dos" são formas oficiais e também grafias informais de "di").
          avisos.push(
            `linha ${registro.linha}: grafia informal "${grafia}" colide com a forma oficial de outra entrada — confirmar precedência na busca.`
          );
        }
      }
    }

    // Aviso auditável: uma forma nova que o normalizador reescreveria precisa
    // de confirmação lexicográfica (pode ser uma exceção legítima, como "korason").
    if (this.normalizador) {
      const atuais = await this.repositorio.listarTodasEntradas();
      const chavesAtuais = new Set(atuais.map((entrada) => entrada.kriolu_alupec.toLowerCase()));

      for (const registro of this.registros) {
        if (chavesAtuais.has(registro.kriolu_alupec.toLowerCase())) continue;
        const resultado = this.normalizador.normalizarPalavra(registro.kriolu_alupec, 0);
        if (resultado.normalizada.toLowerCase() !== registro.kriolu_alupec.toLowerCase()) {
          avisos.push(
            `linha ${registro.linha}: "${registro.kriolu_alupec}" seria normalizada para "${resultado.normalizada}". Confirmar se é exceção ALUPEC.`
          );
        }
      }
    }

    return { erros, avisos };
  }

  async calcularAlteracoes() {
    const atuais = await this.repositorio.listarTodasEntradas();
    const mapa = new Map(
      atuais.map((entrada) => [entrada.kriolu_alupec.toLowerCase(), entrada])
    );

    const insercoes = [];
    const atualizacoes = [];

    for (const registro of this.registros) {
      const anterior = mapa.get(registro.kriolu_alupec.toLowerCase());
      if (!anterior) {
        insercoes.push(registro);
        continue;
      }

      const mudou = CAMPOS_COMPARAVEIS.some(
        (campo) => (anterior[campo] || '') !== registro[campo]
      );
      if (mudou) {
        atualizacoes.push({ anterior, novo: registro });
      }
    }

    return { insercoes, atualizacoes };
  }

  sqlTexto(valor) {
    return `'${String(valor == null ? '' : valor).replace(/'/g, "''")}'`;
  }

  gerarMigracao({ insercoes, atualizacoes }) {
    if (insercoes.length === 0 && atualizacoes.length === 0) return null;

    fs.mkdirSync(this.diretorioMigracoes, { recursive: true });
    const existentes = fs
      .readdirSync(this.diretorioMigracoes)
      .filter((nome) => /^\d{4}_.*\.sql$/.test(nome));
    const proximoNumero =
      existentes.reduce((maior, nome) => Math.max(maior, parseInt(nome.slice(0, 4), 10)), 0) + 1;
    const nome = `${String(proximoNumero).padStart(4, '0')}_importar_lexico.sql`;

    const bloco = [
      `-- Importação automática do léxico — ${this.agora().toISOString()}`,
      `-- Fonte canónica: data/lexico.csv (sha256:${this.hashCsv})`,
      `-- Novas entradas: ${insercoes.length} | Atualizações: ${atualizacoes.length}`,
      '',
    ];

    for (const registro of insercoes) {
      const forma = this.sqlTexto(registro.kriolu_alupec);
      bloco.push(
        'INSERT INTO entradas_dicionario',
        '  (variante_id, fonte_id, kriolu_alupec, grafias_informais, portugues, classe_gramatical, exemplo_uso)',
        'SELECT v.id, f.id, ' +
          [
            forma,
            this.sqlTexto(registro.grafias_informais),
            this.sqlTexto(registro.portugues),
            this.sqlTexto(registro.classe_gramatical),
            this.sqlTexto(registro.exemplo_uso),
          ].join(', '),
        'FROM variantes v, fontes_referencia f',
        `WHERE v.codigo = ${this.sqlTexto(registro.variante_codigo)} AND f.sigla = ${this.sqlTexto(registro.fonte_sigla)}`,
        '  AND NOT EXISTS (',
        '    SELECT 1 FROM entradas_dicionario e',
        '    WHERE e.variante_id = v.id AND LOWER(e.kriolu_alupec) = LOWER(' + forma + ')',
        '  );',
        ''
      );
    }

    for (const { anterior, novo } of atualizacoes) {
      const forma = this.sqlTexto(novo.kriolu_alupec);
      bloco.push(
        `-- Atualização de "${novo.kriolu_alupec}" (antes: ${anterior.portugues || '—'})`,
        'UPDATE entradas_dicionario SET',
        `  grafias_informais = ${this.sqlTexto(novo.grafias_informais)},`,
        `  portugues = ${this.sqlTexto(novo.portugues)},`,
        `  classe_gramatical = ${this.sqlTexto(novo.classe_gramatical)},`,
        `  exemplo_uso = ${this.sqlTexto(novo.exemplo_uso)},`,
        `  fonte_id = (SELECT id FROM fontes_referencia WHERE sigla = ${this.sqlTexto(novo.fonte_sigla)})`,
        'WHERE variante_id = (SELECT id FROM variantes WHERE codigo = ' +
          this.sqlTexto(novo.variante_codigo) +
          ')',
        '  AND LOWER(kriolu_alupec) = LOWER(' + forma + ');',
        ''
      );
    }

    const caminho = path.join(this.diretorioMigracoes, nome);
    fs.writeFileSync(caminho, bloco.join('\n'), 'utf8');
    return caminho;
  }

  async executar() {
    await this.carregar();
    const { erros, avisos } = await this.validar();
    if (erros.length > 0) {
      const falha = new Error('Validação do léxico falhou:\n- ' + erros.join('\n- '));
      falha.erros = erros;
      throw falha;
    }

    const { insercoes, atualizacoes } = await this.calcularAlteracoes();
    const migracao = this.gerarMigracao({ insercoes, atualizacoes });

    return {
      total: this.registros.length,
      insercoes: insercoes.length,
      atualizacoes: atualizacoes.length,
      avisos,
      migracao,
    };
  }
}

module.exports = ImportadorLexico;
module.exports.COLUNAS = COLUNAS;
