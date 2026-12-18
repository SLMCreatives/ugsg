"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  DAYS,
  SLOTS,
  TOTAL_SEATS,
  isSlotBookable,
  slotKey,
  type Slot
} from "@/lib/slots";

/**
 * Live seat counts for the January 2027 sessions, read once from /api/slots
 * and shared by the hero meter, the schedule and the booking form.
 */
export function useSlotCounts() {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loaded, setLoaded] = useState(false);
  // Today's date decides which days are still bookable. Read after mount so the
  // server render and the first client render agree.
  const [now, setNow] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    try {
      const r = await fetch("/api/slots", { cache: "no-store" });
      setCounts(await r.json());
    } catch {
      // Keep whatever we had; the server re-checks capacity on submit anyway.
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    setNow(new Date());
    refresh();
  }, [refresh]);

  return useMemo(() => {
    const bookable = (date: string) => (now ? isSlotBookable(date, now) : true);

    const remaining = (slot: Slot) =>
      Math.max(0, slot.slots - (counts[slotKey(slot.date, slot.time)] || 0));

    const dayStats = (date: string) => {
      const daySlots = SLOTS.filter((s) => s.date === date);
      const capacity = daySlots.reduce((n, s) => n + s.slots, 0);
      const left = daySlots.reduce((n, s) => n + remaining(s), 0);
      return { capacity, left, open: bookable(date) && left > 0, closed: !bookable(date) };
    };

    const booked = SLOTS.reduce(
      (n, s) => n + Math.min(s.slots, counts[slotKey(s.date, s.time)] || 0),
      0
    );
    const openSeats = SLOTS.filter((s) => bookable(s.date)).reduce(
      (n, s) => n + remaining(s),
      0
    );

    return {
      loaded,
      now,
      refresh,
      remaining,
      dayStats,
      bookable,
      booked,
      totalSeats: TOTAL_SEATS,
      openSeats,
      allFull: loaded && now !== null && openSeats === 0,
      days: DAYS
    };
  }, [counts, loaded, now, refresh]);
}

export type SlotCounts = ReturnType<typeof useSlotCounts>;
