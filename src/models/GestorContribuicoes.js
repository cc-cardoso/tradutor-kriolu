/**
 * GestorContribuicoes
 * Persiste sugestões comunitárias sem recolher nome, e-mail ou IP (CNPD Cabo Verde).
 */
class GestorContribuicoes {
  constructor(db, varianteId = 1) {
    this.db = db;
    this.varianteId = varianteId;
  }

  async criarSugestao({ termoKriolu, traducaoPortugues, contextoUso = '' }) {
    const termo = (termoKriolu || '').trim();
    const traducao = (traducaoPortugues || '').trim();
    const contexto = (contextoUso || '').trim().slice(0, 240);

    if (!termo || !traducao) {
      const erro = new Error('Preenche o termo em Kriolu e o equivalente em Português.');
      erro.statusCode = 400;
      throw erro;
    }

    const resultado = await this.db.run(
      `INSERT INTO sugestoes_colaboradores (variante_id, termo_kriolu, traducao_portugues, contexto_uso, estado)
       VALUES (?, ?, ?, ?, 'pendente')`,
      [this.varianteId, termo, traducao, contexto]
    );

    return {
      id: resultado.lastID,
      termo_kriolu: termo,
      traducao_portugues: traducao,
      contexto_uso: contexto,
      estado: 'pendente',
    };
  }

  async listarSugestoes(estado = null) {
    if (estado) {
      return this.db.all(
        `SELECT id, termo_kriolu, traducao_portugues, contexto_uso, estado, criado_em
         FROM sugestoes_colaboradores
         WHERE estado = ?
         ORDER BY id DESC`,
        [estado]
      );
    }

    return this.db.all(
      `SELECT id, termo_kriolu, traducao_portugues, contexto_uso, estado, criado_em
       FROM sugestoes_colaboradores
       ORDER BY id DESC`
    );
  }
}

module.exports = GestorContribuicoes;
