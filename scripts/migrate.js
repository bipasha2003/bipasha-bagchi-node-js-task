const fs = require('fs/promises');
const path = require('path');
const mysql = require('mysql2/promise');
const { db } = require('../src/config/env');

const migrationsDir = path.join(__dirname, '../database/migrations');

async function migrate() {
  const connection = await mysql.createConnection({ ...db, multipleStatements: true });

  try {
    await connection.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name VARCHAR(255) NOT NULL PRIMARY KEY,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `);

    const [rows] = await connection.query('SELECT name FROM schema_migrations');
    const applied = new Set(rows.map((row) => row.name));
    const files = (await fs.readdir(migrationsDir)).filter((file) => file.endsWith('.sql')).sort();

    for (const file of files) {
      if (applied.has(file)) continue;
      await connection.query(await fs.readFile(path.join(migrationsDir, file), 'utf8'));
      await connection.query('INSERT INTO schema_migrations (name) VALUES (?)', [file]);
      console.log(`Applied ${file}`);
    }

    console.log('Database is up to date');
  } finally {
    await connection.end();
  }
}

migrate().catch((err) => {
  console.error('Migration failed:', err.message);
  process.exit(1);
});
