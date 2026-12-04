import { AppointmentsList } from "@/features/my-appointments";
import { useMe } from "@/entities/user";
import { Link } from "@/shared/lib/router";
import { Button } from "@/shared/ui/button";

export function AppointmentsPage() {
  const me = useMe();

  return (
    <div className="mx-auto max-w-3xl py-6">
      <h1 className="font-display text-3xl font-bold">My Appointments</h1>
      <div className="mt-8">
        {me.isPending ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : !me.data ? (
          <div>
            <p className="text-muted-foreground">Log in to see and manage your appointments.</p>
            <Button asChild className="mt-6">
              <Link href={`/login?next=${encodeURIComponent("/appointments")}`}>Log In</Link>
            </Button>
          </div>
        ) : (
          <AppointmentsList />
        )}
      </div>
    </div>
  );
}
