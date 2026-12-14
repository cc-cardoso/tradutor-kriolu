const fs = require('fs');
const path = require('path');
const { Database, DB_PATH } = require('./db');

async function inicializarBaseDados(dbPath = DB_PATH) {
  const db = new Database(dbPath);
  try {
    const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
    const seedSql = fs.readFileSync(path.join(__dirname, 'seed.sql'), 'utf8');

    await db.exec(schemaSql);
    await db.exec(seedSql);

    const totalPalavras = await db.get('SELECT COUNT(*) AS total FROM entradas_dicionario');
    const totalRegras = await db.get('SELECT COUNT(*) AS total FROM regras_alupec');
    const totalFontes = await db.get('SELECT COUNT(*) AS total FROM fontes_referencia');

    console.log(`[DB] Base de dados SQLite inicializada: ${dbPath}`);
    console.log(`[DB] Variante: Santiago (STG) | Entradas: ${totalPalavras.total} | Regras ALUPEC: ${totalRegras.total} | Fontes: ${totalFontes.total}`);
  } finally {
    await db.close();
  }
}

if (require.main === module) {
  inicializarBaseDados().catch((err) => {
    console.error('[DB] Erro ao inicializar base de dados:', err);
    process.exit(1);
  });
}

module.exports = { inicializarBaseDados };
