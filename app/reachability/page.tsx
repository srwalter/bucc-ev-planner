"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";

import ReachabilityForm, {
  type ReachabilityFormValues,
} from "@/components/ReachabilityForm";
import ReachabilityResults from "@/components/ReachabilityResults";
import type { ChargingStation, ReachabilityResult } from "@/lib/types";

const Map = dynamic(() => import("@/components/Map"), { ssr: false });

export default function ReachabilityPage() {
  const searchParams = useSearchParams();
  const [stations, setStations] = useState<ChargingStation[]>([]);
  const [result, setResult] = useState<ReachabilityResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [initialForm] = useState<Partial<ReachabilityFormValues>>({
    origin: searchParams.get("from") ?? "",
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

  const computeReachability = useCallback(
    async (values: ReachabilityFormValues) => {
      setLoading(true);
      setResult(null);
      setError(null);

      const params = new URLSearchParams({
        from: values.origin,
        vehicle: values.vehicleId,
        startSoc: String(values.startSoc),
        arrivalSoc: String(values.arrivalSoc),
      });
      window.history.replaceState(null, "", `?${params}`);

      try {
        const res = await fetch("/api/reachability", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            origin: { query: values.origin },
            vehicleId: values.vehicleId,
            startSoc: values.startSoc,
            arrivalSoc: values.arrivalSoc,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error ?? "Failed to compute reachability");
          return;
        }
        setResult(data as ReachabilityResult);
      } catch {
        setError("Something went wrong while computing reachability.");
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (initialForm.origin) {
      computeReachability({
        origin: initialForm.origin,
        vehicleId: initialForm.vehicleId ?? "model-y-lr",
        startSoc: initialForm.startSoc ?? 90,
        arrivalSoc: initialForm.arrivalSoc ?? 15,
      });
    }
  }, [initialForm, computeReachability]);

  return (
    <main className="flex flex-1 flex-col">
      <header className="border-b border-amber-200/80 bg-gradient-to-r from-amber-100 via-amber-50 to-orange-50 px-4 py-5 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-stone-900">
              Reachability Map
            </h1>
            <p className="mt-1 text-sm text-stone-600">
              Where you can drive using only Buc-ee&apos;s Superchargers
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
              Starting point
            </h2>
            <ReachabilityForm
              initial={initialForm}
              loading={loading}
              onSubmit={computeReachability}
            />
          </div>
          <ReachabilityResults
            result={result}
            error={error}
            loading={loading}
          />
        </section>

        <section className="min-h-[420px] lg:min-h-[calc(100vh-10rem)]">
          <Map
            stations={stations}
            reachabilityGeometry={result?.geometry ?? null}
            reachableStationIds={result?.reachableStationIds ?? []}
            originMarker={
              result
                ? {
                    latitude: result.origin.latitude,
                    longitude: result.origin.longitude,
                    name: result.origin.displayName,
                  }
                : null
            }
            fitToReachability={Boolean(result)}
          />
        </section>
      </div>
    </main>
  );
}