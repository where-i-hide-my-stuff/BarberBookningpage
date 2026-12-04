// Pure time-slot logic. No database, no I/O, easy to test.

export type Interval = { start: Date; end: Date };
export type Window = { start: string; end: string }; // "HH:MM"
export type Slot = { startsAt: string; endsAt: string };

function tzOffsetMs(utcMs: number, tz: string): number {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    })
      .formatToParts(new Date(utcMs))
      .map((p) => [p.type, p.value]),
  );
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
    Number(parts.second),
  );
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

/** Convert a wall-clock time in `tz` ("2026-12-07", "10:00") to a UTC Date. */
export function zonedToUtc(date: string, time: string, tz: string): Date {
  const [y, m, d] = date.split("-").map(Number);
  const [hh, mm] = time.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  const off1 = tzOffsetMs(guess, tz);
  let utc = guess - off1;
  const off2 = tzOffsetMs(utc, tz);
  if (off2 !== off1) utc = guess - off2;
  return new Date(utc);
}

/** The calendar date ("YYYY-MM-DD") of an instant as seen in `tz`. */
export function localDateOf(instant: Date, tz: string): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: tz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

/** Weekday of a calendar date: 0 = Sunday ... 6 = Saturday. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

export type SlotInput = {
  date: string; // "YYYY-MM-DD" in the shop timezone
  windows: Window[]; // the barber's working hours for that weekday
  durationMin: number;
  busy: Interval[]; // existing non-cancelled appointments
  tz: string;
  now?: Date;
  stepMin?: number;
};

export function computeSlots(input: SlotInput): Slot[] {
  const { date, windows, durationMin, busy, tz } = input;
  const now = input.now ?? new Date();
  const stepMs = (input.stepMin ?? 30) * 60_000;
  const durMs = durationMin * 60_000;
  const slots: Slot[] = [];

  for (const w of windows) {
    const winStart = zonedToUtc(date, w.start, tz).getTime();
    const winEnd = zonedToUtc(date, w.end, tz).getTime();
    for (let t = winStart; t + durMs <= winEnd; t += stepMs) {
      const end = t + durMs;
      if (t <= now.getTime()) continue;
      const clash = busy.some(
        (b) => t < b.end.getTime() && end > b.start.getTime(),
      );
      if (clash) continue;
      slots.push({
        startsAt: new Date(t).toISOString(),
        endsAt: new Date(end).toISOString(),
      });
    }
  }
  return slots;
}
