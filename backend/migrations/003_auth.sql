-- Migration 003: passwords and login sessions (Phase 8).

-- One-way hash of the password ("scrypt$salt$hash", see src/auth/auth.ts), never the password itself.
-- NULL = this user cannot log in. The old demo user keeps NULL: its row and alerts stay, but nobody
-- can act as it any more.
ALTER TABLE users ADD COLUMN password_hash text;

-- A session = "this browser is logged in as this user until expires_at".
-- The cookie holds a random token; we store only its SHA-256 hash (token_hash).
-- Logging out deletes the row, so the old cookie stops working at once.
CREATE TABLE sessions (
  token_hash  text PRIMARY KEY,                                          -- looked up on every request
  user_id     integer NOT NULL REFERENCES users (id) ON DELETE CASCADE,  -- user deleted -> logged out everywhere
  expires_at  timestamptz NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);
