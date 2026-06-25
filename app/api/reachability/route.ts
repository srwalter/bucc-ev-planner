import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { computeReachability } from "@/lib/reachability";
import { getVehicle } from "@/lib/vehicles";

export const runtime = "nodejs";

const locationSchema = z.union([
  z.object({ lat: z.number(), lon: z.number() }),
  z.object({ query: z.string().min(2) }),
]);

const reachabilitySchema = z.object({
  origin: locationSchema,
  vehicleId: z.string().default("model-y-lr"),
  startSoc: z.number().min(10).max(100).default(90),
  arrivalSoc: z.number().min(5).max(50).default(15),
  reserveSoc: z.number().min(5).max(30).default(10),
});

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = reachabilitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid request", details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { origin, vehicleId, startSoc, arrivalSoc, reserveSoc } = parsed.data;

  if (startSoc <= arrivalSoc) {
    return NextResponse.json(
      { error: "Starting charge must be higher than arrival target" },
      { status: 400 },
    );
  }

  const result = await computeReachability({
    origin,
    vehicle: getVehicle(vehicleId),
    startSoc,
    arrivalSoc,
    reserveSoc,
  });

  if ("error" in result) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json(result);
}