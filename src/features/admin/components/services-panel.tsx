import { useState } from "react";
import { formatPrice } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { useAdminServices } from "../queries";
import { ServiceForm } from "./service-form";

export function ServicesPanel() {
  const services = useAdminServices();
  const [editing, setEditing] = useState<number | "new" | null>(null);

  return (
    <section aria-labelledby="services-admin-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="services-admin-heading" className="font-display text-2xl font-semibold">
          Services
        </h2>
        {editing !== "new" && (
          <Button size="sm" onClick={() => setEditing("new")}>
            Add Service
          </Button>
        )}
      </div>

      {editing === "new" && (
        <Card className="mt-4">
          <h3 className="mb-4 font-display text-xl font-semibold">New Service</h3>
          <ServiceForm onDone={() => setEditing(null)} />
        </Card>
      )}

      <div className="mt-6" aria-live="polite">
        {services.isPending ? (
          <p className="text-muted-foreground">Loading services…</p>
        ) : services.isError ? (
          <p role="alert" className="text-destructive">Couldn&rsquo;t load services. Refresh the page to try again.</p>
        ) : services.data.length === 0 ? (
          <p className="text-muted-foreground">No services yet. Add your first one.</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {services.data.map((s) => (
              <li key={s.id} className="min-w-0">
                <Card>
                  {editing === s.id ? (
                    <ServiceForm service={s} onDone={() => setEditing(null)} />
                  ) : (
                    <>
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="min-w-0 break-words font-display text-xl font-semibold">{s.name}</p>
                        <span className={cn("rounded-md border px-2 py-0.5 text-xs font-medium uppercase tracking-[0.1em]", s.isActive ? "border-success/60 text-success" : "border-input text-muted-foreground")}>
                          {s.isActive ? "Visible" : "Hidden"}
                        </span>
                      </div>
                      {s.description && <p className="mt-1 text-sm text-muted-foreground">{s.description}</p>}
                      <p className="mt-2 text-sm tabular-nums">
                        <span className="font-semibold text-primary">{formatPrice(s.price)}</span>
                        <span className="text-muted-foreground"> &middot; {s.durationMinutes}&nbsp;min</span>
                      </p>
                      <Button variant="outline" size="sm" className="mt-4" onClick={() => setEditing(s.id)}>
                        Edit
                      </Button>
                    </>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
