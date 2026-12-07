-- Migration 002: users and flight alerts (Phase 6).
-- 001 already ran on every database, so this is a NEW file instead of an edit to 001.

-- Users: who owns an alert. No password yet: login arrives in Phase 8.
CREATE TABLE users (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email       text NOT NULL UNIQUE,
  created_at  timestamptz NOT NULL DEFAULT now()
);

-- DEMO USER: until Phase 8 the API acts as this one user for every request.
-- A teaching shortcut, NOT security: anyone who can reach the app can see and change these alerts.
INSERT INTO users (email) VALUES ('demo@example.test');

-- Flight alerts: "tell me when MNL -> SIN between these dates has seats for N under X points".
-- Constraints are NAMED so the API can turn a refusal into a field error (see dbErrorToFieldErrors).
CREATE TABLE flight_alerts (
  id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id      integer NOT NULL REFERENCES users (id) ON DELETE CASCADE, -- user deleted -> their alerts go too
  origin       char(3) NOT NULL CONSTRAINT alert_origin_airport REFERENCES airports (iata_code),
  destination  char(3) NOT NULL CONSTRAINT alert_destination_airport REFERENCES airports (iata_code),
  depart_from  date NOT NULL,                                -- first acceptable departure day
  depart_to    date NOT NULL,                                -- last one (same as depart_from = one day)
  passengers   integer NOT NULL DEFAULT 1 CHECK (passengers BETWEEN 1 AND 9),
  max_points   integer CHECK (max_points > 0),               -- NULL = no limit
  cabin        text CHECK (cabin IN ('economy', 'premium_economy', 'business', 'first')), -- NULL = any
  active       boolean NOT NULL DEFAULT true,                -- false = paused, kept but not matched
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT alert_route_differs  CHECK (origin <> destination),
  CONSTRAINT alert_dates_in_order CHECK (depart_to >= depart_from)
);

-- "List my alerts" filters by user_id; without this Postgres would read every alert to find them.
CREATE INDEX flight_alerts_user_idx ON flight_alerts (user_id);
