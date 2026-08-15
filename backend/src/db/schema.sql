CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('officer', 'engineer', 'management')),
  avatar_url TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS halls (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS mills (
  id SERIAL PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  hall_id INTEGER REFERENCES halls(id),
  status TEXT NOT NULL DEFAULT 'RUNNING' CHECK (status IN ('RUNNING', 'STOPPED')),
  current_stoppage_id INTEGER,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS stoppage_categories (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS stoppage_reasons (
  id SERIAL PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES stoppage_categories(id),
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (category_id, name)
);

CREATE TABLE IF NOT EXISTS stoppages (
  id SERIAL PRIMARY KEY,
  mill_id INTEGER NOT NULL REFERENCES mills(id),
  category_id INTEGER NOT NULL REFERENCES stoppage_categories(id),
  reason_id INTEGER NOT NULL REFERENCES stoppage_reasons(id),
  comment TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  created_by INTEGER REFERENCES users(id),
  updated_by INTEGER REFERENCES users(id)
);

CREATE TABLE IF NOT EXISTS status_events (
  id SERIAL PRIMARY KEY,
  mill_id INTEGER NOT NULL REFERENCES mills(id),
  action TEXT NOT NULL CHECK (action IN ('START', 'STOP')),
  stoppage_id INTEGER REFERENCES stoppages(id),
  user_id INTEGER REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'mills_current_stoppage_fk'
  ) THEN
    ALTER TABLE mills
      ADD CONSTRAINT mills_current_stoppage_fk
      FOREIGN KEY (current_stoppage_id) REFERENCES stoppages(id);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_stoppages_mill_started ON stoppages (mill_id, started_at DESC);
CREATE INDEX IF NOT EXISTS idx_stoppages_reason ON stoppages (reason_id);
CREATE INDEX IF NOT EXISTS idx_stoppages_category ON stoppages (category_id);
CREATE INDEX IF NOT EXISTS idx_stoppages_open ON stoppages (mill_id) WHERE ended_at IS NULL;
CREATE INDEX IF NOT EXISTS idx_mills_hall ON mills (hall_id);

ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT;
