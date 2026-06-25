import Database from "better-sqlite3";
import fs from "fs";
import path from "path";

import type { ChargingStation } from "../types";
import { SCHEMA_SQL } from "./schema";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_PATH = path.join(DATA_DIR, "bucc.db");

let db: Database.Database | null = null;

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function getDb(): Database.Database {
  if (!db) {
    ensureDataDir();
    db = new Database(DB_PATH);
    db.pragma("journal_mode = WAL");
    db.exec(SCHEMA_SQL);
  }
  return db;
}

export function upsertStations(stations: ChargingStation[]) {
  const database = getDb();
  const stmt = database.prepare(`
    INSERT INTO charging_stations (
      id, name, city, state, address, latitude, longitude,
      stall_count, power_kw, date_opened, highway, note, last_synced_at
    ) VALUES (
      @id, @name, @city, @state, @address, @latitude, @longitude,
      @stallCount, @powerKw, @dateOpened, @highway, @note, @lastSyncedAt
    )
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      city = excluded.city,
      state = excluded.state,
      address = excluded.address,
      latitude = excluded.latitude,
      longitude = excluded.longitude,
      stall_count = excluded.stall_count,
      power_kw = excluded.power_kw,
      date_opened = excluded.date_opened,
      highway = excluded.highway,
      note = excluded.note,
      last_synced_at = excluded.last_synced_at
  `);

  const tx = database.transaction((rows: ChargingStation[]) => {
    for (const station of rows) {
      stmt.run(station);
    }
  });
  tx(stations);
}

export function getAllStations(): ChargingStation[] {
  const database = getDb();
  const rows = database
    .prepare(
      `SELECT
        id, name, city, state, address, latitude, longitude,
        stall_count as stallCount, power_kw as powerKw,
        date_opened as dateOpened, highway, note,
        last_synced_at as lastSyncedAt
      FROM charging_stations
      ORDER BY state, city`,
    )
    .all() as ChargingStation[];
  return rows;
}

export function getCachedDistance(
  fromId: string,
  toId: string,
  maxAgeDays = 30,
): { distanceMeters: number; durationSeconds: number } | null {
  const database = getDb();
  const row = database
    .prepare(
      `SELECT distance_meters, duration_seconds, cached_at
       FROM distance_cache WHERE from_id = ? AND to_id = ?`,
    )
    .get(fromId, toId) as
    | { distance_meters: number; duration_seconds: number; cached_at: string }
    | undefined;

  if (!row) return null;
  const ageMs = Date.now() - new Date(row.cached_at).getTime();
  if (ageMs > maxAgeDays * 24 * 60 * 60 * 1000) return null;
  return {
    distanceMeters: row.distance_meters,
    durationSeconds: row.duration_seconds,
  };
}

export function cacheDistance(
  fromId: string,
  toId: string,
  distanceMeters: number,
  durationSeconds: number,
) {
  const database = getDb();
  database
    .prepare(
      `INSERT INTO distance_cache (from_id, to_id, distance_meters, duration_seconds, cached_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(from_id, to_id) DO UPDATE SET
         distance_meters = excluded.distance_meters,
         duration_seconds = excluded.duration_seconds,
         cached_at = excluded.cached_at`,
    )
    .run(fromId, toId, distanceMeters, durationSeconds, new Date().toISOString());
}

export function getCachedGeocode(
  query: string,
  maxAgeDays = 30,
): { latitude: number; longitude: number; displayName: string } | null {
  const database = getDb();
  const normalized = query.trim().toLowerCase();
  const row = database
    .prepare(
      `SELECT latitude, longitude, display_name, cached_at
       FROM geocode_cache WHERE query = ?`,
    )
    .get(normalized) as
    | {
        latitude: number;
        longitude: number;
        display_name: string;
        cached_at: string;
      }
    | undefined;

  if (!row) return null;
  const ageMs = Date.now() - new Date(row.cached_at).getTime();
  if (ageMs > maxAgeDays * 24 * 60 * 60 * 1000) return null;
  return {
    latitude: row.latitude,
    longitude: row.longitude,
    displayName: row.display_name,
  };
}

export function cacheGeocode(
  query: string,
  latitude: number,
  longitude: number,
  displayName: string,
) {
  const database = getDb();
  database
    .prepare(
      `INSERT INTO geocode_cache (query, latitude, longitude, display_name, cached_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT(query) DO UPDATE SET
         latitude = excluded.latitude,
         longitude = excluded.longitude,
         display_name = excluded.display_name,
         cached_at = excluded.cached_at`,
    )
    .run(
      query.trim().toLowerCase(),
      latitude,
      longitude,
      displayName,
      new Date().toISOString(),
    );
}