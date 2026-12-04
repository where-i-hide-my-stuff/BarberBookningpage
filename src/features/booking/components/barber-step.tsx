import type { Barber } from "@/entities/barber";
import { cn } from "@/shared/lib/utils";
import { cardStyles } from "@/shared/ui/card";
import { Button } from "@/shared/ui/button";

type Props = {
  barbers: Barber[];
  onSelect: (barber: Barber) => void;
  onBack: () => void;
};

export function BarberStep({ barbers, onSelect, onBack }: Props) {
  return (
    <section aria-labelledby="step-barber">
      <h2 id="step-barber" className="font-display text-2xl font-semibold">
        Choose Your Barber
      </h2>
      {barbers.length === 0 ? (
        <p className="mt-6 text-muted-foreground">No barber offers this service right now. Try another service.</p>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {barbers.map((b) => (
            <li key={b.id} className="min-w-0">
              <button
                type="button"
                onClick={() => onSelect(b)}
                className={cn(
                  cardStyles,
                  "h-full w-full touch-manipulation p-5 text-left transition-colors hover:border-primary/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                )}
              >
                <span className="block font-display text-xl font-semibold">{b.name}</span>
                {b.bio && <span className="mt-1 block text-sm text-muted-foreground">{b.bio}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      <Button variant="ghost" size="sm" className="mt-6 px-0" onClick={onBack}>
        <span aria-hidden="true">&larr;</span> Change Service
      </Button>
    </section>
  );
}
