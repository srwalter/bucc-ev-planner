import { cacheDistance, getCachedDistance } from "../db";
import type { LocationPoint } from "../types";

const OSRM_BASE =
  process.env.OSRM_URL?.replace(/\/$/, "") ??
  "https://router.project-osrm.org";

export interface LegMetrics {
  distanceMeters: number;
  durationSeconds: number;
}

function geodesicMiles(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const avgLat = ((lat1 + lat2) / 2) * (Math.PI / 180);
  const dLat = (lat2 - lat1) * 69;
  const dLon = (lon2 - lon1) * 69 * Math.cos(avgLat);
  return Math.sqrt(dLat * dLat + dLon * dLon);
}

function isPlausible(
  from: LocationPoint,
  to: LocationPoint,
  distanceMeters: number,
): boolean {
  const geodesic = geodesicMiles(
    from.latitude,
    from.longitude,
    to.latitude,
    to.longitude,
  );
  const roadMiles = distanceMeters / 1609.344;
  return roadMiles <= geodesic * 2.5 + 30;
}

export async function getLegMetrics(
  from: LocationPoint,
  to: LocationPoint,
): Promise<LegMetrics | null> {
  const cached = getCachedDistance(from.id, to.id);
  if (cached && isPlausible(from, to, cached.distanceMeters)) {
    return cached;
  }

  const coords = `${from.longitude},${from.latitude};${to.longitude},${to.latitude}`;
  const url = `${OSRM_BASE}/route/v1/driving/${coords}?overview=false`;
  const res = await fetch(url);
  if (!res.ok) return null;

  const data = await res.json();
  const route = data.routes?.[0];
  if (!route) return null;

  const metrics = {
    distanceMeters: route.distance as number,
    durationSeconds: route.duration as number,
  };

  if (!isPlausible(from, to, metrics.distanceMeters)) {
    return null;
  }

  cacheDistance(
    from.id,
    to.id,
    metrics.distanceMeters,
    metrics.durationSeconds,
  );
  return metrics;
}

export async function getRouteGeometry(
  points: LocationPoint[],
): Promise<GeoJSON.LineString | null> {
  if (points.length < 2) return null;

  const coords = points
    .map((p) => `${p.longitude},${p.latitude}`)
    .join(";");
  const url = `${OSRM_BASE}/route/v1/driving/${coords}?overview=full&geometries=geojson`;
  const res = await fetch(url);
  if (!res.ok) return null;

  const data = await res.json();
  const geometry = data.routes?.[0]?.geometry;
  if (!geometry) return null;
  return geometry as GeoJSON.LineString;
}

export async function getDistanceMatrix(
  nodes: LocationPoint[],
): Promise<(LegMetrics | null)[][]> {
  const size = nodes.length;
  const matrix: (LegMetrics | null)[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => null),
  );

  for (let i = 0; i < size; i++) {
    matrix[i][i] = { distanceMeters: 0, durationSeconds: 0 };
    for (let j = 0; j < size; j++) {
      if (i === j) continue;
      matrix[i][j] = await getLegMetrics(nodes[i], nodes[j]);
    }
  }

  return matrix;
}