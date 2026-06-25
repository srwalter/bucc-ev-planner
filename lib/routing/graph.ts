import type { ChargingStation, LocationPoint } from "../types";

const MILES_PER_DEG_LAT = 69;
const CORRIDOR_BUFFER_MILES = 100;

function milesBetween(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
): number {
  const avgLat = ((lat1 + lat2) / 2) * (Math.PI / 180);
  const dLat = (lat2 - lat1) * MILES_PER_DEG_LAT;
  const dLon = (lon2 - lon1) * MILES_PER_DEG_LAT * Math.cos(avgLat);
  return Math.sqrt(dLat * dLat + dLon * dLon);
}

function pointToSegmentDistanceMiles(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
): number {
  const abx = bx - ax;
  const aby = by - ay;
  const apx = px - ax;
  const apy = py - ay;
  const abLenSq = abx * abx + aby * aby;
  if (abLenSq === 0) return milesBetween(px, py, ax, ay);

  let t = (apx * abx + apy * aby) / abLenSq;
  t = Math.max(0, Math.min(1, t));
  const cx = ax + t * abx;
  const cy = ay + t * aby;
  return milesBetween(px, py, cx, cy);
}

export function stationInCorridor(
  station: ChargingStation,
  originLat: number,
  originLon: number,
  destLat: number,
  destLon: number,
  bufferMiles = CORRIDOR_BUFFER_MILES,
): boolean {
  const minLat = Math.min(originLat, destLat);
  const maxLat = Math.max(originLat, destLat);
  const minLon = Math.min(originLon, destLon);
  const maxLon = Math.max(originLon, destLon);

  const latBuffer = bufferMiles / MILES_PER_DEG_LAT;
  const avgLat = ((originLat + destLat) / 2) * (Math.PI / 180);
  const lonBuffer = bufferMiles / (MILES_PER_DEG_LAT * Math.cos(avgLat));

  if (
    station.latitude < minLat - latBuffer ||
    station.latitude > maxLat + latBuffer ||
    station.longitude < minLon - lonBuffer ||
    station.longitude > maxLon + lonBuffer
  ) {
    return false;
  }

  const dist = pointToSegmentDistanceMiles(
    station.latitude,
    station.longitude,
    originLat,
    originLon,
    destLat,
    destLon,
  );
  return dist <= bufferMiles;
}

export function buildNodes(
  origin: { name: string; latitude: number; longitude: number },
  destination: { name: string; latitude: number; longitude: number },
  stations: ChargingStation[],
): LocationPoint[] {
  const corridorStations = stations.filter((s) =>
    stationInCorridor(
      s,
      origin.latitude,
      origin.longitude,
      destination.latitude,
      destination.longitude,
    ),
  );

  const originId = `origin:${origin.latitude.toFixed(4)},${origin.longitude.toFixed(4)}`;
  const destinationId = `destination:${destination.latitude.toFixed(4)},${destination.longitude.toFixed(4)}`;

  const nodes: LocationPoint[] = [
    {
      id: originId,
      name: origin.name,
      latitude: origin.latitude,
      longitude: origin.longitude,
      isStation: false,
    },
    ...corridorStations.map((station) => ({
      id: `station-${station.id}`,
      name: station.name,
      latitude: station.latitude,
      longitude: station.longitude,
      isStation: true,
      station,
    })),
    {
      id: destinationId,
      name: destination.name,
      latitude: destination.latitude,
      longitude: destination.longitude,
      isStation: false,
    },
  ];

  return nodes;
}

export function nearestStations(
  stations: ChargingStation[],
  latitude: number,
  longitude: number,
  limit = 5,
): ChargingStation[] {
  return [...stations]
    .map((station) => ({
      station,
      distance: milesBetween(
        latitude,
        longitude,
        station.latitude,
        station.longitude,
      ),
    }))
    .sort((a, b) => a.distance - b.distance)
    .slice(0, limit)
    .map((entry) => entry.station);
}