import { NextResponse } from "next/server";
import { currentMode } from "@/lib/ai";
import { LISTINGS, PROGRAMS, META } from "@/lib/data/server";

export const runtime = "nodejs";

export async function GET() {
  return NextResponse.json({
    ok: true,
    mode: currentMode(),
    dataAsOf: META.dataAsOf,
    listings: LISTINGS.length,
    programs: PROGRAMS.length,
    demo: META.demo,
  });
}
