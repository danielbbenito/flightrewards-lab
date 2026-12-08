// Seed: fills the flight tables with fictional, DETERMINISTIC data.
// Deterministic = same output on every run and every PC (fixed random seed, fixed dates),
// so search results, tests and bug reports are reproducible.
//
//   npm run seed             → wipe the flight tables and refill them
//   npm run seed -- --if-empty → only fill them if airports is empty (used on api start-up)
import { pool } from './pool.ts';
import type { PoolClient } from 'pg';

// --- Fixed inputs -----------------------------------------------------------

const AIRPORTS = [
  ['MNL', 'Ninoy Aquino International', 'Manila', 'Philippines'],
  ['CEB', 'Mactan-Cebu International', 'Cebu', 'Philippines'],
  ['SIN', 'Changi', 'Singapore', 'Singapore'],
  ['HKG', 'Hong Kong International', 'Hong Kong', 'Hong Kong'],
  ['NRT', 'Narita International', 'Tokyo', 'Japan'],
  ['ICN', 'Incheon International', 'Seoul', 'South Korea'],
  ['SYD', 'Sydney Kingsford Smith', 'Sydney', 'Australia'],
  ['LAX', 'Los Angeles International', 'Los Angeles', 'United States'],
  ['LHR', 'Heathrow', 'London', 'United Kingdom'],
  ['DXB', 'Dubai International', 'Dubai', 'United Arab Emirates'],
] as const;

// Fictional airlines (not real carriers).
const AIRLINES = [
  ['QZ', 'Aurora Pacific'],
  ['VX', 'Meridian Air'],
  ['KJ', 'Northwind Airways'],
] as const;

// Routes flown in both directions: [from, to, flight duration in minutes].
const ROUTES: [string, string, number][] = [
  ['MNL', 'SIN', 230], ['MNL', 'HKG', 140], ['MNL', 'NRT', 260], ['MNL', 'ICN', 235],
  ['MNL', 'SYD', 520], ['MNL', 'LAX', 780], ['MNL', 'DXB', 560], ['CEB', 'SIN', 245],
  ['SIN', 'LHR', 820], ['HKG', 'LHR', 800], ['NRT', 'LAX', 600], ['SIN', 'SYD', 480],
];

const CABINS = [
  // cabin, points per hour of flying (roughly), max reward seats
  ['economy', 2500, 9],
  ['premium_economy', 4000, 6],
  ['business', 7500, 4],
  ['first', 12000, 2],
] as const;

const FIRST_DAY = Date.UTC(2027, 0, 1); // 2027-01-01, a fixed date: no "today" in the data
const DAYS = 60;
const DEPARTURE_HOURS_UTC = [1, 9]; // two flights per route per day

// --- Deterministic random numbers ------------------------------------------

// mulberry32: a tiny pseudo-random generator. Same seed → same sequence, every time.
function makeRandom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const random = makeRandom(42);
const randomInt = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));

// --- Insert helpers ---------------------------------------------------------

// Builds one INSERT with many rows and numbered placeholders ($1, $2, ...),
// so values are always sent separately from the SQL (no SQL injection, even for generated data).
async function insertRows(client: PoolClient, table: string, columns: string[], rows: unknown[][]) {
  const chunkSize = 500;
  const ids: number[] = [];
  for (let start = 0; start < rows.length; start += chunkSize) {
    const chunk = rows.slice(start, start + chunkSize);
    const placeholders = chunk
      .map((_, r) => `(${columns.map((_, c) => `$${r * columns.length + c + 1}`).join(', ')})`)
      .join(', ');
    const result = await client.query<{ id: number }>(
      `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${placeholders} RETURNING id`,
      chunk.flat(),
    );
    ids.push(...result.rows.map((r) => r.id));
  }
  return ids;
}

// --- Seed -------------------------------------------------------------------

async function seed(ifEmpty: boolean) {
  const client = await pool.connect();
  try {
    if (ifEmpty) {
      const { rows } = await client.query<{ count: string }>('SELECT count(*) FROM airports');
      if (Number(rows[0].count) > 0) {
        console.log('Seed skipped: data already present.');
        return;
      }
    }

    // One transaction: if anything fails, the tables are left exactly as they were.
    await client.query('BEGIN');
    // Wipes ONLY the generated flight tables and restarts their id counters at 1.
    await client.query('TRUNCATE flight_availability, flights, airlines RESTART IDENTITY');
    // Airports: DELETE, not TRUNCATE. flight_alerts references airports (migration 002), and Postgres
    // refuses to TRUNCATE a referenced table even when the referencing table is empty (this crashed
    // the api on a fresh database). DELETE checks row by row: fine with no alerts; if alerts point at
    // these airports it fails, the transaction rolls back, and no one's alerts are lost.
    await client.query('DELETE FROM airports');
    await client.query('ALTER TABLE airports ALTER COLUMN id RESTART'); // ids start at 1 again

    const airportIds = await insertRows(client, 'airports', ['iata_code', 'name', 'city', 'country'], AIRPORTS.map((a) => [...a]));
    const airportId = new Map<string, number>(AIRPORTS.map((a, i) => [a[0], airportIds[i]]));
    const airlineIds = await insertRows(client, 'airlines', ['code', 'name'], AIRLINES.map((a) => [...a]));

    // Flights: every route, both directions, every day, at each departure hour.
    const flightRows: unknown[][] = [];
    const durations: number[] = [];
    ROUTES.forEach(([from, to, minutes], routeIndex) => {
      for (const [origin, destination, dir] of [[from, to, 0], [to, from, 1]] as const) {
        const airlineIndex = routeIndex % AIRLINES.length;
        DEPARTURE_HOURS_UTC.forEach((hour, slot) => {
          const flightNumber = `${AIRLINES[airlineIndex][0]} ${100 + routeIndex * 4 + dir * 2 + slot}`;
          for (let day = 0; day < DAYS; day++) {
            const departs = FIRST_DAY + day * 86_400_000 + hour * 3_600_000;
            const arrives = departs + minutes * 60_000;
            flightRows.push([airlineIds[airlineIndex], flightNumber, airportId.get(origin), airportId.get(destination),
              new Date(departs).toISOString(), new Date(arrives).toISOString()]);
            durations.push(minutes);
          }
        });
      }
    });
    const flightIds = await insertRows(client, 'flights',
      ['airline_id', 'flight_number', 'origin_airport_id', 'destination_airport_id', 'departs_at', 'arrives_at'], flightRows);

    // Availability: each cabin on each flight, with random seats (sometimes 0 = sold out) and points.
    const availabilityRows: unknown[][] = [];
    flightIds.forEach((flightId, i) => {
      const hours = durations[i] / 60;
      for (const [cabin, pointsPerHour, maxSeats] of CABINS) {
        if (cabin === 'first' && durations[i] < 400) continue; // no first class on short flights
        const seats = random() < 0.25 ? 0 : randomInt(1, maxSeats);
        const points = Math.round((pointsPerHour * hours * (0.8 + random() * 0.6)) / 500) * 500; // rounded to 500
        availabilityRows.push([flightId, cabin, seats, points]);
      }
    });
    await insertRows(client, 'flight_availability', ['flight_id', 'cabin', 'seats_available', 'points_required'], availabilityRows);

    await client.query('COMMIT');
    console.log(`Seeded ${airportIds.length} airports, ${airlineIds.length} airlines, ` +
      `${flightIds.length} flights, ${availabilityRows.length} availability rows.`);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

seed(process.argv.includes('--if-empty'))
  .then(() => pool.end())
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  });
