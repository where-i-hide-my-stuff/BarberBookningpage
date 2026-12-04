import { z } from "zod";

export const userSchema = z.object({
  id: z.number(),
  fullName: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  role: z.enum(["customer", "admin"]),
});

export const meResponseSchema = z.object({ user: userSchema.nullable() });

export type User = z.infer<typeof userSchema>;
