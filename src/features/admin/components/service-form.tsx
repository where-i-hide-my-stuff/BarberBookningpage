import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/shared/ui/button";
import { Field } from "@/shared/ui/field";
import { FormError } from "@/shared/ui/form-error";
import { Input } from "@/shared/ui/input";
import { useSaveService } from "../queries";
import { serviceFormSchema, type AdminService, type ServiceFormValues } from "../schemas";

type Props = { service?: AdminService; onDone: () => void };

export function ServiceForm({ service, onDone }: Props) {
  const save = useSaveService();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ServiceFormValues>({
    resolver: zodResolver(serviceFormSchema),
    defaultValues: {
      name: service?.name ?? "",
      description: service?.description ?? "",
      price: service?.price ?? (undefined as unknown as number),
      durationMinutes: service?.durationMinutes ?? (undefined as unknown as number),
      isActive: service?.isActive ?? true,
    },
  });
  const idPrefix = service ? `service-${service.id}` : "service-new";

  return (
    <form
      noValidate
      onSubmit={handleSubmit((v) =>
        save.mutate(
          { id: service?.id, name: v.name, description: v.description || null, price: v.price, durationMinutes: v.durationMinutes, isActive: v.isActive },
          { onSuccess: onDone },
        ),
      )}
    >
      <FormError error={save.error} />

      <Field id={`${idPrefix}-name`} label="Service Name" error={errors.name?.message}>
        <Input id={`${idPrefix}-name`} autoComplete="off" placeholder="e.g. Hot Towel Shave…" aria-invalid={!!errors.name} aria-describedby={`${idPrefix}-name-error`} {...register("name")} />
      </Field>
      <Field id={`${idPrefix}-description`} label="Description (Optional)" error={errors.description?.message}>
        <Input id={`${idPrefix}-description`} autoComplete="off" aria-invalid={!!errors.description} aria-describedby={`${idPrefix}-description-error`} {...register("description")} />
      </Field>

      <div className="grid gap-x-4 sm:grid-cols-2">
        <Field id={`${idPrefix}-price`} label="Price (USD)" error={errors.price?.message}>
          <Input id={`${idPrefix}-price`} type="number" inputMode="decimal" min={0} step="0.5" autoComplete="off" aria-invalid={!!errors.price} aria-describedby={`${idPrefix}-price-error`} {...register("price", { valueAsNumber: true })} />
        </Field>
        <Field id={`${idPrefix}-minutes`} label="Length (Minutes)" error={errors.durationMinutes?.message}>
          <Input id={`${idPrefix}-minutes`} type="number" inputMode="numeric" min={5} step={5} autoComplete="off" aria-invalid={!!errors.durationMinutes} aria-describedby={`${idPrefix}-minutes-error`} {...register("durationMinutes", { valueAsNumber: true })} />
        </Field>
      </div>

      <label className="flex items-center gap-3 text-sm">
        <input type="checkbox" className="size-4 accent-primary" {...register("isActive")} />
        Show on the website
      </label>

      <div className="mt-6 flex items-center gap-3">
        <Button type="submit" size="sm" disabled={save.isPending}>
          {save.isPending ? "Saving…" : service ? "Save Changes" : "Add Service"}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
