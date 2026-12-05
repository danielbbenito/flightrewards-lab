// Entry point of the API: Node runs this file first (see "start" in package.json).
import express from 'express'; // third-party HTTP framework
import { pool } from './db/pool.ts'; // our own code
import { parseSearchQuery, buildSearchSql } from './flights/search.ts'; // our own code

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

// Route: flight search, e.g. /api/flights?origin=MNL&destination=SIN&date=2027-01-05
app.get('/api/flights', async (req, res) => {
  // 1. Validate at the boundary. Bad input is the caller's mistake -> 400 with per-field errors.
  const parsed = parseSearchQuery(req.query as Record<string, unknown>);
  if (!parsed.ok) {
    res.status(400).json({ errors: parsed.errors });
    return;
  }
  // 2. Query with placeholders. A failure here is OUR problem -> 500, details only in the log.
  try {
    const { text, values, countText, countValues } = buildSearchSql(parsed.params);
    const count = await pool.query(countText, countValues); // how many match in total
    const page = await pool.query(text, values);            // just this page's rows
    const { page: pageNumber, pageSize } = parsed.params;
    res.json({ results: page.rows, page: pageNumber, pageSize, total: count.rows[0].total });
  } catch (err) {
    console.error('Flight search failed:', err);
    res.status(500).json({ message: 'Search failed, please try again' });
  }
});

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => {
  console.log(`API listening on port ${port}`);
});
