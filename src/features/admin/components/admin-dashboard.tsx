import { parseAsStringLiteral, useQueryState } from "nuqs";
import { cn } from "@/shared/lib/utils";
import { AppointmentsPanel } from "./appointments-panel";
import { BarbersPanel } from "./barbers-panel";
import { ServicesPanel } from "./services-panel";

const TABS = ["appointments", "services", "barbers"] as const;
const LABELS = { appointments: "Appointments", services: "Services", barbers: "Barbers" } as const;

export function AdminDashboard() {
  const [tab, setTab] = useQueryState("tab", parseAsStringLiteral(TABS).withDefault("appointments").withOptions({ history: "replace" }));

  return (
    <div>
      <nav aria-label="Admin sections" className="flex flex-wrap gap-2 border-b border-border pb-4">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => void setTab(t)}
            aria-current={t === tab ? "page" : undefined}
            className={cn(
              "h-10 touch-manipulation rounded-md border px-4 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              t === tab ? "border-primary bg-primary text-primary-foreground" : "border-input text-muted-foreground hover:text-foreground",
            )}
          >
            {LABELS[t]}
          </button>
        ))}
      </nav>
      <div className="mt-8">
        {tab === "appointments" && <AppointmentsPanel />}
        {tab === "services" && <ServicesPanel />}
        {tab === "barbers" && <BarbersPanel />}
      </div>
    </div>
  );
}
