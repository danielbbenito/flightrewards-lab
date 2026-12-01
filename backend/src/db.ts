// Database access: one shared connection pool for the whole API.
// A pool keeps a few open connections and lends them out per query,
// instead of opening a new connection (slow) for every request.
import pg from 'pg'; // third-party package "pg" (node-postgres)

// DATABASE_URL comes from docker-compose.yml. Its host part is "db",
// the Compose service name, which Docker's network resolves to the db container.
export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});
