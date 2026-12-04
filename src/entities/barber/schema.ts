import { z } from "zod";

export const barberSchema = z.object({
  id: z.number(),
  name: z.string(),
  bio: z.string().nullable(),
  photoUrl: z.string().nullable(),
});

export type Barber = z.infer<typeof barberSchema>;
