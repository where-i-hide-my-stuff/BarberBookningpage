import type { Service } from "@/entities/service";
import { formatPrice } from "@/shared/lib/format";
import { cn } from "@/shared/lib/utils";
import { cardStyles } from "@/shared/ui/card";

type Props = {
  services: Service[];
  onSelect: (service: Service) => void;
};

export function ServiceStep({ services, onSelect }: Props) {
  return (
    <section aria-labelledby="step-service">
      <h2 id="step-service" className="font-display text-2xl font-semibold">
        Choose a Service
      </h2>
      {services.length === 0 ? (
        <p className="mt-6 text-muted-foreground">No services are available right now. Check back soon.</p>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {services.map((s) => (
            <li key={s.id} className="min-w-0">
              <button
                type="button"
                onClick={() => onSelect(s)}
                className={cn(
                  cardStyles,
                  "h-full w-full touch-manipulation p-5 text-left transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                <span className="block font-display text-xl font-semibold">{s.name}</span>
                {s.description && <span className="mt-1 block text-sm text-muted-foreground">{s.description}</span>}
                <span className="mt-3 flex justify-between text-sm tabular-nums">
                  <span className="text-muted-foreground">{s.durationMinutes}&nbsp;min</span>
                  <span className="font-semibold text-primary">{formatPrice(s.price)}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
