class TradutorController {
  constructor({ motorTraducao, repositorio, gestorContribuicoes }) {
    this.motorTraducao = motorTraducao;
    this.repositorio = repositorio;
    this.gestorContribuicoes = gestorContribuicoes;
  }

  async traduzir(req, res) {
    try {
      const textoBruto = (req.query.q || '').trim();
      const direcao = req.query.direcao === 'pt-kriolu' ? 'pt-kriolu' : 'kriolu-pt';

      if (!textoBruto) {
        return res.status(400).json({
          erro: 'Parâmetro "q" obrigatório.',
        });
      }

      const resultado =
        direcao === 'kriolu-pt'
          ? await this.motorTraducao.traduzirKrioluParaPortugues(textoBruto)
          : await this.motorTraducao.traduzirPortuguesParaKriolu(textoBruto);

      return res.json(resultado);
    } catch (err) {
      console.error('[TradutorController] Erro:', err);
      return res.status(500).json({ erro: 'Erro interno ao processar tradução.' });
    }
  }

  async listarRegras(req, res) {
    try {
      const regras = await this.repositorio.obterRegrasAtivas();
      const fontes = await this.repositorio.obterFontes();
      return res.json({
        variante: 'Santiago (STG)',
        totalRegras: regras.length,
        regras,
        fontes,
      });
    } catch (err) {
      return res.status(500).json({ erro: 'Erro ao carregar regras e fontes.' });
    }
  }

  async criarSugestao(req, res) {
    try {
      const nova = await this.gestorContribuicoes.criarSugestao(req.body || {});
      return res.status(201).json({
        mensagem: 'Sugestão guardada para revisão lexicográfica. Obrigado!',
        sugestao: nova,
      });
    } catch (err) {
      return res.status(err.statusCode || 500).json({ erro: err.message });
    }
  }

  async listarSugestoes(req, res) {
    try {
      const estado = req.query.estado || null;
      const sugestoes = await this.gestorContribuicoes.listarSugestoes(estado);
      return res.json({ total: sugestoes.length, sugestoes });
    } catch (err) {
      return res.status(500).json({ erro: 'Erro ao listar sugestões.' });
    }
  }
}

module.exports = TradutorController;
