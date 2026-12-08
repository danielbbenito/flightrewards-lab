// A FAKE partner airline API (fictional, practice only). It runs as its own container ("partner" in
// docker-compose.yml) so our api has to reach it over the network, like a real outside service.
// It deliberately speaks a DIFFERENT format from ours (cabin codes, points as text), so our side has
// to translate, and it can be told to misbehave so we can practise handling failure:
//   GET /availability?flight=AU%20101&date=2027-01-05            -> 200 with fares
//   ...&fault=slow   -> answers after 5 s (longer than our api is willing to wait)
//   ...&fault=error  -> 503 Service Unavailable, every time
//   ...&fault=bad    -> 200, but some fares are nonsense
import express from 'express'; // third-party HTTP framework (same as our api)

const app = express();

// Same flight + date -> same numbers every time (repeatable, like the seed). A simple string hash.
function numberFrom(text: string): number {
  let h = 0;
  for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) >>> 0; // >>> 0 keeps it a positive whole number
  return h;
}

app.get('/availability', (req, res) => {
  const { flight, date, fault } = req.query;
  if (typeof flight !== 'string' || typeof date !== 'string') {
    res.status(400).json({ error: 'flight and date are required' });
    return;
  }
  if (fault === 'error') { res.status(503).json({ error: 'partner system down' }); return; }

  const h = numberFrom(flight + date);
  const fares: unknown[] = [
    { cabinCode: 'Y', seatsLeft: h % 7, pointsCost: String(20000 + (h % 5) * 2500) },
    { cabinCode: 'J', seatsLeft: h % 3, pointsCost: String(60000 + (h % 4) * 5000) },
  ];
  if (fault === 'bad') {
    fares.push({ cabinCode: 'X', seatsLeft: 2, pointsCost: '10000' }); // unknown cabin
    fares.push({ cabinCode: 'F', seatsLeft: -1, pointsCost: 'free' });  // impossible values
  }
  const body = { flightNo: flight, date, fares };
  if (fault === 'slow') { setTimeout(() => res.json(body), 5000); return; }
  res.json(body);
});

const port = Number(process.env.PORT ?? 4000);
app.listen(port, () => console.log(`Partner (fake) listening on port ${port}`));
