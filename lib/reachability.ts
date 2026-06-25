import { getAllStations } from "./db";
import { circlePolygon } from "./geo/circle";
import { resolveLocation } from "./geocode";
import {
  findReachableStationStates,
  maxRadiusMiles,
} from "./routing/reachability";
import { getLegMetrics } from "./routing/osrm";
import type {
  ChargingStation,
  LocationPoint,
  ReachabilityResult,
  VehicleProfile,
} from "./types";

export interface ReachabilityRequest {
  origin: { lat: number; lon: number } | { query: string };
  vehicle: VehicleProfile;
  startSoc: number;
  arrivalSoc: number;
  reserveSoc: number;
}

function buildReachabilityNodes(
  origin: { name: string; latitude: number; longitude: number },
  stations: ChargingStation[],
): LocationPoint[] {
  const originId = `origin:${origin.latitude.toFixed(4)},${origin.longitude.toFixed(4)}`;

  return [
    {
      id: originId,
      name: origin.name,
      latitude: origin.latitude,
      longitude: origin.longitude,
      isStation: false,
    },
    ...stations.map((station) => ({
      id: `station-${station.id}`,
      name: station.name,
      latitude: station.latitude,
      longitude: station.longitude,
      isStation: true,
      station,
    })),
  ];
}

export async function computeReachability(
  request: ReachabilityRequest,
): Promise<ReachabilityResult | { error: string }> {
  const origin = await resolveLocation(request.origin);
  if (!origin) {
    return { error: "Could not find starting location. Try a more specific US address." };
  }

  const stations = getAllStations();
  if (stations.length === 0) {
    return { error: "No charging stations loaded. Run `npm run sync-stations` first." };
  }

  const nodes = buildReachabilityNodes(
    {
      name: origin.displayName,
      latitude: origin.latitude,
      longitude: origin.longitude,
    },
    stations,
  );

  const getLeg = async (from: number, to: number) =>
    getLegMetrics(nodes[from], nodes[to]);

  const reachableStates = await findReachableStationStates(
    nodes,
    getLeg,
    request.vehicle,
    request.startSoc,
    request.reserveSoc,
  );

  const sources = [];
  const features: GeoJSON.Feature[] = [];

  for (const [nodeIndex, departureSoc] of reachableStates.entries()) {
    const radius = maxRadiusMiles(
      departureSoc,
      request.arrivalSoc,
      request.vehicle,
    );
    if (radius < 1) continue;

    const node = nodes[nodeIndex];
    const isOrigin = nodeIndex === 0;

    sources.push({
      id: node.id,
      name: node.name,
      latitude: node.latitude,
      longitude: node.longitude,
      departureSoc: Math.round(departureSoc),
      maxRadiusMiles: Math.round(radius),
      isOrigin,
      isStation: node.isStation,
    });

    features.push({
      type: "Feature",
      geometry: circlePolygon(node.longitude, node.latitude, radius),
      properties: {
        name: node.name,
        departureSoc: Math.round(departureSoc),
        maxRadiusMiles: Math.round(radius),
        isOrigin,
      },
    });
  }

  const reachableStationIds = [...reachableStates.entries()]
    .filter(([index, soc]) => index > 0 && nodes[index].station && soc >= request.reserveSoc)
    .map(([index]) => nodes[index].station!.id);

  return {
    origin: {
      latitude: origin.latitude,
      longitude: origin.longitude,
      displayName: origin.displayName,
    },
    sources,
    reachableStationIds,
    geometry: {
      type: "FeatureCollection",
      features,
    },
  };
}