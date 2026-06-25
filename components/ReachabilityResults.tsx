"use client";

import type { ReachabilityResult } from "@/lib/types";

interface ReachabilityResultsProps {
  result: ReachabilityResult | null;
  error: string | null;
  loading?: boolean;
}

export default function ReachabilityResults({
  result,
  error,
  loading,
}: ReachabilityResultsProps) {
  if (loading) {
    return (
      <div className="rounded-xl border border-amber-200/70 bg-amber-50/60 p-4 text-stone-700">
        Expanding through the Buc-ee&apos;s charging network...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
        {error}
      </div>
    );
  }

  if (!result) {
    return (
      <div className="rounded-xl border border-dashed border-amber-200 bg-amber-50/40 p-4 text-sm text-stone-600">
        Enter a starting point to see everywhere you can drive using only
        Buc-ee&apos;s Superchargers, arriving with at least your minimum charge.
      </div>
    );
  }

  const reachableStations = result.reachableStationIds.length;
  const maxRadius = Math.max(...result.sources.map((s) => s.maxRadiusMiles), 0);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm">
        <div className="font-semibold text-stone-900">
          {result.origin.displayName}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-3 text-stone-600">
          <div>
            <div className="text-stone-500">Reachable Buc-ee&apos;s stops</div>
            <div className="font-semibold text-stone-900">
              {reachableStations}
            </div>
          </div>
          <div>
            <div className="text-stone-500">Max one-hop range</div>
            <div className="font-semibold text-stone-900">{maxRadius} mi</div>
          </div>
        </div>
      </div>

      <p className="text-xs text-stone-500">
        Shaded areas are approximate — any destination inside a shaded zone can
        be reached via Buc-ee&apos;s-only charging with your chosen charge
        settings. Boundaries use straight-line range; actual road distances may
        be shorter.
      </p>

      <ul className="max-h-48 space-y-2 overflow-y-auto text-sm">
        {result.sources
          .filter((source) => source.isStation)
          .map((source) => (
            <li
              key={source.id}
              className="rounded-lg border border-amber-100 bg-white px-3 py-2"
            >
              <span className="font-medium text-stone-800">{source.name}</span>
              <span className="block text-stone-500">
                Reachable · depart {source.departureSoc}% · +{source.maxRadiusMiles}{" "}
                mi range
              </span>
            </li>
          ))}
      </ul>
    </div>
  );
}