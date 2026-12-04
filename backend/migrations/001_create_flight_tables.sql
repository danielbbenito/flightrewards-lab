-- Migration 001: the tables flight search needs.
-- A migration is a numbered SQL file that changes the schema one step. Each runs exactly once,
-- in order, and is recorded in schema_migrations (see src/db/migrate.ts). Never edit a migration
-- that has already run: add a new numbered file instead.
--
-- Users and alerts come in a later migration (Phase 6), when we build them.

-- Airports: reference data. Real IATA codes; the flights between them are fictional.
CREATE TABLE airports (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY, -- auto-numbered 1, 2, 3...
  iata_code  char(3) NOT NULL UNIQUE CHECK (iata_code = upper(iata_code)), -- e.g. MNL
  name       text NOT NULL,
  city       text NOT NULL,
  country    text NOT NULL
);

-- Airlines: fictional names and codes.
CREATE TABLE airlines (
  id    integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  code  char(2) NOT NULL UNIQUE CHECK (code = upper(code)),
  name  text NOT NULL
);

-- Flights: the schedule. Changes rarely.
CREATE TABLE flights (
  id                      integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  airline_id              integer NOT NULL REFERENCES airlines (id),  -- foreign key: must exist in airlines
  flight_number           text NOT NULL,                              -- e.g. AU 101
  origin_airport_id       integer NOT NULL REFERENCES airports (id),
  destination_airport_id  integer NOT NULL REFERENCES airports (id),
  departs_at              timestamptz NOT NULL,                       -- stored in UTC
  arrives_at              timestamptz NOT NULL,
  CHECK (origin_airport_id <> destination_airport_id),
  CHECK (arrives_at > departs_at),
  UNIQUE (airline_id, flight_number, departs_at)                      -- same flight can't be listed twice
);

-- Availability: reward seats per flight per cabin. Changes often (Phase 11 simulates updates).
-- Kept separate from flights because one flight has several cabins, and seats/points change
-- without the schedule changing.
CREATE TABLE flight_availability (
  id               integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  flight_id        integer NOT NULL REFERENCES flights (id) ON DELETE CASCADE,
  cabin            text NOT NULL CHECK (cabin IN ('economy', 'premium_economy', 'business', 'first')),
  seats_available  integer NOT NULL CHECK (seats_available >= 0),
  points_required  integer NOT NULL CHECK (points_required > 0),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  UNIQUE (flight_id, cabin)                                           -- one row per cabin per flight
);

-- Index for the main search: "flights from X to Y on date Z".
-- Without it Postgres reads every flight row; with it, it jumps to the matching ones.
CREATE INDEX flights_route_departure_idx
  ON flights (origin_airport_id, destination_airport_id, departs_at);
