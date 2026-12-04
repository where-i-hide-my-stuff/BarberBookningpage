import type { UseQueryResult } from "@tanstack/react-query";
import { formatDayChip, formatTime } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { nextDays } from "@/shared/lib/dates";
import type { SlotsResponse } from "../schemas";

type Props = {
  summary: string;
  date: string;
  slots: UseQueryResult<SlotsResponse>;
  onDateChange: (date: string) => void;
  onSelect: (startsAt: string) => void;
  onBack: () => void;
};

export function TimeStep({ summary, date, slots, onDateChange, onSelect, onBack }: Props) {
  const timezone = slots.data?.timezone ?? "Asia/Beirut";

  return (
    <section aria-labelledby="step-time">
      <h2 id="step-time" className="font-display text-2xl font-semibold">
        Pick a Date &amp; Time
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">{summary}</p>

      <div className="mt-5 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Choose a date">
        {nextDays(14).map((d) => (
          <button
            key={d}
            type="button"
            onClick={() => onDateChange(d)}
            aria-pressed={d === date}
            className={cn(
              "shrink-0 touch-manipulation rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              d === date
                ? "border-primary bg-primary text-primary-foreground"
                : "border-input hover:border-primary/60",
            )}
          >
            {formatDayChip(d)}
          </button>
        ))}
      </div>

      <div className="mt-6 min-h-24" aria-live="polite">
        {slots.isPending ? (
          <p className="text-muted-foreground">Loading times…</p>
        ) : slots.isError ? (
          <p role="alert" className="text-destructive">
            Couldn&rsquo;t load times. Check your connection, then pick the date again.
          </p>
        ) : slots.data.slots.length === 0 ? (
          <p className="text-muted-foreground">No free times on this day. Try another date.</p>
        ) : (
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {slots.data.slots.map((s) => (
              <li key={s.startsAt}>
                <button
                  type="button"
                  onClick={() => onSelect(s.startsAt)}
                  className="w-full touch-manipulation rounded-md border border-input py-2 text-sm tabular-nums transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {formatTime(s.startsAt, timezone)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Button variant="ghost" size="sm" className="mt-6 px-0" onClick={onBack}>
        <span aria-hidden="true">&larr;</span> Change Barber
      </Button>
    </section>
  );
}
