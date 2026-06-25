"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import PlannerForm, { type PlannerFormValues } from "@/components/PlannerForm";
import TripResults from "@/components/TripResults";
import type { ChargingStation, PlanResult } from "@/lib/types";

const Map = dynamic(() => import("@/components/Map"), { ssr: false });

export default function HomePage() {
  const searchParams = useSearchParams();
  const [stations, setStations] = useState<ChargingStation[]>([]);
  const [result, setResult] = useState<PlanResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialForm] = useState<Partial<PlannerFormValues>>({
    origin: searchParams.get("from") ?? "",
    destination: searchParams.get("to") ?? "",
    vehicleId: searchParams.get("vehicle") ?? "model-y-lr",
    startSoc: Number(searchParams.get("startSoc") ?? 90),
    arrivalSoc: Number(searchParams.get("arrivalSoc") ?? 15),
  });

  useEffect(() => {
    fetch("/api/stations")
      .then((res) => res.json())
      .then((data) => setStations(data.stations ?? []))
      .catch(() => setStations([]));
  }, []);

  const planTrip = useCallback(async (values: PlannerFormValues) => {
    setLoading(true);
    setResult(null);

    const params = new URLSearchParams({
      from: values.origin,
      to: values.destination,
      vehicle: values.vehicleId,
      startSoc: String(values.startSoc),
      arrivalSoc: String(values.arrivalSoc),
    });
    window.history.replaceState(null, "", `?${params}`);

    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          origin: { query: values.origin },
          destination: { query: values.destination },
          vehicleId: values.vehicleId,
          startSoc: values.startSoc,
          arrivalSoc: values.arrivalSoc,
        }),
      });
      const data = (await res.json()) as PlanResult;
      setResult(data);
    } catch {
      setResult({
        feasible: false,
        reason: "ROUTING_FAILED",
        suggestion: "Something went wrong while planning your trip. Try again.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialForm.origin && initialForm.destination) {
      planTrip({
        origin: initialForm.origin,
        destination: initialForm.destination,
        vehicleId: initialForm.vehicleId ?? "model-y-lr",
        startSoc: initialForm.startSoc ?? 90,
        arrivalSoc: initialForm.arrivalSoc ?? 15,
      });
    }
  }, [initialForm, planTrip]);

  const routeGeometry =
    result && result.feasible ? result.geometry : null;
  const legs = result && result.feasible ? result.legs : [];

  return (
    <main className="flex flex-1 flex-col">
      <header className="border-b border-amber-200/80 bg-gradient-to-r from-amber-100 via-amber-50 to-orange-50 px-4 py-5 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              Bucc EV Planner
            </h1>
            <p className="mt-1 text-sm text-stone-600">
              Long-distance trips using only Buc-ee&apos;s Tesla Superchargers
            </p>
          </div>
          <div className="flex gap-2">
            <a
              href="/reachability"
              className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-medium text-stone-800 hover:bg-amber-50"
            >
              Reachability
            </a>
            <a
              href="/stations"
              className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-sm font-medium text-stone-800 hover:bg-amber-50"
            >
              Station Map
            </a>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-6 px-4 py-6 lg:grid-cols-[380px_1fr]">
        <section className="space-y-6">
          <div className="rounded-2xl border border-amber-200/80 bg-white/90 p-5 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-stone-900">
              Plan your trip
            </h2>
            <PlannerForm
              initial={initialForm}
              loading={loading}
              onSubmit={planTrip}
            />
          </div>
          <TripResults result={result} loading={loading} />
        </section>

        <section className="min-h-[420px] lg:min-h-[calc(100vh-10rem)]">
          <Map
            stations={stations}
            routeGeometry={routeGeometry}
            legs={legs}
            fitToRoute={Boolean(routeGeometry)}
          />
        </section>
      </div>
    </main>
  );
}