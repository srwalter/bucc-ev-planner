import fs from "fs";
import path from "path";

import { fetchSuperchargeSites, toChargingStation } from "../lib/data/stations";
import { getDb, upsertStations } from "../lib/db";
import type { ChargingStation } from "../lib/types";

interface StationOverride {
  id: number;
  highway?: string;
  note?: string;
}

function loadOverrides(): Map<number, StationOverride> {
  const overridesPath = path.join(process.cwd(), "data", "station-overrides.yaml");
  const map = new Map<number, StationOverride>();
  if (!fs.existsSync(overridesPath)) return map;

  const content = fs.readFileSync(overridesPath, "utf8");
  const blocks = content.split(/^- id:/m).slice(1);
  for (const block of blocks) {
    const idMatch = block.match(/^\s*(\d+)/);
    if (!idMatch) continue;
    const id = parseInt(idMatch[1], 10);
    const highwayMatch = block.match(/highway:\s*"?([^"\n]+)"?/);
    const noteMatch = block.match(/note:\s*"?([^"\n]+)"?/);
    map.set(id, {
      id,
      highway: highwayMatch?.[1]?.trim(),
      note: noteMatch?.[1]?.trim(),
    });
  }
  return map;
}

async function main() {
  const syncedAt = new Date().toISOString();
  const overrides = loadOverrides();
  const sites = await fetchSuperchargeSites();

  const stations: ChargingStation[] = [];
  for (const site of sites) {
    const override = overrides.get(site.id);
    const station = toChargingStation(site, syncedAt, {
      highway: override?.highway ?? null,
      note: override?.note ?? null,
    });
    if (station) stations.push(station);
  }

  getDb();
  upsertStations(stations);

  const dataDir = path.join(process.cwd(), "data");
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const jsonPath = path.join(dataDir, "stations.json");
  fs.writeFileSync(jsonPath, JSON.stringify(stations, null, 2));

  console.log(`Synced ${stations.length} open Buc-ee's Supercharger stations.`);
  console.log(`Wrote ${jsonPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});