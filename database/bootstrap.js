const { Database, DB_PATH } = require('./db');
const { inicializarBaseDados } = require('./init');

/**
 * Garante que a base de dados existe e está povoada.
 * Em ambientes serverless (Vercel), o sistema de ficheiros é efémero e
 * só de leitura fora de /tmp, pelo que a base é recriada a partir de
 * schema.sql + seed.sql no primeiro arranque (cold start).
 */
async function garantirBaseDados(dbPath = DB_PATH) {
  const db = new Database(dbPath);
  try {
    const tabela = await db.get(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'entradas_dicionario'"
    );

    if (tabela) {
      return false;
    }
  } finally {
    await db.close();
  }

  await inicializarBaseDados(dbPath);
  return true;
}

module.exports = { garantirBaseDados };
