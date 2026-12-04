import { formatLongDate, formatTime } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";

type Props = {
  name: string;
  serviceName: string;
  barberName: string;
  startsAt: string;
  timezone: string;
  reference: number;
  onReset: () => void;
};

export function SuccessCard({ name, serviceName, barberName, startsAt, timezone, reference, onReset }: Props) {
  return (
    <section role="status" className="rounded-lg border border-success/50 bg-card p-8">
      <p className="text-xs font-medium uppercase tracking-[0.25em] text-success">Booked</p>
      <h2 className="mt-3 font-display text-3xl font-bold">See you soon, {name}.</h2>
      <p className="mt-4 text-muted-foreground">
        {serviceName} with {barberName}
      </p>
      <p className="mt-1 text-lg">
        {formatLongDate(startsAt, timezone)} at {formatTime(startsAt, timezone)}
      </p>
      <p className="mt-1 text-sm tabular-nums text-muted-foreground">Booking reference #{reference}</p>
      <Button variant="outline" className="mt-8" onClick={onReset}>
        Book Another Appointment
      </Button>
    </section>
  );
}
