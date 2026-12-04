import { useEffect, useState } from "react";
import BookingPage from "./booking/BookingPage";

const services = [
  { name: "Classic Cut", price: 25, minutes: 30 },
  { name: "Beard Trim", price: 15, minutes: 20 },
  { name: "Cut and Beard", price: 38, minutes: 50 },
];

function BookButton() {
  return (
    <a
      href="#booking"
      className="inline-block rounded-button bg-brass px-6 py-3 text-sm font-semibold text-ink transition hover:bg-brass-light"
    >
      Book now
    </a>
  );
}

function useHash() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const onChange = () => {
      setHash(window.location.hash);
      window.scrollTo(0, 0);
    };
    window.addEventListener("hashchange", onChange);
    return () => window.removeEventListener("hashchange", onChange);
  }, []);
  return hash;
}

export default function App() {
  const hash = useHash();
  if (hash === "#booking") return <BookingPage />;

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <span className="font-display text-xl font-semibold">Blade &amp; Co.</span>
        <BookButton />
      </header>

      <main>
        <section className="mx-auto max-w-5xl px-6 py-24">
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-brass">
            Barbershop
          </p>
          <h1 className="mt-4 max-w-2xl font-display text-5xl font-bold leading-tight md:text-6xl">
            Sharp cuts. Clean lines.
          </h1>
          <p className="mt-6 max-w-xl text-stone">
            Pick your barber. Pick your time. We take care of the rest.
          </p>
          <div className="mt-10">
            <BookButton />
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-6 pb-24">
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-brass">
            Our services
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-3">
            {services.map((s) => (
              <article
                key={s.name}
                className="rounded-card border border-white/10 bg-surface p-6 transition hover:border-brass/60"
              >
                <h2 className="font-display text-xl font-semibold">{s.name}</h2>
                <p className="mt-2 text-sm text-stone">{s.minutes} minutes</p>
                <p className="mt-4 text-lg font-semibold text-brass">${s.price}</p>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
