import type { LocationPoint, VehicleProfile } from "../types";
import { estimateChargeMinutes } from "./energy";
import type { LegMetrics } from "./osrm";
import { metersToMiles } from "./reachability-utils";

const DEPARTURE_TARGETS = [60, 70, 80, 90, 100];

function consumptionSoc(
  miles: number,
  vehicle: VehicleProfile,
): number {
  const energy = (miles * vehicle.whPerMile * 1.1) / 1000;
  return (energy / vehicle.batteryKwh) * 100;
}

export function maxRadiusMiles(
  departureSoc: number,
  arrivalSocTarget: number,
  vehicle: VehicleProfile,
): number {
  const usableSoc = departureSoc - arrivalSocTarget;
  if (usableSoc <= 0) return 0;
  const energyKwh = (usableSoc / 100) * vehicle.batteryKwh;
  const maxMiles = energyKwh / ((vehicle.whPerMile * 1.1) / 1000);
  return Math.max(0, maxMiles);
}

export async function findReachableStationStates(
  nodes: LocationPoint[],
  getLeg: (from: number, to: number) => Promise<LegMetrics | null>,
  vehicle: VehicleProfile,
  startSoc: number,
  reserveSoc: number,
): Promise<Map<number, number>> {
  const bestSoc = new Map<number, number>();
  bestSoc.set(0, startSoc);

  interface QueueItem {
    nodeIndex: number;
    soc: number;
    costMinutes: number;
  }

  const bestCost = new Map<string, number>();
  const queue: QueueItem[] = [{ nodeIndex: 0, soc: startSoc, costMinutes: 0 }];

  while (queue.length > 0) {
    queue.sort((a, b) => a.costMinutes - b.costMinutes);
    const current = queue.shift()!;
    const key = `${current.nodeIndex}:${Math.round(current.soc)}`;
    if (bestCost.get(key) !== undefined && bestCost.get(key)! < current.costMinutes) {
      continue;
    }
    bestCost.set(key, current.costMinutes);

    const currentBest = bestSoc.get(current.nodeIndex) ?? 0;
    if (current.soc > currentBest) {
      bestSoc.set(current.nodeIndex, current.soc);
    }

    for (let nextIndex = 1; nextIndex < nodes.length; nextIndex++) {
      if (!nodes[nextIndex].isStation) continue;

      const leg = await getLeg(current.nodeIndex, nextIndex);
      if (!leg) continue;

      const miles = metersToMiles(leg.distanceMeters);
      const drivingMinutes = leg.durationSeconds / 60;
      const arriveSoc = current.soc - consumptionSoc(miles, vehicle);
      if (arriveSoc < reserveSoc) continue;

      const departureOptions = [
        arriveSoc,
        ...DEPARTURE_TARGETS.filter((t) => t > arriveSoc),
      ];
      const seen = new Set<number>();

      for (const target of departureOptions) {
        const rounded = Math.round(target);
        if (seen.has(rounded)) continue;
        seen.add(rounded);

        const chargingMinutes =
          target > arriveSoc + 0.5
            ? estimateChargeMinutes(arriveSoc, target, vehicle)
            : 0;

        const nextKey = `${nextIndex}:${rounded}`;
        const nextCost = current.costMinutes + drivingMinutes + chargingMinutes;
        if (bestCost.get(nextKey) !== undefined && bestCost.get(nextKey)! <= nextCost) {
          continue;
        }

        queue.push({
          nodeIndex: nextIndex,
          soc: target,
          costMinutes: nextCost,
        });
      }
    }
  }

  return bestSoc;
}