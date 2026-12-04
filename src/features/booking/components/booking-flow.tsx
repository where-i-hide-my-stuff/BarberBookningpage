import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useBarbersForService } from "@/entities/barber";
import { useServices } from "@/entities/service";
import { ApiError } from "@/shared/api/http";
import { slotsQueryOptions, useCreateAppointment } from "../queries";
import type { ContactValues } from "../schemas";
import { useBookingParams } from "../url-state";
import { BarberStep } from "./barber-step";
import { ConfirmStep } from "./confirm-step";
import { ServiceStep } from "./service-step";
import { Stepper } from "./stepper";
import { SuccessCard } from "./success-card";
import { TimeStep } from "./time-step";

type Done = {
  reference: number;
  startsAt: string;
  name: string;
  signedIn: boolean;
  serviceName: string;
  barberName: string;
};

const DEFAULT_TIMEZONE = "Asia/Beirut";

type Props = {
  /** Passed in by the page, because features do not import each other. */
  user: { fullName: string } | null;
};

export function BookingFlow({ user }: Props) {
  const [params, setParams] = useBookingParams();
  const [notice, setNotice] = useState<string | null>(null);
  const [done, setDone] = useState<Done | null>(null);

  const services = useServices();
  const service = services.data?.find((s) => s.id === params.service) ?? null;

  const barbers = useBarbersForService(service?.id ?? null);
  const barber = barbers.data?.find((b) => b.id === params.barber) ?? null;

  const slots = useQuery({
    ...slotsQueryOptions({ barberId: barber?.id ?? 0, serviceId: service?.id ?? 0, date: params.date }),
    enabled: service !== null && barber !== null,
  });
  const timezone = slots.data?.timezone ?? DEFAULT_TIMEZONE;

  const createAppointment = useCreateAppointment();

  // The URL decides the step, so deep links and the Back button just work.
  const step = !service ? 0 : !barber ? 1 : !params.time ? 2 : 3;

  function submit(values: ContactValues | null) {
    if (!service || !barber || !params.time) return;
    createAppointment.mutate(
      { contact: values ?? undefined, serviceId: service.id, barberId: barber.id, startsAt: params.time },
      {
        onSuccess: (c) => {
          setNotice(null);
          setDone({
            reference: c.id,
            startsAt: c.startsAt,
            name: user?.fullName ?? values?.name ?? "",
            signedIn: user !== null,
            serviceName: service.name,
            barberName: barber.name,
          });
        },
        onError: (err) => {
          if (err instanceof ApiError && err.status === 409) {
            setNotice("Sorry, that time was just taken. Pick another time below.");
            void setParams({ time: null });
          } else {
            setNotice("The booking didn’t go through. Check your connection and try again.");
          }
        },
      },
    );
  }

  function reset() {
    setDone(null);
    setNotice(null);
    void setParams({ service: null, barber: null, time: null, date: null });
  }

  if (done) {
    return <SuccessCard {...done} timezone={timezone} onReset={reset} />;
  }

  return (
    <div>
      <Stepper current={step} />

      {notice && (
        <p role="alert" className="mt-6 rounded-lg border border-destructive/50 bg-destructive/10 px-4 py-3 text-sm">
          {notice}
        </p>
      )}

      <div className="mt-8">
        {step === 0 &&
          (services.isPending ? (
            <p className="text-muted-foreground">Loading services…</p>
          ) : services.isError ? (
            <p role="alert" className="text-destructive">
              Couldn&rsquo;t load services. Make sure the server is running, then refresh the page.
            </p>
          ) : (
            <ServiceStep
              services={services.data}
              onSelect={(s) => {
                setNotice(null);
                void setParams({ service: s.id, barber: null, time: null });
              }}
            />
          ))}

        {step === 1 &&
          (barbers.isPending ? (
            <p className="text-muted-foreground">Loading barbers…</p>
          ) : barbers.isError ? (
            <p role="alert" className="text-destructive">
              Couldn&rsquo;t load barbers. Refresh the page to try again.
            </p>
          ) : (
            <BarberStep
              barbers={barbers.data}
              onSelect={(b) => void setParams({ barber: b.id, time: null })}
              onBack={() => void setParams({ service: null, barber: null, time: null })}
            />
          ))}

        {step === 2 && service && barber && (
          <TimeStep
            summary={`${service.name} with ${barber.name}`}
            date={params.date}
            slots={slots}
            onDateChange={(date) => void setParams({ date, time: null })}
            onSelect={(startsAt) => {
              setNotice(null);
              void setParams({ time: startsAt });
            }}
            onBack={() => void setParams({ barber: null, time: null })}
          />
        )}

        {step === 3 && service && barber && params.time && (
          <ConfirmStep
            serviceName={service.name}
            price={service.price}
            barberName={barber.name}
            startsAt={params.time}
            timezone={timezone}
            user={user}
            pending={createAppointment.isPending}
            onSubmit={submit}
            onBack={() => void setParams({ time: null })}
          />
        )}
      </div>
    </div>
  );
}
