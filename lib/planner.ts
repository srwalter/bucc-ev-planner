import { getAllStations } from "./db";
import { resolveLocation } from "./geocode";
import { buildNodes, nearestStations } from "./routing/graph";
import { getDistanceMatrix, getRouteGeometry } from "./routing/osrm";
import { findRoute } from "./routing/search";
import type {
  PlanLeg,
  PlanResult,
  TripSummary,
  VehicleProfile,
} from "./types";

export interface PlanRequest {
  origin: { lat: number; lon: number } | { query: string };
  destination: { lat: number; lon: number } | { query: string };
  vehicle: VehicleProfile;
  startSoc: number;
  arrivalSoc: number;
  reserveSoc: number;
}

export async function planTrip(request: PlanRequest): Promise<PlanResult> {
  const origin = await resolveLocation(request.origin);
  const destination = await resolveLocation(request.destination);

  if (!origin || !destination) {
    return {
      feasible: false,
      reason: "GEOCODE_FAILED",
      suggestion:
        "Could not find one or both locations. Try a more specific US address or city, state.",
    };
  }

  const stations = getAllStations();
  if (stations.length === 0) {
    return {
      feasible: false,
      reason: "ROUTING_FAILED",
      suggestion:
        "No charging stations loaded. Run `npm run sync-stations` to seed station data.",
    };
  }

  const nodes = buildNodes(
    {
      name: origin.displayName,
      latitude: origin.latitude,
      longitude: origin.longitude,
    },
    {
      name: destination.displayName,
      latitude: destination.latitude,
      longitude: destination.longitude,
    },
    stations,
  );

  const matrix = await getDistanceMatrix(nodes);
  const steps = findRoute(
    nodes,
    matrix,
    request.vehicle,
    request.startSoc,
    request.arrivalSoc,
    request.reserveSoc,
  );

  if (!steps || steps.length === 0) {
    const midLat = (origin.latitude + destination.latitude) / 2;
    const midLon = (origin.longitude + destination.longitude) / 2;
    return {
      feasible: false,
      reason: "NO_BUCEES_ROUTE",
      suggestion:
        "No feasible route using only open Buc-ee's Superchargers was found for this trip and vehicle settings.",
      nearestStations: nearestStations(stations, midLat, midLon, 5),
    };
  }

  const legs: PlanLeg[] = steps.map((step) => {
    const from = nodes[step.fromIndex];
    const to = nodes[step.toIndex];
    return {
      from,
      to,
      distanceMiles: Math.round(step.distanceMiles * 10) / 10,
      drivingMinutes: Math.round(step.drivingMinutes),
      arrivalSoc: Math.round(step.arrivalSoc),
      departureSoc: to.isStation ? Math.round(step.departureSoc) : undefined,
      chargingMinutes: step.chargingMinutes
        ? Math.round(step.chargingMinutes)
        : undefined,
      station: to.station,
    };
  });

  const summary: TripSummary = {
    totalMiles: Math.round(legs.reduce((sum, leg) => sum + leg.distanceMiles, 0)),
    drivingMinutes: legs.reduce((sum, leg) => sum + leg.drivingMinutes, 0),
    chargingMinutes: legs.reduce(
      (sum, leg) => sum + (leg.chargingMinutes ?? 0),
      0,
    ),
    totalMinutes: 0,
    stopCount: legs.filter((leg) => leg.station).length,
  };
  summary.totalMinutes = summary.drivingMinutes + summary.chargingMinutes;

  const routePoints = [nodes[0], ...steps.map((s) => nodes[s.toIndex])];
  const geometry =
    (await getRouteGeometry(routePoints)) ??
    ({
      type: "LineString",
      coordinates: routePoints.map((p) => [p.longitude, p.latitude]),
    } as GeoJSON.LineString);

  return {
    feasible: true,
    summary,
    legs,
    geometry,
  };
}