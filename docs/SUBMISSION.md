# Submission email (draft)

Paste into the email and fill in the two [brackets]. Send links, not attachments: a GitHub link and a
video link (unlisted YouTube, or Google Drive set to "anyone with the link can view").

---

**Subject:** FlightRewards Lab: full-stack practice project (React, Node, Postgres, Docker)

Hi [name],

I built a small full-stack app to practise for the role: a reward-flight search and alert manager on
fictional data.

- Code: https://github.com/danielbbenito/flightrewards-lab
- Walkthrough video ([X] min): [video link]

Stack: React + Vite, Node.js + Express (TypeScript), PostgreSQL with plain SQL migrations, Docker Compose.
It runs with one command (`docker compose up -d --build`, then http://localhost:5173), and GitHub
Actions runs the type checks, unit tests and integration tests on every push.

Worth a look first: the README (features, key decisions, known limitations), the search SQL builder
(`backend/src/flights/search.ts`), the partner API client with timeout and retries
(`backend/src/partner/client.ts`), and the UI notes in `docs/DESIGN.md`.

I used AI assistance throughout and can walk through any part of the code.

Thanks,
Daniel
