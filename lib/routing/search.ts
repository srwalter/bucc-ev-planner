import type { LocationPoint, VehicleProfile } from "../types";
import type { LegMetrics } from "./osrm";
import { estimateChargeMinutes, milesToEnergyKwh } from "./energy";

const DEPARTURE_TARGETS = [60, 70, 80, 90, 100];

export interface SearchPathStep {
  fromIndex: number;
  toIndex: number;
  distanceMiles: number;
  drivingMinutes: number;
  arrivalSoc: number;
  departureSoc: number;
  chargingMinutes: number;
}

function metersToMiles(meters: number): number {
  return meters / 1609.344;
}

function consumptionSoc(miles: number, vehicle: VehicleProfile): number {
  const energy = milesToEnergyKwh(miles, vehicle);
  return (energy / vehicle.batteryKwh) * 100;
}

export function findRoute(
  nodes: LocationPoint[],
  matrix: (LegMetrics | null)[][],
  vehicle: VehicleProfile,
  startSoc: number,
  arrivalSocTarget: number,
  reserveSoc: number,
): SearchPathStep[] | null {
  const destIndex = nodes.length - 1;

  interface QueueItem {
    nodeIndex: number;
    soc: number;
    costMinutes: number;
    steps: SearchPathStep[];
  }

  const best = new Map<string, number>();
  const queue: QueueItem[] = [
    { nodeIndex: 0, soc: startSoc, costMinutes: 0, steps: [] },
  ];

  let bestSolution: QueueItem | null = null;

  while (queue.length > 0) {
    queue.sort((a, b) => a.costMinutes - b.costMinutes);
    const current = queue.shift()!;
    const key = `${current.nodeIndex}:${Math.round(current.soc)}`;
    if (best.get(key) !== undefined && best.get(key)! < current.costMinutes) {
      continue;
    }
    best.set(key, current.costMinutes);

    for (let nextIndex = 0; nextIndex < nodes.length; nextIndex++) {
      if (nextIndex === current.nodeIndex) continue;

      const leg = matrix[current.nodeIndex]?.[nextIndex];
      if (!leg) continue;

      const miles = metersToMiles(leg.distanceMeters);
      const drivingMinutes = leg.durationSeconds / 60;
      const usedSoc = consumptionSoc(miles, vehicle);
      const arriveSoc = current.soc - usedSoc;

      if (nextIndex === destIndex) {
        if (arriveSoc < arrivalSocTarget) continue;
        const solution: QueueItem = {
          nodeIndex: destIndex,
          soc: arriveSoc,
          costMinutes: current.costMinutes + drivingMinutes,
          steps: [
            ...current.steps,
            {
              fromIndex: current.nodeIndex,
              toIndex: nextIndex,
              distanceMiles: miles,
              drivingMinutes,
              arrivalSoc: arriveSoc,
              departureSoc: current.soc,
              chargingMinutes: 0,
            },
          ],
        };
        if (
          !bestSolution ||
          solution.costMinutes < bestSolution.costMinutes
        ) {
          bestSolution = solution;
        }
        continue;
      }

      if (!nodes[nextIndex].isStation) continue;
      if (arriveSoc < reserveSoc) continue;

      const departureOptions = [
        arriveSoc,
        ...DEPARTURE_TARGETS.filter((t) => t > arriveSoc),
      ];
      const seenDepartures = new Set<number>();

      for (const target of departureOptions) {
        const rounded = Math.round(target);
        if (seenDepartures.has(rounded)) continue;
        seenDepartures.add(rounded);

        const chargingMinutes =
          target > arriveSoc + 0.5
            ? estimateChargeMinutes(arriveSoc, target, vehicle)
            : 0;
        const next: QueueItem = {
          nodeIndex: nextIndex,
          soc: target,
          costMinutes:
            current.costMinutes + drivingMinutes + chargingMinutes,
          steps: [
            ...current.steps,
            {
              fromIndex: current.nodeIndex,
              toIndex: nextIndex,
              distanceMiles: miles,
              drivingMinutes,
              arrivalSoc: arriveSoc,
              departureSoc: target,
              chargingMinutes,
            },
          ],
        };
        const nextKey = `${next.nodeIndex}:${Math.round(next.soc)}`;
        if (
          best.get(nextKey) === undefined ||
          next.costMinutes < best.get(nextKey)!
        ) {
          queue.push(next);
        }
      }
    }
  }

  return bestSolution?.steps ?? null;
}