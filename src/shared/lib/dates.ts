const pad = (n: number) => String(n).padStart(2, "0");

const toDateString = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export const todayString = () => toDateString(new Date());

/** The next `count` calendar days, starting today, as "YYYY-MM-DD". */
export function nextDays(count: number): string[] {
  const now = new Date();
  return Array.from({ length: count }, (_, i) =>
    toDateString(new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)),
  );
}

export const isDateString = (value: string) => /^\d{4}-\d{2}-\d{2}$/.test(value);

/** Add (or subtract) whole days from a "YYYY-MM-DD" calendar date. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return toDateString(new Date(y, m - 1, d + days));
}
