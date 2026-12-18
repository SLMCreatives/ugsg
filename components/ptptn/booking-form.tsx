"use client";

import { useEffect, useRef, useState } from "react";
import { sendGAEvent } from "@next/third-parties/google";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Check,
  CheckCircle2,
  Download,
  Landmark,
  Loader2,
  Lock,
  MessageCircle,
  PartyPopper,
  Sparkles
} from "lucide-react";

import { AFTERNOON_START, DAYS, SLOTS, SLOT_MINUTES, type SessionDay } from "@/lib/slots";
import {
  COPY,
  PAGE_PATH,
  formatClockRange,
  formatDay,
  formatTime,
  monthShort,
  weekdayShort,
  type Lang
} from "./copy";
import type { SlotCounts } from "./use-slot-counts";

const TOTAL_STEPS = 3;
const STORAGE_KEY = "ptptn-jan27-booking";

interface Booking {
  name: string;
  phone: string;
  date: string;
  start: number;
}

function track(event: string, params: Record<string, string | number> = {}) {
  try {
    sendGAEvent("event", event, params);
  } catch {
    // Analytics must never block a booking.
  }
}

function isValidPhone(value: string) {
  return /^(\+?6?01)[0-9]{8,9}$/.test(value.replace(/\s|-/g, ""));
}

function dayOf(date: string): SessionDay | undefined {
  return DAYS.find((d) => d.date === date);
}

