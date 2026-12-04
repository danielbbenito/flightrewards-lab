// Entry point of the API: Node runs this file first (see "start" in package.json).
import express from 'express'; // third-party HTTP framework
import { pool } from './db/pool.ts'; // our own code

const app = express();

// Route: when an HTTP GET request arrives for /api/health, run this function.
// req = the incoming request, res = the response we build and send back.
app.get('/api/health', async (_req, res) => {
  try {
    // Ask Postgres a trivial question to prove the API can reach the database.
    const result = await pool.query('SELECT now() AS db_time');
    res.json({ status: 'ok', dbTime: result.rows[0].db_time });
  } catch (err) {
    // Full error goes to the server log only; the client gets a safe, short message.
    console.error('Health check failed:', err);
    res.status(503).json({ status: 'error', message: 'Database unavailable' });
  }
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  console.log(`API listening on port ${port}`);
});
