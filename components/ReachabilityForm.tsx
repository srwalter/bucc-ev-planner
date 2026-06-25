"use client";

import { FormEvent, useState } from "react";

import { VEHICLES } from "@/lib/vehicles";

export interface ReachabilityFormValues {
  origin: string;
  vehicleId: string;
  startSoc: number;
  arrivalSoc: number;
}

interface ReachabilityFormProps {
  initial?: Partial<ReachabilityFormValues>;
  loading?: boolean;
  onSubmit: (values: ReachabilityFormValues) => void;
}

export default function ReachabilityForm({
  initial,
  loading = false,
  onSubmit,
}: ReachabilityFormProps) {
  const [origin, setOrigin] = useState(initial?.origin ?? "");
  const [vehicleId, setVehicleId] = useState(
    initial?.vehicleId ?? "model-y-lr",
  );
  const [startSoc, setStartSoc] = useState(initial?.startSoc ?? 90);
  const [arrivalSoc, setArrivalSoc] = useState(initial?.arrivalSoc ?? 15);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit({ origin, vehicleId, startSoc, arrivalSoc });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="mb-1 block text-sm font-medium text-stone-700">
          Starting point
        </label>
        <input
          type="text"
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
          placeholder="Houston, TX"
          required
          className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-stone-900 shadow-sm focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-200"
        />
      </div>

      <div>
        <label className="mb-1 block text-sm font-medium text-stone-700">
          Vehicle
        </label>
        <select
          value={vehicleId}
          onChange={(e) => setVehicleId(e.target.value)}
          className="w-full rounded-lg border border-amber-200 bg-white px-3 py-2 text-stone-900 shadow-sm focus:border-amber-400 focus:outline-none focus:ring-2 focus:ring-amber-200"
        >
          {VEHICLES.map((vehicle) => (
            <option key={vehicle.id} value={vehicle.id}>
              {vehicle.name}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="mb-1 block text-sm font-medium text-stone-700">
            Start charge ({startSoc}%)
          </label>
          <input
            type="range"
            min={50}
            max={100}
            value={startSoc}
            onChange={(e) => setStartSoc(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-stone-700">
            Min arrival ({arrivalSoc}%)
          </label>
          <input
            type="range"
            min={5}
            max={40}
            value={arrivalSoc}
            onChange={(e) => setArrivalSoc(Number(e.target.value))}
            className="w-full accent-amber-500"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-lg bg-amber-500 px-4 py-2.5 font-semibold text-stone-900 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loading ? "Computing..." : "Show reachable area"}
      </button>
    </form>
  );
}