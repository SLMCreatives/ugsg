import { NextResponse } from "next/server";
import { appendBangkitRsvpRow, hasBangkitRsvp } from "@/lib/googlesheets-bangkit";
import { titleCaseName } from "@/lib/name-case";

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isPhone = (v: string) => /^(\+?6?01)[0-9]{8,9}$/.test(v);
const isMatric = (v: string) => /^[A-Za-z0-9-]{5,20}$/.test(v);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = titleCaseName(String(body?.name || "").trim().slice(0, 120));
    const matric = String(body?.matric || "").trim().toUpperCase();
    const email = String(body?.email || "").trim().toLowerCase();
    const phone = String(body?.phone || "").replace(/[\s-]/g, "");

    if (!name || !matric || !email || !phone) {
      return NextResponse.json({ error: "Please fill in all four fields." }, { status: 400 });
    }
    if (!isMatric(matric)) {
      return NextResponse.json({ error: "Please check your matric number." }, { status: 400 });
    }
    if (!isEmail(email) || email.length > 254) {
      return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });
    }
    if (!isPhone(phone)) {
      return NextResponse.json(
        { error: "Please enter a Malaysian mobile number, e.g. 012-345 6789." },
        { status: 400 }
      );
    }

    // A duplicate isn't an error for the student: they're already in, so show the same next step.
    // A failed read must not block the RSVP, so it is handled on its own.
    try {
      if (await hasBangkitRsvp(matric)) {
        return NextResponse.json({ ok: true, already: true });
      }
    } catch (error) {
      console.error("Bangkit RSVP duplicate check skipped:", error);
    }

    await appendBangkitRsvpRow([
      new Date().toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" }),
      name,
      matric,
      email,
      phone
    ]);

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Bangkit RSVP error:", error);
    return NextResponse.json(
      { error: "We couldn’t save your RSVP. Please try again." },
      { status: 500 }
    );
  }
}
