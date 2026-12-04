import { z } from "zod";

export const serviceSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  price: z.number(),
  durationMinutes: z.number(),
});

export type Service = z.infer<typeof serviceSchema>;
