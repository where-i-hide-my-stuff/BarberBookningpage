import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/shared/ui/button";
import { Field } from "@/shared/ui/field";
import { FormError } from "@/shared/ui/form-error";
import { Input } from "@/shared/ui/input";
import { useSaveBarber } from "../queries";
import { barberFormSchema, type AdminBarber, type AdminService, type BarberFormValues } from "../schemas";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0]; // week starts on Monday

function defaultsFor(barber: AdminBarber | undefined, services: AdminService[]): BarberFormValues {
  return {
    name: barber?.name ?? "",
    bio: barber?.bio ?? "",
    isActive: barber?.isActive ?? true,
    offers: Object.fromEntries(services.map((s) => [`s${s.id}`, barber?.serviceIds.includes(s.id) ?? false])),
    hours: Array.from({ length: 7 }, (_, day) => {
      const w = barber?.workingHours.find((h) => h.dayOfWeek === day);
      return w ? { open: true, start: w.start, end: w.end } : { open: false, start: "10:00", end: "18:00" };
    }),
  };
}

type Props = { barber?: AdminBarber; services: AdminService[]; onDone: () => void };

export function BarberForm({ barber, services, onDone }: Props) {
  const save = useSaveBarber();
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<BarberFormValues>({ resolver: zodResolver(barberFormSchema), defaultValues: defaultsFor(barber, services) });
  const idPrefix = barber ? `barber-${barber.id}` : "barber-new";

  // The editor has one block of hours per day. Warn before it would merge a split shift.
  const splitDays = barber
    ? DISPLAY_ORDER.filter((d) => barber.workingHours.filter((h) => h.dayOfWeek === d).length > 1)
    : [];

  return (
    <form
      noValidate
      onSubmit={handleSubmit((v) =>
        save.mutate(
          {
            id: barber?.id,
            name: v.name,
            bio: v.bio || null,
            isActive: v.isActive,
            serviceIds: services.filter((s) => v.offers[`s${s.id}`]).map((s) => s.id),
            workingHours: v.hours.flatMap((h, dayOfWeek) => (h.open ? [{ dayOfWeek, start: h.start, end: h.end }] : [])),
          },
          { onSuccess: onDone },
        ),
      )}
    >
      <FormError error={save.error} />

      <Field id={`${idPrefix}-name`} label="Name" error={errors.name?.message}>
        <Input id={`${idPrefix}-name`} autoComplete="off" placeholder="e.g. Karim Haddad…" aria-invalid={!!errors.name} aria-describedby={`${idPrefix}-name-error`} {...register("name")} />
      </Field>
      <Field id={`${idPrefix}-bio`} label="Short Bio (Optional)" error={errors.bio?.message}>
        <Input id={`${idPrefix}-bio`} autoComplete="off" aria-invalid={!!errors.bio} aria-describedby={`${idPrefix}-bio-error`} {...register("bio")} />
      </Field>

      <fieldset className="mt-2">
        <legend className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">Services Offered</legend>
        {services.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">Add a service first, then choose it here.</p>
        ) : (
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {services.map((s) => (
              <label key={s.id} className="flex items-center gap-3 text-sm">
                <input type="checkbox" className="size-4 accent-primary" {...register(`offers.s${s.id}`)} />
                {s.name}
                {!s.isActive && <span className="text-muted-foreground">(hidden)</span>}
              </label>
            ))}
          </div>
        )}
      </fieldset>

      <fieldset className="mt-6">
        <legend className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">Weekly Hours</legend>
        {splitDays.length > 0 && (
          <p className="mt-2 text-sm text-muted-foreground">
            {splitDays.map((d) => DAY_NAMES[d]).join(", ")} had a split shift. Saving here replaces it with one block per day.
          </p>
        )}
        <ul className="mt-3 space-y-3">
          {DISPLAY_ORDER.map((day) => {
            const open = watch(`hours.${day}.open`);
            const error = errors.hours?.[day]?.end?.message;
            return (
              <li key={day}>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="flex w-36 items-center gap-3 text-sm">
                    <input type="checkbox" className="size-4 accent-primary" {...register(`hours.${day}.open`)} />
                    {DAY_NAMES[day]}
                  </label>
                  {open ? (
                    <>
                      <Input type="time" aria-label={`${DAY_NAMES[day]} opens`} className="w-auto" aria-invalid={!!error} {...register(`hours.${day}.start`)} />
                      <span aria-hidden="true" className="text-muted-foreground">to</span>
                      <Input type="time" aria-label={`${DAY_NAMES[day]} closes`} className="w-auto" aria-invalid={!!error} {...register(`hours.${day}.end`)} />
                    </>
                  ) : (
                    <span className="text-sm text-muted-foreground">Closed</span>
                  )}
                </div>
                {error && (
                  <p role="alert" className="mt-1 text-sm text-destructive">
                    {DAY_NAMES[day]}: {error}
                  </p>
                )}
              </li>
            );
          })}
        </ul>
      </fieldset>

      <label className="mt-6 flex items-center gap-3 text-sm">
        <input type="checkbox" className="size-4 accent-primary" {...register("isActive")} />
        Accept bookings (uncheck to hide this barber)
      </label>

      <div className="mt-6 flex items-center gap-3">
        <Button type="submit" size="sm" disabled={save.isPending}>
          {save.isPending ? "Saving…" : barber ? "Save Changes" : "Add Barber"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
