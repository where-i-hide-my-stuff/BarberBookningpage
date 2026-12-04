// All user-facing dates, times and prices go through Intl so they follow the visitor's locale.

const price = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

export const formatPrice = (amount: number) => price.format(amount);

export const formatTime = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat(undefined, { timeZone, hour: "numeric", minute: "2-digit" }).format(new Date(iso));

export const formatLongDate = (iso: string, timeZone: string) =>
  new Intl.DateTimeFormat(undefined, { timeZone, weekday: "long", day: "numeric", month: "long" }).format(
    new Date(iso),
  );

/** "YYYY-MM-DD" (a calendar date, no timezone) to a short chip label. */
export function formatDayChip(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short" }).format(
    new Date(y, m - 1, d),
  );
}
