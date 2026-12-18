import { NextResponse } from "next/server";
import { appendToSheet, getSheetRows } from "@/lib/googlesheets";
import { PTPTN_SHEET_NAME } from "@/lib/ptptn-sheet";
import { SLOTS, isSlotBookable } from "@/lib/slots";

function isValidMalaysianPhone(phone: string) {
  const cleaned = phone.replace(/\s|-/g, "");
  return /^(\+?6?01)[0-9]{8,9}$/.test(cleaned);
}

export async function POST(request: Request) {
  try {
    const body = await request.json();

    const name = String(body.name || "").trim().slice(0, 120);
    const phone = String(body.phone || "")
      .replace(/\s|-/g, "")
      .trim();
    const date = String(body.date || "").trim();
    const timeSlot = String(body.timeSlot || "").trim();
    const lang = body.lang === "en" ? "EN" : "BM";

    // The only check the form makes: does the student already have a Bank
    // Islam account? Either answer can book — staff just need to know.
    const bankIslam =
      body.bankIslam === "yes" ? "Yes" : body.bankIslam === "no" ? "No" : "";

    if (!name || !phone || !date || !timeSlot || !bankIslam) {
      return NextResponse.json(
        { error: "All booking fields are required." },
        { status: 400 }
      );
    }

    if (!isValidMalaysianPhone(phone)) {
      return NextResponse.json(
        { error: "Invalid Malaysian phone number." },
        { status: 400 }
      );
    }

    const slotDef = SLOTS.find((s) => s.date === date && s.time === timeSlot);
    if (!slotDef) {
      return NextResponse.json(
        { error: "Invalid slot selected." },
        { status: 400 }
      );
    }

    if (!isSlotBookable(date)) {
      return NextResponse.json(
        { error: "Slots must be booked at least one day in advance. Please choose a later date." },
        { status: 400 }
      );
    }

    const rows = await getSheetRows(PTPTN_SHEET_NAME);
    const currentCount = rows.filter(
      (row) => row[3] === date && row[4] === timeSlot
    ).length;

    if (currentCount >= slotDef.slots) {
      return NextResponse.json(
        { error: "This slot is now fully booked. Please choose another.", code: "slot_full" },
        { status: 409 }
      );
    }

    await appendToSheet(
      [
        new Date().toLocaleString("en-MY", { timeZone: "Asia/Kuala_Lumpur" }),
        name,
        phone,
        date,
        timeSlot,
        bankIslam,
        lang
      ],
      PTPTN_SHEET_NAME
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Booking submit error:", error);

    return NextResponse.json(
      { error: "Failed to save booking." },
      { status: 500 }
    );
  }
}
