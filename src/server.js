const path = require('path');
const express = require('express');
const { Database, DB_PATH } = require('../database/db');
const { garantirBaseDados } = require('../database/bootstrap');
const NormalizadorALUPEC = require('./models/NormalizadorALUPEC');
const RepositorioDicionario = require('./models/RepositorioDicionario');
const MotorSugestao = require('./models/MotorSugestao');
const MotorTraducao = require('./models/MotorTraducao');
const GestorContribuicoes = require('./models/GestorContribuicoes');
const TradutorController = require('./controllers/TradutorController');
const criarRotasApi = require('./routes/api');

async function criarApp() {
  await garantirBaseDados(DB_PATH);

  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, '..', 'public')));

  const db = new Database(DB_PATH);
  const repositorio = new RepositorioDicionario(db, 'STG');
  const regrasAtivas = await repositorio.obterRegrasAtivas();
  const entradas = await repositorio.listarTodasEntradas();
  const formasOficiais = entradas.map((entrada) => entrada.kriolu_alupec);

  const normalizador = new NormalizadorALUPEC(regrasAtivas, formasOficiais);
  const motorSugestao = new MotorSugestao();
  const motorTraducao = new MotorTraducao({
    normalizador,
    repositorio,
    motorSugestao,
  });
  const gestorContribuicoes = new GestorContribuicoes(db, 1);

  const controller = new TradutorController({
    motorTraducao,
    repositorio,
    gestorContribuicoes,
  });

  app.use('/api', criarRotasApi(controller));

  return app;
}

async function iniciarServidor(port = process.env.PORT || 3000) {
  const app = await criarApp();
  return app.listen(port, () => {
    console.log(`[Servidor] Tradutor Kriolu (ALUPEC) ativo em http://localhost:${port}`);
  });
}

// Handler serverless usado pelo Vercel (@vercel/node).
// O app é criado uma vez por instância (cold start) e reutilizado.
let appPromise;
async function handler(req, res) {
  if (!appPromise) {
    appPromise = criarApp();
  }
  const app = await appPromise;
  return app(req, res);
}

if (require.main === module) {
  iniciarServidor().catch((err) => {
    console.error('[Servidor] Falha ao iniciar:', err);
    process.exit(1);
  });
}

module.exports = handler;
module.exports.handler = handler;
module.exports.criarApp = criarApp;
module.exports.iniciarServidor = iniciarServidor;
