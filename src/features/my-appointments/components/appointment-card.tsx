import { useState } from "react";
import { ApiError } from "@/shared/api/http";
import { formatLongDate, formatPrice, formatTime } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { useCancelAppointment } from "../queries";
import type { MyAppointment } from "../schemas";

const STATUS_LABEL: Record<MyAppointment["status"], string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  completed: "Completed",
  cancelled: "Cancelled",
};

type Props = { appointment: MyAppointment; timezone: string; canCancel: boolean };

export function AppointmentCard({ appointment: a, timezone, canCancel }: Props) {
  // Cancelling is destructive, so it takes two deliberate clicks.
  const [confirming, setConfirming] = useState(false);
  const cancel = useCancelAppointment();

  const error =
    cancel.error instanceof ApiError
      ? cancel.error.message
      : cancel.error
        ? "Couldn’t cancel. Check your connection and try again."
        : null;

  return (
    <Card className="min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 break-words font-display text-xl font-semibold">{a.serviceName}</p>
        <span
          className={cn(
            "shrink-0 rounded-md border px-2 py-0.5 text-xs font-medium uppercase tracking-[0.1em]",
            a.status === "cancelled" ? "border-destructive/60 text-destructive" : "border-success/60 text-success",
            a.status === "pending" && "border-input text-muted-foreground",
          )}
        >
          {STATUS_LABEL[a.status]}
        </span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">with {a.barberName}</p>
      <p className="mt-2">
        {formatLongDate(a.startsAt, timezone)} at {formatTime(a.startsAt, timezone)}
      </p>
      <p className="mt-1 text-sm font-semibold tabular-nums text-primary">{formatPrice(a.price)}</p>

      {canCancel && (
        <div className="mt-4" aria-live="polite">
          {error && (
            <p role="alert" className="mb-3 text-sm text-destructive">
              {error}
            </p>
          )}
          {!confirming ? (
            <Button variant="outline" size="sm" onClick={() => setConfirming(true)}>
              Cancel Appointment
            </Button>
          ) : (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm">Cancel this appointment?</span>
              <Button
                variant="destructive"
                size="sm"
                disabled={cancel.isPending}
                onClick={() => cancel.mutate(a.id, { onError: () => setConfirming(false) })}
              >
                {cancel.isPending ? "Cancelling…" : "Yes, Cancel It"}
              </Button>
              <Button variant="ghost" size="sm" disabled={cancel.isPending} onClick={() => setConfirming(false)}>
                Keep It
              </Button>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
