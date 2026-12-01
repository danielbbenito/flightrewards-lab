// The whole UI for now: ask the API for /api/health and show what comes back.
import { useEffect, useState } from 'react';

// The shape of the JSON the API sends (see backend/src/server.ts).
type Health = { status: 'ok'; dbTime: string } | { status: 'error'; message: string };

export function App() {
  // State = data that, when it changes, makes React redraw the component.
  // Three possible screens: still loading, got an answer, or the request itself failed.
  const [health, setHealth] = useState<Health | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // useEffect with [] = run once after the component first appears (like Unity's Start()).
  useEffect(() => {
    fetch('/api/health') // relative URL: goes to Vite, which proxies it to the api
      .then((res) => res.json())
      .then((data: Health) => setHealth(data))
      .catch(() => setFetchError('Could not reach the API.'));
  }, []);

  return (
    <main style={{ fontFamily: 'system-ui, sans-serif', padding: '2rem' }}>
      <h1>FlightRewards Lab</h1>
      {fetchError && <p>❌ {fetchError}</p>}
      {!fetchError && !health && <p>Checking the API…</p>}
      {health?.status === 'ok' && <p>✅ API and database are up. Database time: {health.dbTime}</p>}
      {health?.status === 'error' && <p>⚠️ API is up, but: {health.message}</p>}
    </main>
  );
}
