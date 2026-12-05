// Database access: one shared connection pool for the whole API.
// A pool keeps a few open connections and lends them out per query,
// instead of opening a new connection (slow) for every request.
import pg from 'pg'; // third-party package "pg" (node-postgres)

// DATABASE_URL comes from docker-compose.yml. Its host part is "db",
// the Compose service name, which Docker's network resolves to the db container.
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  // Give up connecting after 2 s (default: wait forever). With db stopped, looking up the name "db"
  // took ~5 s to fail (EAI_AGAIN), so users waited that long for an error. Found 2026-12-05.
  connectionTimeoutMillis: 2000,
});

// If the database drops an idle connection (e.g. Postgres restarts), the pool emits an 'error' event.
// In Node, an 'error' event with no listener crashes the whole process. Log it instead:
// the pool discards the broken connection and opens a fresh one for the next query.
// (Found 2026-12-02: `docker compose stop db` crashed the api with "Unhandled 'error' event".)
pool.on('error', (err) => {
  console.error('Idle database connection error:', err.message);
});
