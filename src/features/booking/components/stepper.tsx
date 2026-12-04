import { cn } from "@/shared/lib/utils";

const LABELS = ["Service", "Barber", "Date & Time", "Confirm"];

export function Stepper({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-2 text-xs uppercase tracking-[0.15em]" aria-label="Booking progress">
      {LABELS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex items-center gap-2" aria-current={active ? "step" : undefined}>
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full border text-[11px] font-semibold tabular-nums",
                active && "border-primary bg-primary text-primary-foreground",
                done && "border-primary text-primary",
                !active && !done && "border-input text-muted-foreground",
              )}
            >
              {i + 1}
            </span>
            <span className={cn("hidden sm:inline", active ? "text-foreground" : "text-muted-foreground")}>
              {label}
            </span>
            {i < LABELS.length - 1 && <span aria-hidden="true" className="h-px w-4 bg-border sm:w-8" />}
          </li>
        );
      })}
    </ol>
  );
}
