import { useEffect, useState } from "react";
import { z } from "zod";
import {
  ApiError,
  createAppointment,
  getBarbers,
  getServices,
  getSlots,
  type Barber,
  type Confirmation,
  type Service,
  type Slot,
} from "./api";
import Stepper from "./Stepper";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name"),
  phone: z.string().trim().regex(/^[+0-9\s-]{7,20}$/, "Enter a valid phone number"),
});

const pad = (n: number) => String(n).padStart(2, "0");

function nextDays(count: number): string[] {
  const today = new Date();
  return Array.from({ length: count }, (_, i) => {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  });
}

function dateLabel(date: string) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

const formatTime = (iso: string, tz: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit" });

const cardBase =
  "rounded-card border bg-surface p-5 text-left transition hover:border-brass/60 focus-visible:border-brass";

export default function BookingPage() {
  const [step, setStep] = useState(0);
  const [services, setServices] = useState<Service[]>([]);
  const [barbers, setBarbers] = useState<Barber[]>([]);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [timezone, setTimezone] = useState("Asia/Beirut");

  const [service, setService] = useState<Service | null>(null);
  const [barber, setBarber] = useState<Barber | null>(null);
  const [date, setDate] = useState(() => nextDays(1)[0]);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [contact, setContact] = useState({ name: "", phone: "" });
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Confirmation | null>(null);

  // Step 0: load services once
  useEffect(() => {
    setLoading(true);
    getServices()
      .then(setServices)
      .catch(() => setError("Could not load services. Is the server running?"))
      .finally(() => setLoading(false));
  }, []);

  // Step 2: load free slots whenever barber, service or date changes
  useEffect(() => {
    if (step !== 2 || !barber || !service) return;
    let cancelled = false;
    setLoading(true);
    setSlot(null);
    getSlots(barber.id, service.id, date)
      .then((r) => {
        if (cancelled) return;
        setSlots(r.slots);
        setTimezone(r.timezone);
        setError(null);
      })
      .catch(() => !cancelled && setError("Could not load times. Please try again."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [step, barber, service, date]);

  function chooseService(s: Service) {
    setService(s);
    setBarber(null);
    setError(null);
    setLoading(true);
    getBarbers(s.id)
      .then((b) => {
        setBarbers(b);
        setStep(1);
      })
      .catch(() => setError("Could not load barbers. Please try again."))
      .finally(() => setLoading(false));
  }

  function chooseBarber(b: Barber) {
    setBarber(b);
    setStep(2);
  }

  function chooseSlot(s: Slot) {
    setSlot(s);
    setStep(3);
  }

  async function confirm(e: React.SyntheticEvent) {
    e.preventDefault();
    if (!service || !barber || !slot) return;
    const parsed = contactSchema.safeParse(contact);
    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) errs[String(issue.path[0])] = issue.message;
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    setLoading(true);
    setError(null);
    try {
      const result = await createAppointment({
        serviceId: service.id,
        barberId: barber.id,
        startsAt: slot.startsAt,
        guestName: parsed.data.name,
        guestPhone: parsed.data.phone,
      });
      setDone(result);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setError("Sorry, that time was just taken. Please pick another.");
        setStep(2);
      } else {
        setError("Could not complete the booking. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setDone(null);
    setStep(0);
    setService(null);
    setBarber(null);
    setSlot(null);
    setContact({ name: "", phone: "" });
  }

  const wrapper = "mx-auto max-w-3xl px-6 py-10";

  if (done && service && barber) {
    return (
      <div className={wrapper}>
        <div className="rounded-card border border-success/50 bg-surface p-8">
          <p className="text-xs font-medium uppercase tracking-[0.25em] text-success">Booked</p>
          <h1 className="mt-3 font-display text-3xl font-bold">See you soon, {contact.name.trim()}.</h1>
          <p className="mt-4 text-stone">
            {service.name} with {barber.name}
          </p>
          <p className="mt-1 text-lg">
            {new Date(done.startsAt).toLocaleDateString("en-GB", { timeZone: timezone, weekday: "long", day: "numeric", month: "long" })}{" "}
            at {formatTime(done.startsAt, timezone)}
          </p>
          <p className="mt-1 text-sm text-stone">Booking reference #{done.id}</p>
          <button
            onClick={reset}
            className="mt-8 rounded-button border border-brass px-5 py-2.5 text-sm font-semibold text-brass transition hover:bg-brass hover:text-ink"
          >
            Book another
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={wrapper}>
      <a href="#" className="text-sm text-stone hover:text-cream">
        &larr; Back to home
      </a>
      <h1 className="mt-6 font-display text-3xl font-bold">Book your visit</h1>
      <div className="mt-6">
        <Stepper current={step} />
      </div>

      {error && (
        <p role="alert" className="mt-6 rounded-card border border-danger/50 bg-danger/10 px-4 py-3 text-sm">
          {error}
        </p>
      )}

      <div className="mt-8">
        {step === 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {services.map((s) => (
              <button key={s.id} onClick={() => chooseService(s)} className={`${cardBase} border-white/10`}>
                <h2 className="font-display text-xl font-semibold">{s.name}</h2>
                {s.description && <p className="mt-1 text-sm text-stone">{s.description}</p>}
                <p className="mt-3 flex justify-between text-sm">
                  <span className="text-stone">{s.durationMinutes} min</span>
                  <span className="font-semibold text-brass">${s.price}</span>
                </p>
              </button>
            ))}
            {!loading && services.length === 0 && !error && <p className="text-stone">No services yet.</p>}
          </div>
        )}

        {step === 1 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {barbers.map((b) => (
              <button key={b.id} onClick={() => chooseBarber(b)} className={`${cardBase} border-white/10`}>
                <h2 className="font-display text-xl font-semibold">{b.name}</h2>
                {b.bio && <p className="mt-1 text-sm text-stone">{b.bio}</p>}
              </button>
            ))}
            <button onClick={() => setStep(0)} className="text-left text-sm text-stone hover:text-cream sm:col-span-2">
              &larr; Change service
            </button>
          </div>
        )}

        {step === 2 && (
          <div>
            <p className="text-sm text-stone">
              {service?.name} with {barber?.name}
            </p>
            <div className="mt-4 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Choose a date">
              {nextDays(14).map((d) => (
                <button
                  key={d}
                  onClick={() => setDate(d)}
                  aria-pressed={d === date}
                  className={`shrink-0 rounded-button border px-3 py-2 text-sm transition ${
                    d === date ? "border-brass bg-brass text-ink" : "border-white/20 hover:border-brass/60"
                  }`}
                >
                  {dateLabel(d)}
                </button>
              ))}
            </div>

            <div className="mt-6" aria-live="polite">
              {loading ? (
                <p className="text-stone">Loading times...</p>
              ) : slots.length === 0 ? (
                <p className="text-stone">No free times on this day. Try another date.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {slots.map((s) => (
                    <button
                      key={s.startsAt}
                      onClick={() => chooseSlot(s)}
                      className="rounded-button border border-white/20 py-2 text-sm transition hover:border-brass hover:text-brass"
                    >
                      {formatTime(s.startsAt, timezone)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button onClick={() => setStep(1)} className="mt-8 text-sm text-stone hover:text-cream">
              &larr; Change barber
            </button>
          </div>
        )}

        {step === 3 && service && barber && slot && (
          <form onSubmit={confirm} noValidate className="space-y-5">
            <div className="rounded-card border border-white/10 bg-surface p-5">
              <p className="font-display text-xl font-semibold">{service.name}</p>
              <p className="mt-1 text-sm text-stone">
                with {barber.name} on{" "}
                {new Date(slot.startsAt).toLocaleDateString("en-GB", { timeZone: timezone, weekday: "long", day: "numeric", month: "long" })}{" "}
                at {formatTime(slot.startsAt, timezone)}
              </p>
              <p className="mt-2 font-semibold text-brass">${service.price}</p>
            </div>

            <div>
              <label htmlFor="name" className="text-xs uppercase tracking-[0.15em] text-stone">
                Your name
              </label>
              <input
                id="name"
                value={contact.name}
                onChange={(e) => setContact({ ...contact, name: e.target.value })}
                aria-invalid={!!fieldErrors.name}
                className="mt-2 w-full rounded-button border border-white/20 bg-surface px-4 py-3 outline-none focus:border-brass"
              />
              {fieldErrors.name && <p className="mt-1 text-sm text-danger">{fieldErrors.name}</p>}
            </div>

            <div>
              <label htmlFor="phone" className="text-xs uppercase tracking-[0.15em] text-stone">
                Phone number
              </label>
              <input
                id="phone"
                type="tel"
                value={contact.phone}
                onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                aria-invalid={!!fieldErrors.phone}
                className="mt-2 w-full rounded-button border border-white/20 bg-surface px-4 py-3 outline-none focus:border-brass"
              />
              {fieldErrors.phone && <p className="mt-1 text-sm text-danger">{fieldErrors.phone}</p>}
            </div>

            <div className="flex items-center gap-4">
              <button
                type="submit"
                disabled={loading}
                className="rounded-button bg-brass px-6 py-3 text-sm font-semibold text-ink transition hover:bg-brass-light disabled:opacity-50"
              >
                {loading ? "Booking..." : "Confirm booking"}
              </button>
              <button type="button" onClick={() => setStep(2)} className="text-sm text-stone hover:text-cream">
                &larr; Change time
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
