/**
 * GestorContribuicoes
 * Persiste sugestões comunitárias sem recolher nome, e-mail ou IP (CNPD Cabo Verde).
 *
 * Em ambiente serverless (Vercel), o SQLite vive em /tmp e é efémero. Quando
 * existe um GitHub token (GITHUB_SUGESTOES_TOKEN) e um repositório configurado
 * (GITHUB_SUGESTOES_REPO, ex.: "cc-cardoso/tradutor-kriolu"), cada sugestão é
 * também enviada para um issue anónimo, garantindo persistência para revisão
 * lexicográfica. O SQLite local continua a ser a fonte primária em desenvolvimento.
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

    const sugestao = {
      id: resultado.lastID,
      termo_kriolu: termo,
      traducao_portugues: traducao,
      contexto_uso: contexto,
      estado: 'pendente',
    };

    await this.persistirExternamente(sugestao);
    return sugestao;
  }

  async persistirExternamente(sugestao) {
    const token = process.env.GITHUB_SUGESTOES_TOKEN;
    const repo = process.env.GITHUB_SUGESTOES_REPO;
    if (!token || !repo) return null;

    const titulo = `[Léxico] ${sugestao.termo_kriolu} → ${sugestao.traducao_portugues}`;
    const corpo = [
      'Sugestão anónima recebida através do Tradutor Kriolu (ALUPEC).',
      '',
      `- **Termo em Kriolu:** ${sugestao.termo_kriolu}`,
      `- **Equivalente em Português:** ${sugestao.traducao_portugues}`,
      `- **Contexto:** ${sugestao.contexto_uso || '—'}`,
      `- **Variante:** Santiago (STG)`,
      '',
      '_Nenhum dado pessoal foi recolhido (CNPD-CV)._',
    ].join('\n');

    try {
      const resposta = await fetch(`https://api.github.com/repos/${repo}/issues`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': 'tradutor-kriolu-alupec',
        },
        body: JSON.stringify({ title: titulo, body: corpo, labels: ['sugestao-lexico'] }),
      });

      if (!resposta.ok) {
        console.error('[GestorContribuicoes] Falha ao persistir sugestão no GitHub:', resposta.status);
        return null;
      }
      const dados = await resposta.json();
      return dados.html_url || null;
    } catch (err) {
      console.error('[GestorContribuicoes] Erro ao persistir sugestão:', err.message);
      return null;
    }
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
