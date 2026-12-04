import { useState } from "react";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { useAdminBarbers, useAdminServices } from "../queries";
import { BarberForm } from "./barber-form";

const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function BarbersPanel() {
  const barbers = useAdminBarbers();
  const services = useAdminServices();
  const [editing, setEditing] = useState<number | "new" | null>(null);

  const loading = barbers.isPending || services.isPending;
  const failed = barbers.isError || services.isError;

  return (
    <section aria-labelledby="barbers-admin-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="barbers-admin-heading" className="font-display text-2xl font-semibold">
          Barbers
        </h2>
        {editing !== "new" && services.data && (
          <Button size="sm" onClick={() => setEditing("new")}>
            Add Barber
          </Button>
        )}
      </div>

      {editing === "new" && services.data && (
        <Card className="mt-4">
          <h3 className="mb-4 font-display text-xl font-semibold">New Barber</h3>
          <BarberForm services={services.data} onDone={() => setEditing(null)} />
        </Card>
      )}

      <div className="mt-6" aria-live="polite">
        {loading ? (
          <p className="text-muted-foreground">Loading barbers…</p>
        ) : failed ? (
          <p role="alert" className="text-destructive">Couldn&rsquo;t load barbers. Refresh the page to try again.</p>
        ) : barbers.data.length === 0 ? (
          <p className="text-muted-foreground">No barbers yet. Add your first one.</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {barbers.data.map((b) => {
              const days = [...new Set(b.workingHours.map((h) => h.dayOfWeek))].sort((x, y) => ((x + 6) % 7) - ((y + 6) % 7));
              const names = b.serviceIds
                .map((id) => services.data.find((s) => s.id === id)?.name)
                .filter(Boolean)
                .join(", ");
              return (
                <li key={b.id} className="min-w-0 md:[&:has(form)]:col-span-2">
                  <Card>
                    {editing === b.id ? (
                      <BarberForm barber={b} services={services.data} onDone={() => setEditing(null)} />
                    ) : (
                      <>
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <p className="min-w-0 break-words font-display text-xl font-semibold">{b.name}</p>
                          <span className={cn("rounded-md border px-2 py-0.5 text-xs font-medium uppercase tracking-[0.1em]", b.isActive ? "border-success/60 text-success" : "border-input text-muted-foreground")}>
                            {b.isActive ? "Bookable" : "Hidden"}
                          </span>
                        </div>
                        {b.bio && <p className="mt-1 text-sm text-muted-foreground">{b.bio}</p>}
                        <p className="mt-2 text-sm">
                          <span className="text-muted-foreground">Services: </span>
                          {names || "None yet"}
                        </p>
                        <p className="mt-1 text-sm">
                          <span className="text-muted-foreground">Works: </span>
                          {days.length ? days.map((d) => DAY_SHORT[d]).join(", ") : "No hours set"}
                        </p>
                        <Button variant="outline" size="sm" className="mt-4" onClick={() => setEditing(b.id)}>
                          Edit
                        </Button>
                      </>
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
