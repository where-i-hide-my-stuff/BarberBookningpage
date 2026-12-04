import { z } from "zod";

export const appointmentSchema = z.object({
  id: z.number(),
  startsAt: z.string(),
  endsAt: z.string(),
  status: z.enum(["pending", "confirmed", "completed", "cancelled"]),
  serviceName: z.string(),
  price: z.number(),
  barberName: z.string(),
});

export const mineResponseSchema = z.object({
  timezone: z.string(),
  appointments: z.array(appointmentSchema),
});

export type MyAppointment = z.infer<typeof appointmentSchema>;
