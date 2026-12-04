import { Link } from "@/shared/lib/router";
import { Button } from "@/shared/ui/button";
import { useMyAppointments } from "../queries";
import { AppointmentCard } from "./appointment-card";

export function AppointmentsList() {
  const { data, isPending, isError } = useMyAppointments();

  if (isPending) return <p className="text-muted-foreground">Loading your appointments…</p>;
  if (isError) {
    return (
      <p role="alert" className="text-destructive">
        Couldn&rsquo;t load your appointments. Refresh the page to try again.
      </p>
    );
  }

  if (data.appointments.length === 0) {
    return (
      <div>
        <p className="text-muted-foreground">You have no appointments yet.</p>
        <Button asChild className="mt-6">
          <Link href="/book">Book Your First Visit</Link>
        </Button>
      </div>
    );
  }

  const now = Date.now();
  const isUpcoming = (a: (typeof data.appointments)[number]) =>
    (a.status === "confirmed" || a.status === "pending") && new Date(a.startsAt).getTime() > now;
  const upcoming = data.appointments.filter(isUpcoming).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const history = data.appointments.filter((a) => !isUpcoming(a));

  return (
    <div className="space-y-10">
      <section aria-labelledby="upcoming-heading">
        <h2 id="upcoming-heading" className="font-display text-2xl font-semibold">
          Upcoming
        </h2>
        {upcoming.length === 0 ? (
          <div className="mt-4">
            <p className="text-muted-foreground">Nothing booked right now.</p>
            <Button asChild className="mt-4" variant="outline">
              <Link href="/book">Book a Visit</Link>
            </Button>
          </div>
        ) : (
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {upcoming.map((a) => (
              <li key={a.id} className="min-w-0">
                <AppointmentCard appointment={a} timezone={data.timezone} canCancel />
              </li>
            ))}
          </ul>
        )}
      </section>

      {history.length > 0 && (
        <section aria-labelledby="history-heading">
          <h2 id="history-heading" className="font-display text-2xl font-semibold">
            Past &amp; Cancelled
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {history.map((a) => (
              <li key={a.id} className="min-w-0">
                <AppointmentCard appointment={a} timezone={data.timezone} canCancel={false} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
