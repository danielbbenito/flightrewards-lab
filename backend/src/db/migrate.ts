// Migration runner: applies every not-yet-applied .sql file in backend/migrations, in name order.
// Run: `npm run migrate` (the api container also runs it on every start, see docker-compose.yml).
import { readdir, readFile } from 'node:fs/promises';
import { pool } from './pool.ts';

const migrationsDir = new URL('../../migrations/', import.meta.url);

async function migrate() {
  // A table that remembers which migrations already ran.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename   text PRIMARY KEY,
      applied_at timestamptz NOT NULL DEFAULT now()
    )`);

  const applied = new Set(
    (await pool.query<{ filename: string }>('SELECT filename FROM schema_migrations')).rows.map((r) => r.filename),
  );
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();

  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await readFile(new URL(file, migrationsDir), 'utf8');

    // One transaction per migration: either the whole file applies and is recorded, or nothing does.
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      await client.query(sql);
      await client.query('INSERT INTO schema_migrations (filename) VALUES ($1)', [file]);
      await client.query('COMMIT');
      console.log(`Applied migration ${file}`);
    } catch (err) {
      await client.query('ROLLBACK');
      throw new Error(`Migration ${file} failed; nothing from it was applied.`, { cause: err });
    } finally {
      client.release(); // give the connection back to the pool
    }
  }
  console.log('Migrations up to date.');
}

migrate()
  .then(() => pool.end())
  .catch((err) => {
    console.error(err);
    process.exit(1); // non-zero exit = failure, so the api won't start on a broken schema
  });
