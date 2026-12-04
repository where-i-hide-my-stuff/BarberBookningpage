import { z } from "zod";

export const slotSchema = z.object({ startsAt: z.string(), endsAt: z.string() });

export const slotsResponseSchema = z.object({
  timezone: z.string(),
  durationMinutes: z.number(),
  slots: z.array(slotSchema),
});

export const confirmationSchema = z.object({
  id: z.number(),
  startsAt: z.string(),
  endsAt: z.string(),
});

// Mirrors the rules the server enforces (server/src/app.ts), with messages that say how to fix the problem.
export const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your full name."),
  phone: z
    .string()
    .trim()
    .regex(/^[+0-9\s-]{7,20}$/, "Enter a phone number like +961 70 123 456."),
});

export type Slot = z.infer<typeof slotSchema>;
export type SlotsResponse = z.infer<typeof slotsResponseSchema>;
export type Confirmation = z.infer<typeof confirmationSchema>;
export type ContactValues = z.infer<typeof contactSchema>;

export type BookingRequest = {
  serviceId: number;
  barberId: number;
  startsAt: string;
  /** Only for guests. Signed-in customers are identified by their session. */
  contact?: ContactValues;
};
