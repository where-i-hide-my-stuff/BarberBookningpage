import { describe, expect, it } from "vitest";
import { addDays, computeSlots, localDateOf, weekdayOf, zonedToUtc } from "./slots";

const TZ = "Asia/Beirut";
const long = new Date("2026-01-01T00:00:00Z"); // far in the past of the test dates

describe("zonedToUtc", () => {
  it("handles winter time (UTC+2)", () => {
    expect(zonedToUtc("2026-12-07", "10:00", TZ).toISOString()).toBe("2026-12-07T08:00:00.000Z");
  });
  it("handles summer time (UTC+3)", () => {
    expect(zonedToUtc("2026-07-01", "10:00", TZ).toISOString()).toBe("2026-07-01T07:00:00.000Z");
  });
});

describe("date helpers", () => {
  it("finds the local date across midnight", () => {
    expect(localDateOf(new Date("2026-12-07T22:30:00Z"), TZ)).toBe("2026-12-08");
  });
  it("finds the weekday", () => {
    expect(weekdayOf("2026-12-07")).toBe(1); // Monday
  });
  it("adds days across a month end", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("computeSlots", () => {
  const base = {
    date: "2026-12-07",
    windows: [{ start: "10:00", end: "12:00" }],
    durationMin: 30,
    busy: [],
    tz: TZ,
    now: long,
  };

  it("creates back-to-back slots inside the window", () => {
    expect(computeSlots(base)).toHaveLength(4);
  });

  it("never lets a service run past closing time", () => {
    const slots = computeSlots({ ...base, durationMin: 50 });
    expect(slots).toHaveLength(3);
    expect(slots.at(-1)!.endsAt).toBe("2026-12-07T09:50:00.000Z");
  });

  it("removes slots that overlap an existing appointment", () => {
    const busy = [{ start: zonedToUtc("2026-12-07", "10:30", TZ), end: zonedToUtc("2026-12-07", "11:00", TZ) }];
    const starts = computeSlots({ ...base, busy }).map((s) => s.startsAt);
    expect(starts).toHaveLength(3);
    expect(starts).not.toContain("2026-12-07T08:30:00.000Z");
  });

  it("removes slots that are already in the past", () => {
    const now = zonedToUtc("2026-12-07", "10:15", TZ);
    const starts = computeSlots({ ...base, now }).map((s) => s.startsAt);
    expect(starts).not.toContain("2026-12-07T08:00:00.000Z");
    expect(starts).toContain("2026-12-07T08:30:00.000Z");
  });

  it("returns nothing on a day without working hours", () => {
    expect(computeSlots({ ...base, windows: [] })).toEqual([]);
  });
});
