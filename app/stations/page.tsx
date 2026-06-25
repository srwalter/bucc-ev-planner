"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

import type { ChargingStation } from "@/lib/types";

const Map = dynamic(() => import("@/components/Map"), { ssr: false });

export default function StationsPage() {
  const [stations, setStations] = useState<ChargingStation[]>([]);
  const [selected, setSelected] = useState<ChargingStation | null>(null);

  useEffect(() => {
    fetch("/api/stations")
      .then((res) => res.json())
      .then((data) => setStations(data.stations ?? []))
      .catch(() => setStations([]));
  }, []);

  return (
    <main className="flex flex-1 flex-col">
      <header className="border-b border-amber-200/80 bg-gradient-to-r from-amber-100 via-amber-50 to-orange-50 px-4 py-5 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-stone-900">
              Buc-ee&apos;s Superchargers
            </h1>
            <p className="mt-1 text-sm text-stone-600">
              {stations.length} open locations available for trip planning
            </p>
          </div>
          <div className="flex gap-2">
            <a
              href="/"
              className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-medium text-stone-800 hover:bg-amber-50"
            >
              Trip Planner
            </a>
            <a
              href="/reachability"
              className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-medium text-stone-800 hover:bg-amber-50"
            >
              Reachability
            </a>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-6 lg:grid-cols-[320px_1fr]">
        <aside className="max-h-[70vh] overflow-y-auto rounded-2xl border border-amber-200/80 bg-white/90 p-4 shadow-sm lg:max-h-[calc(100vh-10rem)]">
          <ul className="space-y-2">
            {stations.map((station) => (
              <li key={station.id}>
                <button
                  type="button"
                  onClick={() => setSelected(station)}
                  className={`w-full rounded-lg border px-3 py-2 text-left text-sm transition ${
                    selected?.id === station.id
                      ? "border-amber-400 bg-amber-50"
                      : "border-amber-100 bg-white hover:bg-amber-50/60"
                  }`}
                >
                  <div className="font-medium text-stone-900">{station.name}</div>
                  <div className="text-stone-500">
                    {station.stallCount} stalls · {station.powerKw} kW
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className="min-h-[420px] lg:min-h-[calc(100vh-10rem)]">
          <Map
            stations={stations}
            highlightedStationId={selected?.id ?? null}
          />
          {selected && (
            <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-sm text-stone-700">
              <div className="font-semibold text-stone-900">{selected.name}</div>
              <div className="mt-1">{selected.address}</div>
              <div className="mt-2">
                {selected.stallCount} stalls · {selected.powerKw} kW max
              </div>
              {selected.note && (
                <div className="mt-2 text-amber-900">{selected.note}</div>
              )}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}