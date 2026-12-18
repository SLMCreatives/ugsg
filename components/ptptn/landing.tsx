"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  Check,
  ChevronDown,
  Clock,
  FileSearch,
  Globe,
  Laptop,
  ListChecks,
  MonitorPlay,
  Send,
  Timer,
  Wallet,
  X
} from "lucide-react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from "@/components/ui/accordion";
import { DAYS } from "@/lib/slots";
import { BookingForm } from "./booking-form";
import { COPY, PAGE_PATH, monthShort, weekdayShort, type Lang } from "./copy";
import { useSlotCounts, type SlotCounts } from "./use-slot-counts";

const FIRST_SESSION = Date.UTC(2027, 0, 4, 2); // 10 am MYT, 4 Jan 2027

function scrollToId(id: string) {
  const target = document.getElementById(id);
  if (!target) return;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
}

const ctaClass =
  "inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-full bg-unitar-orange px-7 text-[16px] font-bold text-white shadow-[0_10px_28px_-10px_rgba(240,138,29,0.9)] transition-all hover:-translate-y-0.5 hover:bg-unitar-orange-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";

export function PtptnLanding({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  const counts = useSlotCounts();
  const [date, setDate] = useState("");
  const [booked, setBooked] = useState(false);
  const heroRef = useRef<HTMLElement>(null);
  const bookingRef = useRef<HTMLElement>(null);
  const [heroVisible, setHeroVisible] = useState(true);
  const [bookingVisible, setBookingVisible] = useState(false);

  useEffect(() => {
    const watch = (el: Element | null, set: (v: boolean) => void) => {
      if (!el) return () => {};
      const io = new IntersectionObserver(([entry]) => set(entry.isIntersecting), {
        threshold: 0.05
      });
      io.observe(el);
      return () => io.disconnect();
    };
    const a = watch(heroRef.current, setHeroVisible);
    const b = watch(bookingRef.current, setBookingVisible);
    return () => {
      a();
      b();
    };
  }, []);

  const pickDay = useCallback((d: string) => {
    setDate(d);
    scrollToId("tempah");
  }, []);

  const onBookedChange = useCallback((v: boolean) => setBooked(v), []);

  const showSticky = !heroVisible && !bookingVisible && !booked && !counts.allFull;

  return (
    <div lang={lang === "ms" ? "ms" : "en"} className="pb-24 md:pb-0">
      <Hero lang={lang} counts={counts} heroRef={heroRef} />
      <Problem lang={lang} />
      <Compare lang={lang} />
      <Value lang={lang} />
      <How lang={lang} />
      <Schedule lang={lang} counts={counts} selected={date} onPick={pickDay} />

      <section
        id="tempah"
        ref={bookingRef}
        className="scroll-mt-20 px-5 pt-12 lg:px-10 lg:pt-20"
        aria-labelledby="tempah-title"
      >
        <div className="mx-auto max-w-2xl">
          <div className="overflow-hidden rounded-[26px] border border-sand-300 bg-white shadow-[0_30px_60px_-30px_rgba(18,62,99,0.35)] sm:rounded-[32px]">
            <div className="relative overflow-hidden bg-unitar-blue px-5 py-7 text-center sm:px-10 sm:py-9">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-unitar-orange/25 blur-2xl"
              />
              <p className="m-0 text-xs font-bold uppercase tracking-[0.1em] text-unitar-orange-light">
                {t.booking.eyebrow}
              </p>
              <h2
                id="tempah-title"
                className="m-0 mt-1.5 font-display text-[26px] font-bold tracking-tight text-white sm:text-[34px]"
              >
                {t.booking.title}
              </h2>
              <p className="m-0 mt-1.5 text-[14.5px] text-white/80">{t.booking.body}</p>
            </div>
            <BookingForm
              lang={lang}
              counts={counts}
              date={date}
              onDateChange={setDate}
              onBookedChange={onBookedChange}
            />
          </div>
        </div>
      </section>

      <Faq lang={lang} />
      <FinalCta lang={lang} counts={counts} hidden={booked} />

      <section className="px-5 pb-10 pt-8 lg:px-10">
        <p className="m-0 mx-auto max-w-3xl text-center text-[13px] leading-relaxed text-sand-700">
          {t.footer.before}
          <Link href="mailto:sst@unitar.my" className="font-semibold text-unitar-orange-ink hover:underline">
            sst@unitar.my
          </Link>
          {t.footer.after}
        </p>
      </section>

      {/* Sticky call to action — only between the hero and the form. */}
      <div
        aria-hidden={!showSticky}
        className={`fixed inset-x-0 bottom-0 z-40 px-3 pb-3 transition-all duration-300 md:bottom-5 md:px-5 ${
          showSticky ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-full opacity-0"
        }`}
      >
        <div className="mx-auto flex max-w-xl items-center justify-between gap-3 rounded-full border border-white/10 bg-unitar-blue-dark/95 py-2 pl-5 pr-2 shadow-2xl backdrop-blur">
          <p className="m-0 min-w-0 truncate text-[13px] font-semibold text-white sm:text-[14px]">
            {t.sticky.text}
          </p>
          <button
            type="button"
            tabIndex={showSticky ? 0 : -1}
            onClick={() => scrollToId("tempah")}
            className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full bg-unitar-orange px-5 text-[14px] font-bold text-white hover:bg-unitar-orange-ink"
          >
            {t.sticky.cta}
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ Hero */

function LanguageSwitch({ lang }: { lang: Lang }) {
  return (
    <div className="flex items-center rounded-full bg-white/10 p-1 text-[12px] font-bold" role="group" aria-label="Bahasa / Language">
      {(["ms", "en"] as const).map((l) => (
        <Link
          key={l}
          href={PAGE_PATH[l]}
          scroll={false}
          replace
          aria-current={l === lang ? "true" : undefined}
          className={`rounded-full px-3 py-1.5 transition-colors ${
            l === lang ? "bg-white text-unitar-blue" : "text-white/80 hover:text-white"
          }`}
        >
          {l === "ms" ? "BM" : "EN"}
        </Link>
      ))}
    </div>
  );
}

function SeatMeter({ lang, counts }: { lang: Lang; counts: SlotCounts }) {
  const t = COPY[lang].hero;
  const pct = Math.round((counts.booked / counts.totalSeats) * 100);
  // Only show "x% booked" once it reads as momentum; before that, the hard cap
  // itself is the scarcity.
  const showPct = counts.loaded && pct >= 15;
  return (
    <div className="flex max-w-md flex-col gap-2">
      <div className="flex items-center justify-between gap-3 text-[13px] font-semibold text-white/85">
        <span className="flex items-center gap-1.5">
          <Timer className="h-4 w-4 text-unitar-orange-light" aria-hidden="true" />
          {showPct ? t.seatsTaken(pct) : t.seatsLimited(counts.totalSeats)}
        </span>
        {showPct && <span className="text-white/70">{t.seatsLeft(counts.openSeats)}</span>}
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-white/15">
        <div
          className="h-full rounded-full bg-gradient-to-r from-unitar-orange-light to-unitar-orange transition-[width] duration-1000"
          style={{ width: `${showPct ? Math.max(pct, 4) : 8}%` }}
        />
      </div>
    </div>
  );
}

function Hero({
  lang,
  counts,
  heroRef
}: {
  lang: Lang;
  counts: SlotCounts;
  heroRef: React.RefObject<HTMLElement | null>;
}) {
  const t = COPY[lang].hero;
  const stats = COPY[lang].stats;
  const [daysToGo, setDaysToGo] = useState<number | null>(null);

  useEffect(() => {
    const d = Math.ceil((FIRST_SESSION - Date.now()) / 86_400_000);
    setDaysToGo(d > 0 ? d : null);
  }, []);

  return (
    <section ref={heroRef} className="px-3 pt-3 sm:px-5 lg:px-10 lg:pt-5">
      <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[26px] bg-unitar-blue sm:rounded-[34px]">
        {/* Soft light behind the copy */}
        <div aria-hidden="true" className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-unitar-blue-light blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-32 left-1/3 h-72 w-72 rounded-full bg-unitar-orange/20 blur-3xl" />

        <div className="relative grid lg:grid-cols-[1.35fr_0.65fr] xl:grid-cols-[1.2fr_0.8fr]">
          <div className="flex flex-col gap-5 p-6 pb-8 sm:gap-6 sm:p-12 lg:py-12">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 ring-1 ring-white/15">
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-[#4ADE80] opacity-75 motion-safe:animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-[#4ADE80]" />
                </span>
                <span className="text-[13px] font-bold text-white">
                  {t.badge} · <span className="text-unitar-orange-light">{t.dates}</span>
                </span>
              </span>
              <LanguageSwitch lang={lang} />
            </div>

            <h1 className="m-0 font-display text-[34px] font-bold leading-[1.05] tracking-tight text-white sm:text-[48px] lg:text-[50px] xl:text-[58px]">
              {t.titleStart}
              <span className="relative whitespace-normal text-unitar-orange-light">
                {t.titleHighlight}
              </span>
              {t.titleEnd}
            </h1>

            <p className="m-0 max-w-xl text-[15.5px] leading-relaxed text-white/85 sm:text-[18px]">
              {t.lead}
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <button type="button" onClick={() => scrollToId("tempah")} className={ctaClass}>
                <CalendarCheck className="h-5 w-5" aria-hidden="true" />
                {t.cta}
              </button>
              <button
                type="button"
                onClick={() => scrollToId("cara")}
                className="group inline-flex min-h-[52px] items-center justify-center gap-2 rounded-full px-5 text-[15px] font-semibold text-white/90 ring-1 ring-white/25 transition-colors hover:bg-white/10"
              >
                {t.secondary}
                <ChevronDown className="h-4 w-4 transition-transform group-hover:translate-y-0.5" aria-hidden="true" />
              </button>
            </div>

            <SeatMeter lang={lang} counts={counts} />

            <ul className="m-0 flex list-none flex-wrap gap-x-5 gap-y-2 p-0">
              {t.trust.map((item) => (
                <li key={item} className="flex items-center gap-1.5 text-[13px] font-semibold text-white/80">
                  <Check className="h-4 w-4 text-[#4ADE80]" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative order-first min-h-[240px] sm:min-h-[320px] lg:order-last lg:min-h-full">
            <Image
              src="/ptptn/hero-students.jpg"
              alt={t.photoAlt}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 520px"
              className="object-cover object-[60%_30%]"
            />
            <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-unitar-blue via-unitar-blue/10 to-transparent lg:bg-gradient-to-r lg:from-unitar-blue lg:via-unitar-blue/5" />

            {/* "Submitted" card — what success looks like */}
            <div className="absolute bottom-4 right-4 flex items-center gap-3 rounded-2xl bg-white/95 px-4 py-3 shadow-xl backdrop-blur motion-safe:animate-[ptptn-float_6s_ease-in-out_infinite] sm:bottom-6 sm:right-6">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-done text-white">
                <BadgeCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="m-0 text-[13.5px] font-bold text-sand-900">{t.floatTitle}</p>
                <p className="m-0 text-[12px] text-sand-700">{t.floatBody}</p>
              </div>
            </div>

            {daysToGo !== null && (
              <div className="absolute left-4 top-4 rounded-full bg-unitar-blue-dark/80 px-3.5 py-1.5 text-[12.5px] font-bold text-white backdrop-blur sm:left-6 sm:top-6">
                {t.startsIn(daysToGo)}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Proof strip */}
      <dl className="mx-auto mt-3 grid max-w-6xl grid-cols-3 gap-2 sm:mt-4 sm:gap-4">
        {stats.map((s) => (
          <div key={s.label} className="flex flex-col items-center rounded-2xl border border-sand-300 bg-white px-2 py-4 text-center sm:py-5">
            <dt className="order-2 mt-0.5 text-[11.5px] leading-snug text-sand-700 sm:text-[13px]">{s.label}</dt>
            <dd className="order-1 m-0 font-display text-[22px] font-bold text-unitar-blue sm:text-[30px]">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ------------------------------------------------------------- Sections */

function SectionHead({
  eyebrow,
  title,
  body,
  center
}: {
  eyebrow: string;
  title: string;
  body?: string;
  center?: boolean;
}) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="m-0 text-xs font-bold uppercase tracking-[0.1em] text-unitar-orange-ink">{eyebrow}</p>
      <h2 className="m-0 mt-2 font-display text-[26px] font-bold leading-tight tracking-tight text-sand-900 sm:text-[36px]">
        {title}
      </h2>
      {body && <p className="m-0 mt-3 text-[15px] leading-relaxed text-sand-800 sm:text-[16.5px]">{body}</p>}
    </div>
  );
}

function Problem({ lang }: { lang: Lang }) {
  const t = COPY[lang].problem;
  return (
    <section className="px-5 pt-14 lg:px-10 lg:pt-20">
      <div className="mx-auto max-w-6xl">
        <SectionHead eyebrow={t.eyebrow} title={t.title} body={t.body} />
        <ol className="m-0 mt-7 grid list-none gap-3 p-0 sm:gap-4 md:grid-cols-3">
          {t.mistakes.map((m, i) => (
            <li key={m.title} className="relative flex flex-col gap-2 overflow-hidden rounded-[20px] border border-[#F0D3D0] bg-[#FDF1EF] p-5 sm:p-6">
              <span aria-hidden="true" className="absolute -right-2 -top-4 font-display text-[88px] font-bold leading-none text-[#B3261E]/[0.07]">
                {i + 1}
              </span>
              <AlertTriangle className="h-5 w-5 text-[#B3261E]" aria-hidden="true" />
              <p className="m-0 font-display text-[16px] font-bold leading-snug text-sand-900">{m.title}</p>
              <p className="m-0 text-[13.5px] leading-relaxed text-[#7A4A45]">{m.detail}</p>
            </li>
          ))}
        </ol>
        <p className="m-0 mt-5 flex items-center gap-2 text-[14.5px] font-semibold text-done">
          <BadgeCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
          {t.footnote}
        </p>
      </div>
    </section>
  );
}

function Compare({ lang }: { lang: Lang }) {
  const t = COPY[lang].compare;
  return (
    <section className="px-5 pt-14 lg:px-10 lg:pt-20">
      <div className="mx-auto max-w-5xl">
        <h2 className="m-0 text-center font-display text-[24px] font-bold tracking-tight text-sand-900 sm:text-[32px]">
          {t.title}
        </h2>
        <div className="mt-7 grid gap-3 sm:gap-4 md:grid-cols-2">
          <div className="rounded-[22px] border border-sand-300 bg-sand-100/60 p-6 sm:p-7">
            <p className="m-0 font-display text-[17px] font-bold text-sand-700">{t.aloneTitle}</p>
            <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
              {t.alone.map((item) => (
                <li key={item} className="flex items-start gap-3 text-[14.5px] text-sand-800">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-sand-300">
                    <X className="h-3 w-3 text-sand-800" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative rounded-[22px] bg-unitar-blue p-6 text-white shadow-[0_24px_50px_-24px_rgba(14,74,115,0.8)] sm:p-7">
            <span className="absolute -top-3 right-5 rounded-full bg-unitar-orange px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
              RM0
            </span>
            <p className="m-0 font-display text-[17px] font-bold">{t.withTitle}</p>
            <ul className="m-0 mt-4 flex list-none flex-col gap-3 p-0">
              {t.with.map((item) => (
                <li key={item} className="flex items-start gap-3 text-[14.5px] font-semibold text-white/95">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#4ADE80]">
                    <Check className="h-3 w-3 text-unitar-blue-dark" aria-hidden="true" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

const VALUE_ICONS = [FileSearch, MonitorPlay, ListChecks, Send];

function Value({ lang }: { lang: Lang }) {
  const t = COPY[lang].value;
  return (
    <section className="px-5 pt-14 lg:px-10 lg:pt-20">
      <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1fr_1.25fr] lg:items-center">
        <div className="flex flex-col gap-6">
          <SectionHead eyebrow={t.eyebrow} title={t.title} />
          <div className="flex items-center gap-4 self-start rounded-[22px] border-2 border-dashed border-unitar-orange/50 bg-[#FFF8EE] px-6 py-4">
            <Wallet className="h-8 w-8 text-unitar-orange-ink" aria-hidden="true" />
            <div>
              <p className="m-0 text-[12px] font-bold uppercase tracking-[0.07em] text-unitar-orange-ink">{t.priceLabel}</p>
              <p className="m-0 font-display text-[34px] font-bold leading-none text-sand-900">{t.price}</p>
              <p className="m-0 mt-1 text-[12.5px] text-sand-700">{t.priceNote}</p>
            </div>
          </div>
        </div>
        <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 sm:gap-4">
          {t.items.map((item, i) => {
            const Icon = VALUE_ICONS[i];
            return (
              <li key={item.title} className="flex flex-col gap-2.5 rounded-[20px] border border-sand-300 bg-white p-5 sm:p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#EEF4F9]">
                  <Icon className="h-5 w-5 text-unitar-blue" aria-hidden="true" />
                </span>
                <p className="m-0 font-display text-[16px] font-bold text-sand-900">{item.title}</p>
                <p className="m-0 text-[13.5px] leading-relaxed text-sand-800">{item.body}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

const HOW_ICONS = [CalendarCheck, Laptop, BadgeCheck];

function How({ lang }: { lang: Lang }) {
  const t = COPY[lang].how;
  return (
    <section id="cara" className="scroll-mt-20 px-5 pt-14 lg:px-10 lg:pt-20">
      <div className="mx-auto max-w-6xl">
        <SectionHead eyebrow={t.eyebrow} title={t.title} center />
        <ol className="m-0 mt-8 grid list-none gap-3 p-0 sm:gap-4 lg:grid-cols-3">
          {t.steps.map((step, i) => {
            const Icon = HOW_ICONS[i];
            return (
              <li key={step.title} className="relative flex flex-col gap-3 rounded-[22px] border border-sand-300 bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-unitar-orange font-display text-[19px] font-bold text-white">
                    {i + 1}
                  </span>
                  <Icon className="h-6 w-6 text-unitar-blue/70" aria-hidden="true" />
                </div>
                <p className="m-0 font-display text-[17px] font-bold text-sand-900">{step.title}</p>
                <p className="m-0 text-[14px] leading-relaxed text-sand-800">{step.body}</p>
              </li>
            );
          })}
        </ol>
        <div className="relative mt-4 overflow-hidden rounded-[22px] sm:rounded-[28px]">
          <Image
            src="/ptptn/session-online.jpg"
            alt={t.photoAlt}
            width={1400}
            height={933}
            sizes="(max-width: 1152px) 100vw, 1152px"
            className="h-52 w-full object-cover md:h-72"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-unitar-blue-dark/90 via-unitar-blue-dark/30 to-transparent" />
          <p className="absolute inset-x-0 bottom-0 m-0 flex items-center gap-2 p-6 font-display text-lg font-bold text-white md:p-8 md:text-2xl">
            <Globe className="h-6 w-6 shrink-0 text-unitar-orange-light" aria-hidden="true" />
            {t.photoCaption}
          </p>
        </div>
      </div>
    </section>
  );
}

function Schedule({
  lang,
  counts,
  selected,
  onPick
}: {
  lang: Lang;
  counts: SlotCounts;
  selected: string;
  onPick: (date: string) => void;
}) {
  const t = COPY[lang].schedule;
  const weeks = [DAYS.slice(0, 5), DAYS.slice(5)];
  return (
    <section className="px-5 pt-14 lg:px-10 lg:pt-20">
      <div className="mx-auto max-w-6xl">
        <SectionHead eyebrow={t.eyebrow} title={t.title} body={t.body} />
        <div className="mt-7 flex flex-col gap-5">
          {weeks.map((week, w) => (
            <div key={w}>
              <p className="m-0 mb-2.5 text-[12px] font-bold uppercase tracking-[0.08em] text-sand-700">{t.week(w + 1)}</p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5 sm:gap-3">
                {week.map((day) => {
                  const s = counts.dayStats(day.date);
                  const pctLeft = s.capacity ? s.left / s.capacity : 0;
                  const almost = s.open && pctLeft <= 0.2;
                  const isSel = selected === day.date;
                  return (
                    <button
                      key={day.iso}
                      type="button"
                      disabled={!s.open}
                      onClick={() => onPick(day.date)}
                      className={`group flex flex-col gap-2 rounded-[18px] border-2 p-4 text-left transition-all ${
                        isSel
                          ? "border-unitar-blue bg-[#EEF4F9]"
                          : s.open
                          ? "border-sand-300 bg-white hover:-translate-y-0.5 hover:border-unitar-blue/60 hover:shadow-md"
                          : "cursor-not-allowed border-sand-200 bg-sand-100 opacity-70"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="m-0 text-[12px] font-bold uppercase text-sand-700">{weekdayShort(day, lang)}</p>
                          <p className="m-0 font-display text-[26px] font-bold leading-none text-sand-900">
                            {day.day} <span className="text-[14px] font-semibold text-sand-700">{monthShort(day, lang)}</span>
                          </p>
                        </div>
                        {almost && (
                          <span className="rounded-full bg-[#FDECEA] px-2 py-0.5 text-[10.5px] font-bold text-[#B3261E]">
                            {t.almostFull}
                          </span>
                        )}
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-sand-200">
                        <div
                          className={`h-full rounded-full ${almost ? "bg-[#D9534F]" : "bg-done"}`}
                          style={{ width: `${Math.round(pctLeft * 100)}%` }}
                        />
                      </div>
                      <p className="m-0 flex items-center justify-between text-[12.5px] font-semibold text-sand-800">
                        <span>{s.closed ? t.closed : s.left === 0 ? t.full : t.left(s.left)}</span>
                        {s.open && (
                          <ArrowRight className="h-4 w-4 text-unitar-blue opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
                        )}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <p className="m-0 mt-4 flex items-center gap-1.5 text-[13px] text-sand-700">
          <Clock className="h-4 w-4" aria-hidden="true" />
          {t.legend}
        </p>
      </div>
    </section>
  );
}

function Faq({ lang }: { lang: Lang }) {
  const t = COPY[lang].faq;
  return (
    <section className="px-5 pt-14 lg:px-10 lg:pt-20">
      <div className="mx-auto max-w-3xl">
        <SectionHead eyebrow={t.eyebrow} title={t.title} center />
        <Accordion type="single" collapsible className="mt-7 rounded-[22px] border border-sand-300 bg-white px-5 sm:px-7">
          {t.items.map((item, i) => (
            <AccordionItem key={item.q} value={`q${i}`} className={i === t.items.length - 1 ? "border-b-0" : "border-sand-300"}>
              <AccordionTrigger className="py-5 text-left font-display text-[15.5px] font-bold text-sand-900 hover:no-underline sm:text-[16.5px]">
                {item.q}
              </AccordionTrigger>
              <AccordionContent className="text-[14.5px] leading-relaxed text-sand-800">{item.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}

function FinalCta({ lang, counts, hidden }: { lang: Lang; counts: SlotCounts; hidden: boolean }) {
  const t = COPY[lang].final;
  if (hidden || counts.allFull) return null;
  return (
    <section className="px-3 pt-14 sm:px-5 lg:px-10 lg:pt-20">
      <div className="relative mx-auto flex max-w-6xl flex-col items-center gap-5 overflow-hidden rounded-[26px] bg-unitar-blue px-6 py-12 text-center sm:rounded-[34px] sm:py-16">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-unitar-orange/25 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-unitar-blue-light blur-3xl" />
        <h2 className="relative m-0 max-w-2xl font-display text-[26px] font-bold leading-tight tracking-tight text-white sm:text-[38px]">
          {t.title}
        </h2>
        <p className="relative m-0 max-w-xl text-[15px] leading-relaxed text-white/80 sm:text-[16.5px]">{t.body}</p>
        <button type="button" onClick={() => scrollToId("tempah")} className={`relative ${ctaClass}`}>
          <CalendarCheck className="h-5 w-5" aria-hidden="true" />
          {t.cta}
        </button>
        <div className="relative flex gap-1.5" aria-hidden="true">
          {DAYS.map((d) => {
            const s = counts.dayStats(d.date);
            return (
              <span
                key={d.iso}
                title={`${weekdayShort(d, lang)} ${d.day}`}
                className={`h-2 w-6 rounded-full ${s.open ? "bg-[#4ADE80]" : "bg-white/20"}`}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
