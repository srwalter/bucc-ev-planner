export const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS charging_stations (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  address TEXT NOT NULL,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  stall_count INTEGER NOT NULL,
  power_kw REAL NOT NULL,
  date_opened TEXT,
  highway TEXT,
  note TEXT,
  last_synced_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS distance_cache (
  from_id TEXT NOT NULL,
  to_id TEXT NOT NULL,
  distance_meters REAL NOT NULL,
  duration_seconds REAL NOT NULL,
  cached_at TEXT NOT NULL,
  PRIMARY KEY (from_id, to_id)
);

CREATE TABLE IF NOT EXISTS geocode_cache (
  query TEXT PRIMARY KEY,
  latitude REAL NOT NULL,
  longitude REAL NOT NULL,
  display_name TEXT NOT NULL,
  cached_at TEXT NOT NULL
);
`;