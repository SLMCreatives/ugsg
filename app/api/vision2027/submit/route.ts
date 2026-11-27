import { NextResponse } from "next/server";
import {
  VISION_LIMITS,
  insertVisionEntry,
  uploadVisionPhoto,
  validateVisionFields,
  type VisionRole
} from "@/lib/vision2027";
import { titleCaseName } from "@/lib/name-case";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export async function POST(request: Request) {
  try {
    const form = await request.formData();
    const str = (k: string) => {
      const v = form.get(k);
      return typeof v === "string" ? v.trim() : "";
    };
    const id = str("id").toLowerCase();
    const fields = { name: str("name"), goal: str("goal"), programme: str("programme"), role: str("role") };
    const photo = form.get("photo");

    if (!UUID.test(id)) return NextResponse.json({ error: "Invalid submission." }, { status: 400 });
    if (str("consent") !== "yes") {
      return NextResponse.json({ error: "Please tick the consent box to join the board." }, { status: 400 });
    }
    const invalid = validateVisionFields(fields);
    if (invalid) return NextResponse.json({ error: invalid }, { status: 400 });
    if (!(photo instanceof Blob) || photo.size === 0) {
      return NextResponse.json({ error: "Please add a photo." }, { status: 400 });
    }
    if (photo.size > VISION_LIMITS.photoBytes) {
      return NextResponse.json({ error: "That photo is too large. Please try another." }, { status: 400 });
    }

    const bytes = await photo.arrayBuffer();
    const head = new Uint8Array(bytes, 0, 3);
    if (head[0] !== 0xff || head[1] !== 0xd8 || head[2] !== 0xff) {
      return NextResponse.json({ error: "We couldn’t read that photo. Please try another." }, { status: 400 });
    }

    const photo_path = await uploadVisionPhoto(id, bytes);
    await insertVisionEntry({
      id,
      name: titleCaseName(fields.name),
      role: fields.role as VisionRole,
      programme: fields.programme || null,
      goal: fields.goal.replace(/\s+/g, " "),
      photo_path
    });

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Vision 2027 submit error:", error);
    const status = (error as { status?: number }).status;
    // 409 = same id already uploaded (double tap): the first request already saved it.
    if (status === 409) return NextResponse.json({ ok: true });
    return NextResponse.json(
      { error: "We couldn’t save your goal. Please try again." },
      { status: 500 }
    );
  }
}
