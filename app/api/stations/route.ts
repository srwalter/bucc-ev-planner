import { NextResponse } from "next/server";

import { getAllStations } from "@/lib/db";
import stationsJson from "@/data/stations.json";
import type { ChargingStation } from "@/lib/types";

export const runtime = "nodejs";

export async function GET() {
  try {
    const stations = getAllStations();
    if (stations.length > 0) {
      return NextResponse.json({ stations, source: "database" });
    }
  } catch {
    // Fall through to JSON seed when DB is unavailable.
  }

  return NextResponse.json({
    stations: stationsJson as ChargingStation[],
    source: "seed",
  });
}