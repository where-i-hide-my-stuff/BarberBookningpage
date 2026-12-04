import { BookingFlow } from "@/features/booking";
import { useMe } from "@/entities/user";

export function BookingPage() {
  const me = useMe();

  return (
    <div className="mx-auto max-w-3xl py-6">
      <h1 className="font-display text-3xl font-bold">Book Your Visit</h1>
      <div className="mt-6">
        {me.isPending ? (
          <p className="text-muted-foreground">Loading…</p>
        ) : (
          <BookingFlow user={me.data ? { fullName: me.data.fullName } : null} />
        )}
      </div>
    </div>
  );
}
