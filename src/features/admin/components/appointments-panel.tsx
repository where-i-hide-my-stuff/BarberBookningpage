import { useQueryState } from "nuqs";
import { dateParam } from "@/shared/lib/date-param";
import { addDays, todayString } from "@/shared/lib/dates";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { useDay } from "../queries";
import { AppointmentRow } from "./appointment-row";

export function AppointmentsPanel() {
  const [date, setDate] = useQueryState("date", dateParam);
  const day = useDay(date);
  const active = day.data?.appointments.filter((a) => a.status !== "cancelled").length ?? 0;

  return (
    <section aria-labelledby="appointments-heading">
      <h2 id="appointments-heading" className="font-display text-2xl font-semibold">
        Appointments
      </h2>

      <div className="mt-4 flex flex-wrap items-end gap-2">
        <div className="space-y-2">
          <label htmlFor="day" className="block text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
            Date
          </label>
          <Input id="day" type="date" value={date} onChange={(e) => e.target.value && void setDate(e.target.value)} className="w-auto" />
        </div>
        <Button variant="outline" size="sm" className="h-11" onClick={() => void setDate(addDays(date, -1))}>
          <span aria-hidden="true">&larr;</span> Previous Day
        </Button>
        <Button variant="outline" size="sm" className="h-11" onClick={() => void setDate(addDays(date, 1))}>
          Next Day <span aria-hidden="true">&rarr;</span>
        </Button>
        <Button variant="ghost" size="sm" className="h-11" disabled={date === todayString()} onClick={() => void setDate(null)}>
          Today
        </Button>
      </div>

      <div className="mt-6" aria-live="polite">
        {day.isPending ? (
          <p className="text-muted-foreground">Loading appointments…</p>
        ) : day.isError ? (
          <p role="alert" className="text-destructive">
            Couldn&rsquo;t load appointments. Refresh the page to try again.
          </p>
        ) : day.data.appointments.length === 0 ? (
          <p className="text-muted-foreground">No appointments on this day.</p>
        ) : (
          <>
            <p className="mb-4 text-sm tabular-nums text-muted-foreground">
              {active} active, {day.data.appointments.length - active} cancelled
            </p>
            <ul className="grid gap-4 md:grid-cols-2">
              {day.data.appointments.map((a) => (
                <li key={a.id} className="min-w-0">
                  <AppointmentRow appointment={a} timezone={day.data.timezone} />
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}
