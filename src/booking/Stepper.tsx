const LABELS = ["Service", "Barber", "Date & time", "Confirm"];

export default function Stepper({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-2 text-xs uppercase tracking-[0.15em]" aria-label="Booking progress">
      {LABELS.map((label, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={label} className="flex items-center gap-2" aria-current={active ? "step" : undefined}>
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full border text-[11px] font-semibold ${
                active
                  ? "border-brass bg-brass text-ink"
                  : done
                    ? "border-brass text-brass"
                    : "border-white/20 text-stone"
              }`}
            >
              {i + 1}
            </span>
            <span className={`hidden sm:inline ${active ? "text-cream" : "text-stone"}`}>{label}</span>
            {i < LABELS.length - 1 && <span className="h-px w-4 bg-white/20 sm:w-8" />}
          </li>
        );
      })}
    </ol>
  );
}
