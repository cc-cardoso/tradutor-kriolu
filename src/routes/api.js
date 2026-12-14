const express = require('express');

function criarRotasApi(controller) {
  const router = express.Router();

  router.get('/health', (req, res) => {
    res.json({
      status: 'ok',
      projeto: 'Tradutor Kriolu (ALUPEC)',
      variante: 'Santiago (STG)',
      timestamp: new Date().toISOString(),
    });
  });

  router.get('/traduzir', (req, res) => controller.traduzir(req, res));
  router.get('/regras', (req, res) => controller.listarRegras(req, res));
  router.get('/sugestoes', (req, res) => controller.listarSugestoes(req, res));
  router.post('/sugestoes', (req, res) => controller.criarSugestao(req, res));

  return router;
}

module.exports = criarRotasApi;
