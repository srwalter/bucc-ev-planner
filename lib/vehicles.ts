import type { VehicleProfile } from "./types";

export const VEHICLES: VehicleProfile[] = [
  {
    id: "model-3-lr",
    name: "Model 3 Long Range",
    batteryKwh: 82,
    whPerMile: 250,
    maxDcKw: 250,
  },
  {
    id: "model-y-lr",
    name: "Model Y Long Range",
    batteryKwh: 82,
    whPerMile: 260,
    maxDcKw: 250,
  },
  {
    id: "model-s-lr",
    name: "Model S Long Range",
    batteryKwh: 100,
    whPerMile: 280,
    maxDcKw: 250,
  },
  {
    id: "cybertruck-awd",
    name: "Cybertruck AWD",
    batteryKwh: 123,
    whPerMile: 340,
    maxDcKw: 250,
  },
];

export const DEFAULT_VEHICLE_ID = "model-y-lr";

export function getVehicle(id: string): VehicleProfile {
  return VEHICLES.find((v) => v.id === id) ?? VEHICLES[1];
}