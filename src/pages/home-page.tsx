import { useServices } from "@/entities/service";
import { Link } from "@/shared/lib/router";
import { formatPrice } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Card, CardTitle } from "@/shared/ui/card";

export function HomePage() {
  const services = useServices();

  return (
    <>
      <section className="py-20 md:py-24">
        <p className="text-xs font-medium uppercase tracking-[0.25em] text-primary">Barbershop</p>
        <h1 className="mt-4 max-w-2xl font-display text-5xl font-bold leading-tight md:text-6xl">
          Sharp cuts. Clean lines.
        </h1>
        <p className="mt-6 max-w-xl text-muted-foreground">
          Pick your barber. Pick your time. We take care of the rest.
        </p>
        <Button asChild size="lg" className="mt-10">
          <Link href="/book">Book Your Visit</Link>
        </Button>
      </section>

      <section aria-labelledby="services-heading" className="pb-20">
        <h2 id="services-heading" className="text-xs font-medium uppercase tracking-[0.25em] text-primary">
          Our Services
        </h2>
        <div className="mt-6" aria-live="polite">
          {services.isPending ? (
            <p className="text-muted-foreground">Loading services…</p>
          ) : services.isError ? (
            <p className="text-muted-foreground">Services are unavailable right now. Refresh to try again.</p>
          ) : services.data.length === 0 ? (
            <p className="text-muted-foreground">Our menu is being updated. Check back soon.</p>
          ) : (
            <ul className="grid gap-4 md:grid-cols-3">
              {services.data.map((s) => (
                <li key={s.id} className="min-w-0">
                  <Card className="h-full transition-colors hover:border-primary/60">
                    <CardTitle>{s.name}</CardTitle>
                    <p className="mt-2 text-sm tabular-nums text-muted-foreground">{s.durationMinutes}&nbsp;minutes</p>
                    <p className="mt-4 text-lg font-semibold tabular-nums text-primary">{formatPrice(s.price)}</p>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}
