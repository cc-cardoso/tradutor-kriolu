/**
 * RepositorioDicionario
 * Encapsula todas as consultas SQLite ao léxico, grafias informais, regras ALUPEC e fontes.
 * Usa cache em memória por variante para evitar leituras repetidas do léxico em cada pedido.
 */
class RepositorioDicionario {
  constructor(db, varianteCodigo = 'STG') {
    this.db = db;
    this.varianteCodigo = varianteCodigo;
    this._cacheEntradas = null;
    this._cacheRegras = null;
    this._cacheFontes = null;
    this._cacheVariantes = null;
  }

  invalidarCache() {
    this._cacheEntradas = null;
    this._cacheRegras = null;
    this._cacheFontes = null;
    this._cacheVariantes = null;
  }

  async obterRegrasAtivas() {
    if (this._cacheRegras) return this._cacheRegras;
    this._cacheRegras = await this.db.all(
      `SELECT r.*
       FROM regras_alupec r
       INNER JOIN variantes v ON v.id = r.variante_id
       WHERE v.codigo = ? AND v.ativa = 1
       ORDER BY r.ordem_aplicacao ASC`,
      [this.varianteCodigo]
    );
    return this._cacheRegras;
  }

  async obterFontes() {
    if (this._cacheFontes) return this._cacheFontes;
    this._cacheFontes = await this.db.all(`SELECT * FROM fontes_referencia ORDER BY id ASC`);
    return this._cacheFontes;
  }

  async listarVariantes() {
    if (this._cacheVariantes) return this._cacheVariantes;
    this._cacheVariantes = await this.db.all(
      `SELECT id, codigo, nome, ativa FROM variantes ORDER BY id ASC`
    );
    return this._cacheVariantes;
  }

  async buscarPorKriolu(termo) {
    const consulta = (termo || '').trim().toLowerCase();
    if (!consulta) return [];

    // 1. Procura correspondência exata na grafia oficial ALUPEC
    const exatas = await this.db.all(
      `SELECT e.id, e.kriolu_alupec, e.grafias_informais, e.portugues,
              e.classe_gramatical, e.exemplo_uso,
              f.sigla AS fonte_sigla, f.titulo_curto AS fonte_titulo, f.referencia_completa AS fonte_completa
       FROM entradas_dicionario e
       INNER JOIN variantes v ON v.id = e.variante_id
       INNER JOIN fontes_referencia f ON f.id = e.fonte_id
       WHERE v.codigo = ? AND LOWER(e.kriolu_alupec) = ?`,
      [this.varianteCodigo, consulta]
    );

    if (exatas.length > 0) return exatas;

    // 2. Procura nas variantes informais indexadas (ex.: 'tcheu,txeu')
    const todas = await this.listarTodasEntradas();
    return todas.filter((item) => {
      if (!item.grafias_informais) return false;
      const variantes = item.grafias_informais
        .split(',')
        .map((g) => g.trim().toLowerCase());
      return variantes.includes(consulta);
    });
  }

  async buscarPorPortugues(termoPt) {
    const consulta = (termoPt || '').trim().toLowerCase();
    if (!consulta) return [];

    const exatas = await this.db.all(
      `SELECT e.id, e.kriolu_alupec, e.grafias_informais, e.portugues,
              e.classe_gramatical, e.exemplo_uso,
              f.sigla AS fonte_sigla, f.titulo_curto AS fonte_titulo, f.referencia_completa AS fonte_completa
       FROM entradas_dicionario e
       INNER JOIN variantes v ON v.id = e.variante_id
       INNER JOIN fontes_referencia f ON f.id = e.fonte_id
       WHERE v.codigo = ? AND LOWER(e.portugues) = ?`,
      [this.varianteCodigo, consulta]
    );

    if (exatas.length > 0) return exatas;

    // Aceita qualquer alternativa separada por barra (ex.: "meu / minha" -> "minha").
    const todas = await this.listarTodasEntradas();
    return todas.filter((item) =>
      (item.portugues || '')
        .split('/')
        .map((g) => g.trim().toLowerCase())
        .includes(consulta)
    );
  }

  async listarTodasEntradas() {
    if (this._cacheEntradas) return this._cacheEntradas;
    this._cacheEntradas = await this.db.all(
      `SELECT e.id, e.kriolu_alupec, e.grafias_informais, e.portugues,
              e.classe_gramatical, e.exemplo_uso,
              f.sigla AS fonte_sigla, f.titulo_curto AS fonte_titulo, f.referencia_completa AS fonte_completa
       FROM entradas_dicionario e
       INNER JOIN variantes v ON v.id = e.variante_id
       INNER JOIN fontes_referencia f ON f.id = e.fonte_id
       WHERE v.codigo = ?`,
      [this.varianteCodigo]
    );
    return this._cacheEntradas;
  }
}

module.exports = RepositorioDicionario;
