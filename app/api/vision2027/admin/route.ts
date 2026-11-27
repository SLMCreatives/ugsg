import { NextResponse } from "next/server";
import { adminListVisions, adminSetVisionStatus, type VisionStatus } from "@/lib/vision2027";

export const dynamic = "force-dynamic";

const STATUSES: VisionStatus[] = ["pending", "approved", "rejected"];

/** Staff moderation. The passcode is verified inside the database, not here. */
export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const passcode = typeof body?.passcode === "string" ? body.passcode.trim().toUpperCase().slice(0, 64) : "";
    if (!passcode) return NextResponse.json({ error: "Enter the staff passcode." }, { status: 401 });

    if (body.action === "set") {
      if (typeof body.id !== "string" || !STATUSES.includes(body.status)) {
        return NextResponse.json({ error: "Invalid request." }, { status: 400 });
      }
      await adminSetVisionStatus(passcode, body.id, body.status);
      return NextResponse.json({ ok: true });
    }

    const entries = await adminListVisions(passcode);
    return NextResponse.json({ entries }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    if (msg.includes("Invalid passcode")) {
      return NextResponse.json({ error: "That passcode isn’t right." }, { status: 401 });
    }
    console.error("Vision 2027 admin error:", error);
    return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
  }
}
