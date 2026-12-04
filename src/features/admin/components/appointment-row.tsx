import { useState } from "react";
import { ApiError } from "@/shared/api/http";
import { formatTime } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { useSetAppointmentStatus } from "../queries";
import type { AdminAppointment } from "../schemas";

const LABEL = { pending: "Pending", confirmed: "Confirmed", completed: "Completed", cancelled: "Cancelled" } as const;

export function AppointmentRow({ appointment: a, timezone }: { appointment: AdminAppointment; timezone: string }) {
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const mutation = useSetAppointmentStatus();

  const error =
    mutation.error instanceof ApiError
      ? mutation.error.message
      : mutation.error
        ? "That didn’t save. Check your connection and try again."
        : null;
  const set = (status: "confirmed" | "completed" | "cancelled") =>
    mutation.mutate({ id: a.id, status }, { onSettled: () => setConfirmingCancel(false) });

  const open = a.status === "pending" || a.status === "confirmed";

  return (
    <Card className="min-w-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="font-display text-xl font-semibold tabular-nums">
          {formatTime(a.startsAt, timezone)}
          <span className="text-muted-foreground"> &ndash; {formatTime(a.endsAt, timezone)}</span>
        </p>
        <span
          className={cn(
            "rounded-md border px-2 py-0.5 text-xs font-medium uppercase tracking-[0.1em]",
            a.status === "cancelled" && "border-destructive/60 text-destructive",
            a.status === "completed" && "border-input text-muted-foreground",
            open && "border-success/60 text-success",
          )}
        >
          {LABEL[a.status]}
        </span>
      </div>

      <p className="mt-1">
        {a.serviceName} <span className="text-muted-foreground">with {a.barberName}</span>
      </p>
      <p className="mt-2 break-words text-sm">
        <span className="font-medium">{a.customerName}</span>{" "}
        <span className="text-muted-foreground">({a.hasAccount ? "Account" : "Guest"})</span>
        {a.customerPhone && (
          <>
            {" "}
            &middot;{" "}
            <a href={`tel:${a.customerPhone.replace(/\s/g, "")}`} className="text-primary underline underline-offset-4">
              {a.customerPhone}
            </a>
          </>
        )}
      </p>
      {a.notes && <p className="mt-1 text-sm text-muted-foreground">Note: {a.notes}</p>}

      <div className="mt-4" aria-live="polite">
        {error && (
          <p role="alert" className="mb-3 text-sm text-destructive">
            {error}
          </p>
        )}
        {open &&
          (confirmingCancel ? (
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-sm">Cancel this booking?</span>
              <Button variant="destructive" size="sm" disabled={mutation.isPending} onClick={() => set("cancelled")}>
                {mutation.isPending ? "Cancelling…" : "Yes, Cancel It"}
              </Button>
              <Button variant="ghost" size="sm" disabled={mutation.isPending} onClick={() => setConfirmingCancel(false)}>
                Keep It
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" disabled={mutation.isPending} onClick={() => set("completed")}>
                Mark Completed
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setConfirmingCancel(true)}>
                Cancel Booking
              </Button>
            </div>
          ))}
        {a.status === "cancelled" && (
          <Button variant="outline" size="sm" disabled={mutation.isPending} onClick={() => set("confirmed")}>
            {mutation.isPending ? "Restoring…" : "Restore Booking"}
          </Button>
        )}
      </div>
    </Card>
  );
}
