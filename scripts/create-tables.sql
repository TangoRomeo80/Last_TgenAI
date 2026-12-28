-- TGenAI 2027 Conference & Committee Tables

CREATE TABLE IF NOT EXISTS conferences (
  id SERIAL PRIMARY KEY,
  year INT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  theme TEXT,
  dates TEXT,
  location TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS committee_groups (
  id SERIAL PRIMARY KEY,
  title TEXT UNIQUE NOT NULL,
  layout TEXT DEFAULT 'single',
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS committee_members (
  id SERIAL PRIMARY KEY,
  group_id INT NOT NULL REFERENCES committee_groups(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  affiliation TEXT NOT NULL,
  sort_order INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_members_group ON committee_members(group_id);
CREATE INDEX IF NOT EXISTS idx_members_name ON committee_members(name);
