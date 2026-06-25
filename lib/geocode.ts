import { cacheGeocode, getCachedGeocode } from "./db";

export interface GeocodeResult {
  latitude: number;
  longitude: number;
  displayName: string;
}

export async function geocodeQuery(query: string): Promise<GeocodeResult | null> {
  const cached = getCachedGeocode(query);
  if (cached) return cached;

  const params = new URLSearchParams({
    q: query,
    format: "json",
    limit: "1",
    countrycodes: "us",
  });

  const res = await fetch(
    `https://nominatim.openstreetmap.org/search?${params}`,
    {
      headers: {
        "User-Agent": "BuccEVPlanner/1.0 (trip-planner)",
      },
    },
  );

  if (!res.ok) return null;
  const data = await res.json();
  const hit = data[0];
  if (!hit) return null;

  const result = {
    latitude: parseFloat(hit.lat),
    longitude: parseFloat(hit.lon),
    displayName: hit.display_name as string,
  };

  cacheGeocode(query, result.latitude, result.longitude, result.displayName);
  return result;
}

export async function resolveLocation(
  input: { lat: number; lon: number } | { query: string },
): Promise<GeocodeResult | null> {
  if ("query" in input) {
    return geocodeQuery(input.query);
  }
  return {
    latitude: input.lat,
    longitude: input.lon,
    displayName: `${input.lat.toFixed(4)}, ${input.lon.toFixed(4)}`,
  };
}