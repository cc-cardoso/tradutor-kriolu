const path = require('path');
const sqlite3 = require('sqlite3').verbose();

// No Vercel (e em produção) o sistema de ficheiros do projeto é só de leitura.
// A base de dados é recriada em /tmp a partir de schema.sql + seed.sql.
const DB_PATH =
  process.env.DB_PATH ||
  (process.env.VERCEL || process.env.NODE_ENV === 'production'
    ? path.join('/tmp', 'kriolu_alupec.sqlite')
    : path.join(__dirname, 'kriolu_alupec.sqlite'));

class Database {
  constructor(dbPath = DB_PATH) {
    this.db = new sqlite3.Database(dbPath);
  }

  run(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.run(sql, params, function (err) {
        if (err) return reject(err);
        resolve({ lastID: this.lastID, changes: this.changes });
      });
    });
  }

  get(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.get(sql, params, (err, row) => {
        if (err) return reject(err);
        resolve(row);
      });
    });
  }

  all(sql, params = []) {
    return new Promise((resolve, reject) => {
      this.db.all(sql, params, (err, rows) => {
        if (err) return reject(err);
        resolve(rows);
      });
    });
  }

  exec(sql) {
    return new Promise((resolve, reject) => {
      this.db.exec(sql, (err) => {
        if (err) return reject(err);
        resolve();
      });
    });
  }

  close() {
    return new Promise((resolve, reject) => {
      this.db.close((err) => {
        if (err) return reject(err);
        resolve();
      });
    });
  }
}

module.exports = { Database, DB_PATH };
