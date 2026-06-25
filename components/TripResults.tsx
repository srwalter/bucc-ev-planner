"use client";

import type { PlanFailure, PlanSuccess } from "@/lib/types";

interface TripResultsProps {
  result: PlanSuccess | PlanFailure | null;
  loading?: boolean;
}

function formatDuration(minutes: number): string {
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins}m`;
  return `${hrs}h ${mins}m`;
}

function googleMapsUrl(result: PlanSuccess): string {
  const stops = result.legs
    .filter((leg) => leg.station)
    .map((leg) => `${leg.to.latitude},${leg.to.longitude}`);
  const origin = `${result.legs[0].from.latitude},${result.legs[0].from.longitude}`;
  const destination = `${result.legs[result.legs.length - 1].to.latitude},${result.legs[result.legs.length - 1].to.longitude}`;

  const params = new URLSearchParams({
    api: "1",
    origin,
    destination,
    travelmode: "driving",
  });
  if (stops.length > 0) {
    params.set("waypoints", stops.join("|"));
  }
  return `https://www.google.com/maps/dir/?${params}`;
}

export default function TripResults({ result, loading }: TripResultsProps) {
  if (loading) {
    return (
      <div className="rounded-xl border border-amber-200/70 bg-amber-50/60 p-4 text-stone-700">
        Calculating your Buc-ee&apos;s charging route...
      </div>
    );
  }

  if (!result) {
    return (
      <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50/40 p-4 text-sm text-stone-600">
        Enter a trip to see charging stops at Buc-ee&apos;s Superchargers only.
      </div>
    );
  }

  if (!result.feasible) {
    return (
      <div className="space-y-4">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4">
          <h3 className="font-semibold text-red-900">No Buc-ee&apos;s route found</h3>
          <p className="mt-1 text-sm text-red-800">{result.suggestion}</p>
        </div>
        {result.nearestStations && result.nearestStations.length > 0 && (
          <div>
            <h4 className="mb-2 text-sm font-medium text-stone-700">
              Nearest Buc-ee&apos;s Superchargers
            </h4>
            <ul className="space-y-2 text-sm text-stone-600">
              {result.nearestStations.map((station) => (
                <li
                  key={station.id}
                  className="rounded-lg border border-amber-100 bg-white px-3 py-2"
                >
                  <span className="font-medium text-stone-800">
                    {station.name}
                  </span>
                  <span className="block text-stone-500">
                    {station.stallCount} stalls · {station.powerKw} kW
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm">
        <div>
          <div className="text-stone-500">Distance</div>
          <div className="font-semibold text-stone-900">
            {result.summary.totalMiles} mi
          </div>
        </div>
        <div>
          <div className="text-stone-500">Total time</div>
          <div className="font-semibold text-stone-900">
            {formatDuration(result.summary.totalMinutes)}
          </div>
        </div>
        <div>
          <div className="text-stone-500">Driving</div>
          <div className="font-semibold text-stone-900">
            {formatDuration(result.summary.drivingMinutes)}
          </div>
        </div>
        <div>
          <div className="text-stone-500">Charging</div>
          <div className="font-semibold text-stone-900">
            {formatDuration(result.summary.chargingMinutes)} ·{" "}
            {result.summary.stopCount} stops
          </div>
        </div>
      </div>

      <ol className="space-y-3">
        {result.legs.map((leg, index) => (
          <li
            key={`${leg.from.id}-${leg.to.id}-${index}`}
            className="rounded-xl border border-amber-100 bg-white p-3 text-sm"
          >
            <div className="font-medium text-stone-800">
              {index + 1}. Drive to {leg.to.name}
            </div>
            <div className="mt-1 text-stone-500">
              {leg.distanceMiles} mi · {formatDuration(leg.drivingMinutes)} ·
              arrive {leg.arrivalSoc}%
            </div>
            {leg.station && leg.chargingMinutes ? (
              <div className="mt-2 rounded-lg bg-amber-50 px-2 py-1.5 text-amber-900">
                Charge at Buc-ee&apos;s to {leg.departureSoc}% ·{" "}
                {formatDuration(leg.chargingMinutes)} · {leg.station.stallCount}{" "}
                stalls
              </div>
            ) : null}
          </li>
        ))}
      </ol>

      <a
        href={googleMapsUrl(result)}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center justify-center rounded-lg border border-amber-300 bg-white px-4 py-2 text-sm font-medium text-stone-800 hover:bg-amber-50"
      >
        Open in Google Maps
      </a>
    </div>
  );
}