// 20270104T020000Z — slot start/end in UTC for calendar links.
function calStamp(day: SessionDay, minutes: number) {
  const t = new Date(Date.UTC(day.year, day.month, day.day, 0, minutes - 8 * 60));
  return t.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

export function BookingForm({
  lang,
  counts,
  date,
  onDateChange,
  onBookedChange
}: {
  lang: Lang;
  counts: SlotCounts;
  date: string;
  onDateChange: (date: string) => void;
  onBookedChange?: (booked: boolean) => void;
}) {
  const t = COPY[lang].booking;
  const [step, setStep] = useState(1);
  const [start, setStart] = useState<number | null>(null);
  const [bank, setBank] = useState<"yes" | "no" | null>(null);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [booking, setBooking] = useState<Booking | null>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const touched = useRef(false);

  // Someone who already booked on this device sees their booking, not a blank form.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as Booking;
        if (dayOf(parsed.date)) setBooking(parsed);
      }
    } catch {
      /* ignore */
    }
  }, []);

  useEffect(() => {
    onBookedChange?.(booking !== null);
  }, [booking, onBookedChange]);

  // A day picked from the schedule above resets the time if it no longer fits.
  useEffect(() => {
    setStart(null);
    if (date) {
      setStep(1);
      setError("");
    }
  }, [date]);

  useEffect(() => {
    if (!touched.current) return;
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [step]);

  const goTo = (next: number) => {
    touched.current = true;
    setError("");
    setStep(next);
  };

  const slotsForDay = SLOTS.filter((s) => s.date === date);
  const chosenSlot = slotsForDay.find((s) => s.start === start);
  const chosenDay = dayOf(date);

  const handleNext = () => {
    if (step === 1) {
      if (!chosenSlot || counts.remaining(chosenSlot) === 0) return setError(t.errSlot);
      track("ptptn_slot_selected", { date, time: chosenSlot.time });
      return goTo(2);
    }
    if (step === 2) {
      if (!bank) return setError(t.errBank);
      track("ptptn_bank_answered", { bank_islam: bank });
      return goTo(3);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chosenSlot) return goTo(1);
    if (name.trim().length < 3) return setError(t.errName);
    if (!isValidPhone(phone)) return setError(t.errPhone);

    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          phone: phone.replace(/\s|-/g, ""),
          date: chosenSlot.date,
          timeSlot: chosenSlot.time,
          bankIslam: bank,
          lang
        })
      });
      const data = await response.json().catch(() => ({}));

      if (response.status === 409) {
        await counts.refresh();
        setStart(null);
        goTo(1);
        setError(t.errFull);
        return;
      }
      if (!response.ok) throw new Error(data.error);

      const done: Booking = {
        name: name.trim(),
        phone: phone.replace(/\s|-/g, ""),
        date: chosenSlot.date,
        start: chosenSlot.start
      };
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(done));
      } catch {
        /* private mode — the booking still went through */
      }
      track("ptptn_booking_confirmed", { date: chosenSlot.date, time: chosenSlot.time, bank_islam: bank ?? "" });
      setBooking(done);
      counts.refresh();
    } catch {
      setError(t.errGeneric);
    } finally {
      setLoading(false);
    }
  };

  if (booking) {
    return (
      <BookingSuccess
        lang={lang}
        booking={booking}
        onAnother={() => {
          try {
            localStorage.removeItem(STORAGE_KEY);
          } catch {
            /* ignore */
          }
          setBooking(null);
          setStep(1);
          setStart(null);
          setBank(null);
          setName("");
          setPhone("");
          onDateChange("");
        }}
      />
    );
  }

  if (counts.allFull) {
    return (
      <div className="flex flex-col items-center gap-2 p-8 text-center">
        <p className="m-0 font-display text-xl font-bold text-sand-900">{t.allFullTitle}</p>
        <p className="m-0 max-w-sm text-[14.5px] leading-relaxed text-sand-800">{t.allFullBody}</p>
      </div>
    );
  }

  const morning = slotsForDay.filter((s) => s.start < AFTERNOON_START);
  const afternoon = slotsForDay.filter((s) => s.start >= AFTERNOON_START);

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6 p-5 sm:p-8">
      {/* Progress */}
      <div className="flex flex-col gap-2">
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <span
              key={i}
              className={`h-1.5 flex-1 rounded-full transition-colors duration-300 ${
                i < step ? "bg-unitar-orange" : "bg-sand-300"
              }`}
            />
          ))}
        </div>
        <p className="m-0 text-xs font-semibold text-sand-700">{t.stepOf(step, TOTAL_STEPS)}</p>
      </div>

      {/* Chosen slot, once picked */}
      {step > 1 && chosenSlot && chosenDay && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-unitar-blue/15 bg-[#EEF4F9] px-4 py-3">
          <div className="min-w-0">
            <p className="m-0 text-[11px] font-bold uppercase tracking-[0.07em] text-unitar-blue">
              {t.yourSlot}
            </p>
            <p className="m-0 mt-0.5 truncate text-[14px] font-semibold text-sand-900">
              {formatDay(chosenDay, lang)} · {formatTime(chosenSlot.start, lang)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => goTo(1)}
            className="shrink-0 rounded-full px-3 py-1.5 text-[13px] font-bold text-unitar-blue underline-offset-2 hover:underline"
          >
            {t.change}
          </button>
        </div>
      )}

      {step === 1 && (
        <div className="flex flex-col gap-5">
          <h3
            ref={headingRef}
            tabIndex={-1}
            className="m-0 font-display text-xl font-bold text-sand-900 outline-none sm:text-[22px]"
          >
            {t.slotTitle}
          </h3>

          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-2.5 text-[13px] font-bold text-sand-800">{t.dateLabel}</legend>
            {/* All 10 days as a 5 × 2 grid at every width: a sideways-scrolling
                strip hid half the dates on phones. */}
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {DAYS.map((day) => {
                const stats = counts.dayStats(day.date);
                const selected = day.date === date;
                return (
                  <button
                    key={day.iso}
                    type="button"
                    disabled={!stats.open}
                    aria-pressed={selected}
                    onClick={() => {
                      touched.current = true;
                      onDateChange(day.date);
                      setError("");
                    }}
                    className={`flex min-w-0 flex-col items-center rounded-xl border-2 px-0.5 py-2 transition-all sm:rounded-2xl sm:px-2 sm:py-2.5 ${
                      selected
                        ? "border-unitar-blue bg-unitar-blue text-white shadow-md"
                        : stats.open
                        ? "border-sand-300 bg-white text-sand-900 hover:border-unitar-blue/50"
                        : "cursor-not-allowed border-sand-200 bg-sand-100 text-sand-500"
                    }`}
                  >
                    <span className={`text-[11px] font-bold uppercase ${selected ? "text-white/80" : "text-sand-700"}`}>
                      {weekdayShort(day, lang)}
                    </span>
                    <span className="font-display text-[19px] font-bold leading-tight sm:text-[22px]">{day.day}</span>
                    <span className={`text-[11px] ${selected ? "text-white/80" : "text-sand-700"}`}>
                      {monthShort(day, lang)}
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-2.5 text-[13px] font-bold text-sand-800">{t.timeLabel}</legend>
            {!date ? (
              <p className="m-0 rounded-2xl border border-dashed border-sand-400 bg-sand-50 px-4 py-5 text-center text-[13.5px] text-sand-700">
                {t.pickDateFirst}
              </p>
            ) : (
              <div className="flex flex-col gap-4">
                {[
                  { label: t.morning, slots: morning },
                  { label: t.afternoon, slots: afternoon }
                ].map((group) => (
                  <div key={group.label}>
                    <p className="m-0 mb-2 text-[12px] font-semibold text-sand-700">{group.label}</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {group.slots.map((slot) => {
                        const left = counts.remaining(slot);
                        const selected = slot.start === start;
                        const disabled = left === 0;
                        return (
                          <button
                            key={slot.start}
                            type="button"
                            disabled={disabled}
                            aria-pressed={selected}
                            onClick={() => {
                              setStart(slot.start);
                              setError("");
                            }}
                            className={`flex min-w-0 flex-col items-start rounded-xl border-2 px-2.5 py-2.5 text-left transition-all sm:px-3 ${
                              selected
                                ? "border-unitar-orange bg-[#FFF4E6] shadow-sm"
                                : disabled
                                ? "cursor-not-allowed border-sand-200 bg-sand-100 text-sand-500"
                                : "border-sand-300 bg-white hover:border-unitar-orange/60"
                            }`}
                          >
                            <span className={`whitespace-nowrap text-[13px] font-bold sm:text-[14.5px] ${disabled ? "line-through" : "text-sand-900"}`}>
                              {formatClockRange(slot.start)}
                            </span>
                            <span
                              className={`text-[11.5px] font-semibold ${
                                disabled
                                  ? "text-sand-500"
                                  : left === 1
                                  ? "text-[#B3261E]"
                                  : "text-sand-700"
                              }`}
                            >
                              {disabled ? t.full : t.left(left)}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
            <p className="m-0 mt-3 text-[12px] text-sand-700">{t.advanceNote}</p>
          </fieldset>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-unitar-blue text-white">
              <Landmark className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3
                ref={headingRef}
                tabIndex={-1}
                className="m-0 font-display text-xl font-bold leading-snug text-sand-900 outline-none sm:text-[22px]"
              >
                {t.bankTitle}
              </h3>
              <p className="m-0 mt-1 text-[14px] leading-relaxed text-sand-800">{t.bankBody}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label={t.bankTitle}>
            {(
              [
                { value: "yes", label: t.yes },
                { value: "no", label: t.no }
              ] as const
            ).map((option) => {
              const selected = bank === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setBank(option.value);
                    setError("");
                  }}
                  className={`flex min-h-[64px] items-center justify-center gap-2 rounded-2xl border-2 px-3 text-[15px] font-bold transition-all ${
                    selected
                      ? option.value === "yes"
                        ? "border-done bg-done-tint text-[#1F5A31]"
                        : "border-unitar-orange bg-[#FFF4E6] text-unitar-orange-ink"
                      : "border-sand-300 bg-white text-sand-900 hover:bg-sand-50"
                  }`}
                >
                  {selected && <Check className="h-4 w-4" aria-hidden="true" />}
                  {option.label}
                </button>
              );
            })}
          </div>

          {bank === "yes" && (
            <p className="m-0 flex items-center gap-2 rounded-xl bg-done-tint px-4 py-3 text-[13.5px] font-semibold text-[#1F5A31]">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              {t.bankYesNote}
            </p>
          )}
          {bank === "no" && (
            <div className="rounded-xl bg-[#FFF4E6] px-4 py-3.5">
              <p className="m-0 text-[13.5px] font-bold text-[#8A5417]">{t.bankNoTitle}</p>
              <p className="m-0 mt-1 text-[13.5px] leading-relaxed text-[#8A5417]">{t.bankNoNote}</p>
            </div>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="flex flex-col gap-4">
          <h3
            ref={headingRef}
            tabIndex={-1}
            className="m-0 font-display text-xl font-bold leading-snug text-sand-900 outline-none sm:text-[22px]"
          >
            {t.detailsTitle}
          </h3>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ptptn-name" className="text-[13px] font-bold text-sand-800">
              {t.nameLabel}
            </label>
            <input
              id="ptptn-name"
              type="text"
              autoComplete="name"
              autoCapitalize="words"
              maxLength={120}
              placeholder={t.namePlaceholder}
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError("");
              }}
              className="min-h-[50px] rounded-xl border-2 border-sand-300 bg-white px-4 text-[15px] text-sand-900 outline-none transition-colors placeholder:text-sand-500 focus:border-unitar-blue"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="ptptn-phone" className="text-[13px] font-bold text-sand-800">
              {t.phoneLabel}
            </label>
            <input
              id="ptptn-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={16}
              placeholder={t.phonePlaceholder}
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setError("");
              }}
              className="min-h-[50px] rounded-xl border-2 border-sand-300 bg-white px-4 text-[15px] text-sand-900 outline-none transition-colors placeholder:text-sand-500 focus:border-unitar-blue"
            />
          </div>
          <p className="m-0 flex items-start gap-2 text-[12.5px] leading-relaxed text-sand-700">
            <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {t.privacy}
          </p>
        </div>
      )}

      {error && (
        <div role="alert" className="flex items-center gap-2 rounded-xl border border-[#F0D3D0] bg-[#FDECEA] px-4 py-3">
          <AlertCircle className="h-4 w-4 shrink-0 text-[#B3261E]" aria-hidden="true" />
          <p className="m-0 text-[13.5px] font-semibold text-[#B3261E]">{error}</p>
        </div>
      )}

      <div className="flex gap-3">
        {step > 1 && (
          <button
            type="button"
            onClick={() => goTo(step - 1)}
            className="flex min-h-[54px] items-center justify-center gap-1.5 rounded-full border-2 border-sand-300 bg-white px-5 text-[15px] font-semibold text-sand-900 transition-colors hover:bg-sand-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t.back}
          </button>
        )}
        {/* Distinct keys: if React reused one element and flipped it to
            type="submit" mid-click, "Next" on step 2 would submit step 3. */}
        {step < TOTAL_STEPS ? (
          <button
            key="next"
            type="button"
            onClick={handleNext}
            className="flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-full bg-unitar-orange px-6 text-base font-bold text-white shadow-[0_8px_20px_-8px_rgba(240,138,29,0.8)] transition-colors hover:bg-unitar-orange-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-unitar-orange-ink"
          >
            {t.next}
            <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>
        ) : (
          <button
            key="submit"
            type="submit"
            disabled={loading}
            className="flex min-h-[54px] flex-1 items-center justify-center gap-2 rounded-full bg-unitar-orange px-6 text-base font-bold text-white shadow-[0_8px_20px_-8px_rgba(240,138,29,0.8)] transition-colors hover:bg-unitar-orange-ink disabled:opacity-70 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-unitar-orange-ink"
          >
            {loading ? (
              <>
                <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden="true" />
                {t.submitting}
              </>
            ) : (
              <>
                <CheckCircle2 className="h-[18px] w-[18px]" aria-hidden="true" />
                {t.submit}
              </>
            )}
          </button>
        )}
      </div>
    </form>
  );
}

function BookingSuccess({
  lang,
  booking,
  onAnother
}: {
  lang: Lang;
  booking: Booking;
  onAnother: () => void;
}) {
  const t = COPY[lang].success;
  const day = dayOf(booking.date)!;
  const when = `${formatDay(day, lang)} · ${formatTime(booking.start, lang)}`;
  const [shareUrl, setShareUrl] = useState("");

  useEffect(() => {
    setShareUrl(`${window.location.origin}${PAGE_PATH[lang]}`);
  }, [lang]);

  const startStamp = calStamp(day, booking.start);
  const endStamp = calStamp(day, booking.start + SLOT_MINUTES);

  const googleUrl =
    "https://calendar.google.com/calendar/render?action=TEMPLATE" +
    `&text=${encodeURIComponent(t.calTitle)}` +
    `&dates=${startStamp}/${endStamp}` +
    `&details=${encodeURIComponent(t.calDetails)}` +
    `&location=${encodeURIComponent("Microsoft Teams")}`;

  const downloadIcs = () => {
    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//UNITAR SST//PTPTN Jan 2027//EN",
      "BEGIN:VEVENT",
      `UID:ptptn-${startStamp}-${booking.phone}@unitar.my`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
      `DTSTART:${startStamp}`,
      `DTEND:${endStamp}`,
      `SUMMARY:${t.calTitle}`,
      `DESCRIPTION:${t.calDetails.replace(/,/g, "\\,")}`,
      "LOCATION:Microsoft Teams",
      "BEGIN:VALARM",
      "TRIGGER:-PT1H",
      "ACTION:DISPLAY",
      `DESCRIPTION:${t.calTitle}`,
      "END:VALARM",
      "END:VEVENT",
      "END:VCALENDAR"
    ].join("\r\n");
    const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "sesi-ptptn-unitar.ics";
    a.click();
    URL.revokeObjectURL(url);
    track("ptptn_calendar_saved", { method: "ics" });
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(t.shareText(shareUrl || "https://unitar.my"))}`;

  return (
    <div className="flex flex-col gap-6 p-5 sm:p-8">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex h-16 w-16 items-center justify-center rounded-full bg-done text-white motion-safe:animate-[ptptn-pop_500ms_ease-out]">
          <PartyPopper className="h-8 w-8" aria-hidden="true" />
        </span>
        <h3 className="m-0 font-display text-[24px] font-bold tracking-tight text-sand-900 sm:text-[28px]">
          {t.title}
        </h3>
        <p className="m-0 max-w-md text-[14.5px] leading-relaxed text-sand-800">{t.greeting(booking.name)}</p>
      </div>

      <dl className="m-0 grid gap-3 rounded-2xl border border-sand-300 bg-sand-50 p-4 sm:grid-cols-2">
        <div>
          <dt className="text-[11px] font-bold uppercase tracking-[0.07em] text-sand-700">{t.when}</dt>
          <dd className="m-0 mt-0.5 text-[14.5px] font-bold text-sand-900">{when}</dd>
        </div>
        <div>
          <dt className="text-[11px] font-bold uppercase tracking-[0.07em] text-sand-700">{t.where}</dt>
          <dd className="m-0 mt-0.5 text-[14.5px] font-bold text-sand-900">{t.whereValue}</dd>
        </div>
      </dl>

      <p className="m-0 text-center text-[13.5px] leading-relaxed text-sand-800">{t.contact(booking.phone)}</p>

      <div className="grid gap-2.5 sm:grid-cols-2">
        <a
          href={googleUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("ptptn_calendar_saved", { method: "google" })}
          className="flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-unitar-blue px-5 text-[14.5px] font-bold text-white transition-colors hover:bg-unitar-blue-light"
        >
          <CalendarPlus className="h-[18px] w-[18px]" aria-hidden="true" />
          {t.google}
        </a>
        <button
          type="button"
          onClick={downloadIcs}
          className="flex min-h-[50px] items-center justify-center gap-2 rounded-full border-2 border-sand-300 bg-white px-5 text-[14.5px] font-bold text-sand-900 transition-colors hover:bg-sand-50"
        >
          <Download className="h-[18px] w-[18px]" aria-hidden="true" />
          {t.ics}
        </button>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("ptptn_shared", { method: "whatsapp" })}
          className="flex min-h-[50px] items-center justify-center gap-2 rounded-full bg-[#1F8F4E] px-5 text-[14.5px] font-bold text-white transition-colors hover:bg-[#187A42] sm:col-span-2"
        >
          <MessageCircle className="h-[18px] w-[18px]" aria-hidden="true" />
          {t.share}
        </a>
      </div>

      <div className="rounded-2xl bg-sand-100 p-5">
        <p className="m-0 font-display text-[16px] font-bold text-sand-900">{t.prepTitle}</p>
        <ul className="m-0 mt-3 grid list-none gap-2 p-0 sm:grid-cols-2">
          {t.prep.map((item) => (
            <li key={item} className="flex items-center gap-2 text-[13.5px] text-sand-900">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-white">
                <Check className="h-3 w-3 text-done" aria-hidden="true" />
              </span>
              {item}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col items-center gap-2 text-center">
        <p className="m-0 text-[12.5px] text-sand-700">{t.reschedule}</p>
        <button
          type="button"
          onClick={onAnother}
          className="text-[13px] font-bold text-unitar-blue underline-offset-2 hover:underline"
        >
          {t.another}
        </button>
      </div>
    </div>
  );
}
