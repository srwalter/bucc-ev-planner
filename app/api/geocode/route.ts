import { NextRequest, NextResponse } from "next/server";

import { geocodeQuery } from "@/lib/geocode";

export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q");
  if (!q || q.trim().length < 2) {
    return NextResponse.json({ error: "Query too short" }, { status: 400 });
  }

  const result = await geocodeQuery(q);
  if (!result) {
    return NextResponse.json({ error: "No results found" }, { status: 404 });
  }

  return NextResponse.json(result);
}