export interface Slot {
  /** e.g. "Monday, 4 January 2027" — also the value stored in the sheet. */
  date: string;
  /** e.g. "10:00 - 10:30 am" — also the value stored in the sheet. */
  time: string;
  /** Start of the slot, minutes from midnight (Malaysia time). */
  start: number;
  /** Students who can book this slot. */
  slots: number;
}

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/**
 * PTPTN 1-to-1 handholding, January 2027.
 *
 * 10:00 am - 12:30 pm and 2:00 - 5:00 pm in 30-minute slots, lunch in between.
 * Weekdays only, 4 - 15 January 2027.
 *
 * Seats per slot follow the staffing plan:
 *   - Monday 4 Jan (first day): 3 per slot
 *   - every other day: 4 per slot
 *   - Fridays, 2:00 - 2:30 pm: 1 (Friday prayers)
 * That is 423 seats in all.
 */
export const SLOT_MINUTES = 30;
const WINDOWS: [number, number][] = [
  [10 * 60, 12 * 60 + 30],
  [14 * 60, 17 * 60],
];
const FIRST_DAY = Date.UTC(2027, 0, 4); // Monday 4 January 2027
const LAST_DAY = Date.UTC(2027, 0, 15); // Friday 15 January 2027
const FIRST_DAY_CAPACITY = 3;
const CAPACITY = 4;
const FRIDAY_PRAYER_START = 14 * 60;
const FRIDAY_PRAYER_CAPACITY = 1;

/** The afternoon session starts here — used to split morning/afternoon in the UI. */
export const AFTERNOON_START = 14 * 60;

function formatClock(minutes: number) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return {
    clock: `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, "0")}`,
    meridiem: h < 12 ? "am" : "pm",
  };
}

// e.g. "11:00 - 11:30 am", "11:30 am - 12:00 pm"
function formatRange(start: number) {
  const a = formatClock(start);
  const b = formatClock(start + SLOT_MINUTES);
  return a.meridiem === b.meridiem
    ? `${a.clock} - ${b.clock} ${b.meridiem}`
    : `${a.clock} ${a.meridiem} - ${b.clock} ${b.meridiem}`;
}

export interface SessionDay {
  /** e.g. "Monday, 4 January 2027" */
  date: string;
  /** 2027-01-04 */
  iso: string;
  weekday: number;
  day: number;
  month: number;
  year: number;
}

function buildDays(): SessionDay[] {
  const days: SessionDay[] = [];
  for (let t = FIRST_DAY; t <= LAST_DAY; t += 24 * 60 * 60 * 1000) {
    const d = new Date(t);
    const weekday = d.getUTCDay();
    if (weekday === 0 || weekday === 6) continue;
    days.push({
      date: `${WEEKDAYS[weekday]}, ${d.getUTCDate()} ${MONTH_NAMES[d.getUTCMonth()]} ${d.getUTCFullYear()}`,
      iso: d.toISOString().slice(0, 10),
      weekday,
      day: d.getUTCDate(),
      month: d.getUTCMonth(),
      year: d.getUTCFullYear(),
    });
  }
  return days;
}

export const DAYS: SessionDay[] = buildDays();

function buildSlots(): Slot[] {
  const slots: Slot[] = [];
  DAYS.forEach((day, index) => {
    for (const [from, to] of WINDOWS) {
      for (let start = from; start + SLOT_MINUTES <= to; start += SLOT_MINUTES) {
        let capacity = index === 0 ? FIRST_DAY_CAPACITY : CAPACITY;
        if (day.weekday === 5 && start === FRIDAY_PRAYER_START) capacity = FRIDAY_PRAYER_CAPACITY;
        slots.push({ date: day.date, time: formatRange(start), start, slots: capacity });
      }
    }
  });
  return slots;
}

export const SLOTS: Slot[] = buildSlots();

export const TOTAL_SEATS = SLOTS.reduce((sum, s) => sum + s.slots, 0);

export function slotKey(date: string, time: string) {
  return `${date}__${time}`;
}

// Calendar day as a sortable number (e.g. 20270104), always in Malaysia time
// so the server (UTC) and the student's browser agree on what "today" is.
function malaysiaDayKey(now: Date): number {
  const myt = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  return myt.getUTCFullYear() * 10000 + (myt.getUTCMonth() + 1) * 100 + myt.getUTCDate();
}

function slotDayKey(date: string): number {
  // date: "Monday, 4 January 2027"
  const [, day, month, year] = date.replace(",", "").split(" ");
  return parseInt(year, 10) * 10000 + (MONTH_NAMES.indexOf(month) + 1) * 100 + parseInt(day, 10);
}

// Slots must be booked at least one day ahead: anything today or earlier is closed.
export function isSlotBookable(date: string, now: Date = new Date()): boolean {
  return slotDayKey(date) > malaysiaDayKey(now);
}
