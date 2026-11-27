import { NextResponse } from "next/server";
import { listApprovedVisions } from "@/lib/vision2027";

export const dynamic = "force-dynamic";

/** Approved entries only — feeds the big-screen board. */
export async function GET() {
  try {
    const entries = await listApprovedVisions();
    return NextResponse.json({ entries }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Vision 2027 board error:", error);
    return NextResponse.json({ error: "Couldn’t load the board." }, { status: 500 });
  }
}
