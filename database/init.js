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

    // Migrações append-only geradas a partir de data/lexico.csv.
    // A ordem alfabética dos nomes NNNN_*.sql garante aplicação determinística.
    const diretorioMigracoes = path.join(__dirname, 'migrations');
    const migracoes = fs.existsSync(diretorioMigracoes)
      ? fs.readdirSync(diretorioMigracoes).filter((nome) => /^\d{4}_.*\.sql$/.test(nome)).sort()
      : [];
    for (const nome of migracoes) {
      const sql = fs.readFileSync(path.join(diretorioMigracoes, nome), 'utf8');
      await db.exec(sql);
    }

    const totalPalavras = await db.get('SELECT COUNT(*) AS total FROM entradas_dicionario');
    const totalRegras = await db.get('SELECT COUNT(*) AS total FROM regras_alupec');
    const totalFontes = await db.get('SELECT COUNT(*) AS total FROM fontes_referencia');

    console.log(`[DB] Base de dados SQLite inicializada: ${dbPath}`);
    console.log(`[DB] Variante: Santiago (STG) | Entradas: ${totalPalavras.total} | Regras ALUPEC: ${totalRegras.total} | Fontes: ${totalFontes.total}`);
    console.log(`[DB] Migrações aplicadas: ${migracoes.length}`);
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
