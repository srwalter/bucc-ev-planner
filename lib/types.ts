export interface Gps {
  latitude: number;
  longitude: number;
}

export interface ChargingStation {
  id: number;
  name: string;
  city: string;
  state: string;
  address: string;
  latitude: number;
  longitude: number;
  stallCount: number;
  powerKw: number;
  dateOpened: string | null;
  highway: string | null;
  note: string | null;
  lastSyncedAt: string;
}

export interface VehicleProfile {
  id: string;
  name: string;
  batteryKwh: number;
  whPerMile: number;
  maxDcKw: number;
}

export interface LocationPoint {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  isStation: boolean;
  station?: ChargingStation;
}

export interface PlanLeg {
  from: LocationPoint;
  to: LocationPoint;
  distanceMiles: number;
  drivingMinutes: number;
  arrivalSoc: number;
  departureSoc?: number;
  chargingMinutes?: number;
  station?: ChargingStation;
}

export interface TripSummary {
  totalMiles: number;
  drivingMinutes: number;
  chargingMinutes: number;
  totalMinutes: number;
  stopCount: number;
}

export interface PlanSuccess {
  feasible: true;
  summary: TripSummary;
  legs: PlanLeg[];
  geometry: GeoJSON.LineString;
}

export interface PlanFailure {
  feasible: false;
  reason: "NO_BUCEES_ROUTE" | "GEOCODE_FAILED" | "ROUTING_FAILED";
  suggestion: string;
  nearestStations?: ChargingStation[];
}

export type PlanResult = PlanSuccess | PlanFailure;

export interface ReachabilitySource {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  departureSoc: number;
  maxRadiusMiles: number;
  isOrigin: boolean;
  isStation: boolean;
}

export interface ReachabilityResult {
  origin: {
    latitude: number;
    longitude: number;
    displayName: string;
  };
  sources: ReachabilitySource[];
  reachableStationIds: number[];
  geometry: GeoJSON.FeatureCollection;
}

export interface SuperchargeSite {
  id: number;
  name: string;
  status: string;
  facilityName?: string;
  address?: string | Record<string, string>;
  gps?: Gps;
  stallCount?: number;
  powerKilowatt?: number;
  dateOpened?: string;
}