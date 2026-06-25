import type { VehicleProfile } from "../types";

const BUFFER_FACTOR = 1.1;
const BUCEES_VISIT_BUFFER_MIN = 5;

export function milesToEnergyKwh(
  miles: number,
  vehicle: VehicleProfile,
  bufferFactor = BUFFER_FACTOR,
): number {
  return (miles * vehicle.whPerMile * bufferFactor) / 1000;
}

export function energyKwhToSocDelta(
  energyKwh: number,
  vehicle: VehicleProfile,
): number {
  return (energyKwh / vehicle.batteryKwh) * 100;
}

export function socToEnergyKwh(soc: number, vehicle: VehicleProfile): number {
  return (soc / 100) * vehicle.batteryKwh;
}

export function arrivalSoc(
  departureSoc: number,
  miles: number,
  vehicle: VehicleProfile,
): number {
  const used = energyKwhToSocDelta(milesToEnergyKwh(miles, vehicle), vehicle);
  return departureSoc - used;
}

export function estimateChargeMinutes(
  arrivalSocPct: number,
  departureSocPct: number,
  vehicle: VehicleProfile,
): number {
  if (departureSocPct <= arrivalSocPct) return 0;

  const arrivalKwh = socToEnergyKwh(arrivalSocPct, vehicle);
  const departureKwh = socToEnergyKwh(departureSocPct, vehicle);
  const energyNeeded = departureKwh - arrivalKwh;

  const avgPowerKw = vehicle.maxDcKw * 0.55;
  const chargeHours = energyNeeded / avgPowerKw;
  const chargeMinutes = chargeHours * 60;

  return Math.max(0, Math.round(chargeMinutes + BUCEES_VISIT_BUFFER_MIN));
}