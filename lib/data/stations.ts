import type { ChargingStation, SuperchargeSite } from "../types";

function siteText(site: SuperchargeSite): string {
  const parts: string[] = [site.name ?? "", site.facilityName ?? ""];
  const addr = site.address;
  if (typeof addr === "string") {
    parts.push(addr);
  } else if (addr && typeof addr === "object") {
    parts.push(...Object.values(addr));
  }
  return parts.join(" ").toLowerCase();
}

export function isBucEesSupercharger(site: SuperchargeSite): boolean {
  const haystack = siteText(site);
  return haystack.includes("buc-ee") || haystack.includes("bucee");
}

export function isValidStop(site: SuperchargeSite): boolean {
  return isBucEesSupercharger(site) && site.status === "OPEN";
}

function parseAddress(site: SuperchargeSite): {
  street: string;
  city: string;
  state: string;
  full: string;
} {
  const addr = site.address;
  if (typeof addr === "string") {
    return { street: addr, city: "", state: "", full: addr };
  }
  if (addr && typeof addr === "object") {
    const street = addr.street ?? "";
    const city = addr.city ?? "";
    const state = addr.state ?? "";
    return {
      street,
      city,
      state,
      full: [street, city, state].filter(Boolean).join(", "),
    };
  }
  const nameParts = (site.name ?? "").split(",").map((p) => p.trim());
  return {
    street: "",
    city: nameParts[0] ?? "",
    state: nameParts[1] ?? "",
    full: site.name ?? "",
  };
}

export function toChargingStation(
  site: SuperchargeSite,
  syncedAt: string,
  overrides?: Partial<ChargingStation>,
): ChargingStation | null {
  if (!isValidStop(site) || !site.gps) return null;
  const { city, state, full } = parseAddress(site);
  return {
    id: site.id,
    name: site.name,
    city,
    state,
    address: full,
    latitude: site.gps.latitude,
    longitude: site.gps.longitude,
    stallCount: site.stallCount ?? 0,
    powerKw: site.powerKilowatt ?? 250,
    dateOpened: site.dateOpened ?? null,
    highway: overrides?.highway ?? null,
    note: overrides?.note ?? null,
    lastSyncedAt: syncedAt,
  };
}

export async function fetchSuperchargeSites(): Promise<SuperchargeSite[]> {
  const res = await fetch("https://supercharge.info/service/supercharge/allSites", {
    next: { revalidate: 0 },
  });
  if (!res.ok) {
    throw new Error(`supercharge.info fetch failed: ${res.status}`);
  }
  return res.json();
}