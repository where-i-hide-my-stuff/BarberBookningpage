import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/shared/ui/button";
import { Field } from "@/shared/ui/field";
import { Input } from "@/shared/ui/input";
import { useRegister } from "../queries";
import { registerSchema, type RegisterValues } from "../schemas";
import { FormError } from "@/shared/ui/form-error";

export function RegisterForm({ onSuccess }: { onSuccess: () => void }) {
  const signUp = useRegister();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", phone: "", password: "" },
  });

  return (
    <form onSubmit={handleSubmit((values) => signUp.mutate(values, { onSuccess }))} noValidate>
      <FormError error={signUp.error} />

      <Field id="fullName" label="Full Name" error={errors.fullName?.message}>
        <Input
          id="fullName"
          autoComplete="name"
          placeholder="e.g. Rami Khoury…"
          aria-invalid={!!errors.fullName}
          aria-describedby="fullName-error"
          {...register("fullName")}
        />
      </Field>

      <Field id="email" label="Email" error={errors.email?.message}>
        <Input
          id="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          spellCheck={false}
          placeholder="e.g. rami@example.com…"
          aria-invalid={!!errors.email}
          aria-describedby="email-error"
          {...register("email")}
        />
      </Field>

      <Field id="phone" label="Phone Number (Optional)" error={errors.phone?.message}>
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

      <Field id="password" label="Password" hint="Use at least 8 characters." error={errors.password?.message}>
        <Input
          id="password"
          type="password"
          autoComplete="new-password"
          aria-invalid={!!errors.password}
          aria-describedby="password-hint password-error"
          {...register("password")}
        />
      </Field>

      <Button type="submit" disabled={signUp.isPending} className="mt-2">
        {signUp.isPending ? "Creating Account…" : "Create Account"}
      </Button>
    </form>
  );
}
