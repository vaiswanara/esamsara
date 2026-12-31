-- e-Samsara D1 schema. Apply with:
--   npx wrangler d1 execute e-samsara --remote --file=./schema.sql
-- Amounts are integer paise (Rs 1 = 100 paise). Dates are YYYY-MM-DD.
-- Deletes are soft (deleted_at) so rows can be restored from the audit log.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS books (
  id         TEXT PRIMARY KEY,           -- 'father' | 'srikanth'
  name       TEXT NOT NULL,
  created_at TEXT NOT NULL
);

INSERT OR IGNORE INTO books (id, name, created_at) VALUES
  ('father',   'Father',   '2027-01-01T00:00:00.000Z'),
  ('srikanth', 'Srikanth', '2027-01-01T00:00:00.000Z');

CREATE TABLE IF NOT EXISTS accounts (
  id                    TEXT PRIMARY KEY,
  book_id               TEXT NOT NULL REFERENCES books(id),
  code                  TEXT NOT NULL,    -- e.g. FD001, SB001, LIC001, PO001
  type                  TEXT NOT NULL CHECK (type IN ('savings','fd','lic','postoffice','rd')),
  name                  TEXT NOT NULL,
  institution           TEXT,
  branch                TEXT,
  last4                 TEXT,             -- last 4 digits only, never full number
  nominee               TEXT,
  opening_balance_paise INTEGER NOT NULL DEFAULT 0,
  start_date            TEXT,
  maturity_date         TEXT,
  interest_rate         REAL,
  interest_payout       TEXT CHECK (interest_payout IN ('monthly','quarterly','yearly','maturity')),
  maturity_amount_paise INTEGER,
  auto_renew            INTEGER NOT NULL DEFAULT 0,
  premium_amount_paise  INTEGER,
  premium_due_date      TEXT,
  premium_frequency     TEXT CHECK (premium_frequency IN ('monthly','quarterly','half_yearly','yearly')),
  sum_assured_paise     INTEGER,
  rd_monthly_paise      INTEGER,
  rd_due_day            INTEGER CHECK (rd_due_day BETWEEN 1 AND 31),
  notes                 TEXT,
  batch_id              TEXT,
  deleted_at            TEXT,
  created_at            TEXT NOT NULL,
  updated_at            TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_accounts_book ON accounts(book_id, deleted_at);

CREATE TABLE IF NOT EXISTS categories (
  id         TEXT PRIMARY KEY,
  book_id    TEXT NOT NULL REFERENCES books(id),
  kind       TEXT NOT NULL CHECK (kind IN ('income','expense')),
  name       TEXT NOT NULL,
  hidden     INTEGER NOT NULL DEFAULT 0,
  batch_id   TEXT,
  deleted_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_categories_book ON categories(book_id, deleted_at);

CREATE TABLE IF NOT EXISTS entries (
  id             TEXT PRIMARY KEY,
  book_id        TEXT NOT NULL REFERENCES books(id),
  date           TEXT NOT NULL,
  type           TEXT NOT NULL CHECK (type IN ('income','expense','transfer')),
  amount_paise   INTEGER NOT NULL CHECK (amount_paise > 0),
  account_id     TEXT NOT NULL REFERENCES accounts(id),
  to_account_id  TEXT REFERENCES accounts(id),
  category_id    TEXT REFERENCES categories(id),
  narration      TEXT,
  batch_id       TEXT,
  deleted_at     TEXT,
  created_at     TEXT NOT NULL,
  updated_at     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_entries_book_date ON entries(book_id, date, deleted_at);

CREATE TABLE IF NOT EXISTS persons (
  id           TEXT PRIMARY KEY,
  book_id      TEXT NOT NULL REFERENCES books(id),
  name         TEXT NOT NULL,
  phone        TEXT,
  direction    TEXT NOT NULL CHECK (direction IN ('receivable','payable')),
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  date         TEXT NOT NULL,
  due_date     TEXT,
  reason       TEXT,
  batch_id     TEXT,
  deleted_at   TEXT,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_persons_book ON persons(book_id, deleted_at);

CREATE TABLE IF NOT EXISTS settlements (
  id           TEXT PRIMARY KEY,
  person_id    TEXT NOT NULL REFERENCES persons(id),
  book_id      TEXT NOT NULL REFERENCES books(id),
  date         TEXT NOT NULL,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  account_id   TEXT NOT NULL REFERENCES accounts(id),
  narration    TEXT,
  batch_id     TEXT,
  deleted_at   TEXT,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_settlements_person ON settlements(person_id, deleted_at);
CREATE INDEX IF NOT EXISTS idx_settlements_book ON settlements(book_id, deleted_at);

CREATE TABLE IF NOT EXISTS audit_log (
  id          TEXT PRIMARY KEY,
  book_id     TEXT,                      -- NULL for app-wide events (e.g. PIN reset)
  actor       TEXT NOT NULL,             -- 'admin' | 'father'
  action      TEXT NOT NULL,             -- create|update|delete|restore|import|import_undo|father_pin_reset
  entity      TEXT NOT NULL,
  entity_id   TEXT,
  before_json TEXT,
  after_json  TEXT,
  created_at  TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_book_time ON audit_log(book_id, created_at);

CREATE TABLE IF NOT EXISTS import_batches (
  id         TEXT PRIMARY KEY,
  book_id    TEXT NOT NULL REFERENCES books(id),
  kind       TEXT NOT NULL CHECK (kind IN ('accounts','categories','entries','persons')),
  created_at TEXT NOT NULL,
  undone_at  TEXT,
  row_count  INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_batches_book ON import_batches(book_id, created_at);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS login_attempts (
  id         TEXT PRIMARY KEY,
  role       TEXT NOT NULL,
  ip_hash    TEXT NOT NULL,              -- SHA-256 of IP, raw IP never stored
  success    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_login_attempts ON login_attempts(role, ip_hash, created_at);
