import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { formatLongDate, formatPrice, formatTime } from "@/shared/lib/format";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Field } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { contactSchema, type ContactValues } from "../schemas";

type Props = {
  serviceName: string;
  price: number;
  barberName: string;
  startsAt: string;
  timezone: string;
  /** Signed-in customer: no contact form needed. */
  user: { fullName: string } | null;
  pending: boolean;
  onSubmit: (values: ContactValues | null) => void;
  onBack: () => void;
};

export function ConfirmStep({ serviceName, price, barberName, startsAt, timezone, user, pending, onSubmit, onBack }: Props) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", phone: "" },
  });

  return (
    <section aria-labelledby="step-confirm">
      <h2 id="step-confirm" className="font-display text-2xl font-semibold">
        Confirm Your Booking
      </h2>

      <Card className="mt-6">
        <p className="font-display text-xl font-semibold">{serviceName}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          with {barberName} on {formatLongDate(startsAt, timezone)} at {formatTime(startsAt, timezone)}
        </p>
        <p className="mt-2 font-semibold tabular-nums text-primary">{formatPrice(price)}</p>
      </Card>

      {user ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(null);
          }}
          className="mt-6"
        >
          <p className="text-sm text-muted-foreground">
            Booking as <span className="text-foreground">{user.fullName}</span>.
          </p>
          <div className="mt-4 flex items-center gap-4">
            <Button type="submit" disabled={pending}>
              {pending ? "Booking…" : "Confirm Booking"}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={onBack}>
              <span aria-hidden="true">&larr;</span> Change Time
            </Button>
          </div>
        </form>
      ) : (
      /* handleSubmit focuses the first invalid field automatically */
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="mt-6">
        <Field id="name" label="Your Name" error={errors.name?.message}>
          <Input
            id="name"
            autoComplete="name"
            placeholder="e.g. Rami Khoury…"
            aria-invalid={!!errors.name}
            aria-describedby="name-error"
            {...register("name")}
          />
        </Field>

        <Field id="phone" label="Phone Number" error={errors.phone?.message}>
          <Input
            id="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            spellCheck={false}
            placeholder="e.g. +961 70 123 456…"
            aria-invalid={!!errors.phone}
            aria-describedby="phone-error"
            {...register("phone")}
          />
        </Field>

        <div className="mt-2 flex items-center gap-4">
          <Button type="submit" disabled={pending}>
            {pending ? "Booking…" : "Confirm Booking"}
          </Button>
          <Button type="button" variant="ghost" size="sm" onClick={onBack}>
            <span aria-hidden="true">&larr;</span> Change Time
          </Button>
        </div>
      </form>
      )}
    </section>
  );
}
