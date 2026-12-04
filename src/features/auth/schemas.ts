import { z } from "zod";

const email = z.string().trim().pipe(z.email("Enter a valid email address, like rami@example.com."));

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password."),
});

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name."),
  email,
  // Optional: an empty string is allowed
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9\s-]{7,20}$/, "Enter a phone number like +961 70 123 456.")
    .or(z.literal("")),
  password: z.string().min(8, "Too short. Use at least 8 characters.").max(200, "Use 200 characters or fewer."),
});

export type LoginValues = z.infer<typeof loginSchema>;
export type RegisterValues = z.infer<typeof registerSchema>;
