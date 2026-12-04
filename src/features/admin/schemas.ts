import { z } from "zod";

// ---------- what the API returns ----------

export const adminAppointmentSchema = z.object({
  id: z.number(),
  startsAt: z.string(),
  endsAt: z.string(),
  status: z.enum(["pending", "confirmed", "completed", "cancelled"]),
  notes: z.string().nullable(),
  serviceName: z.string(),
  barberName: z.string(),
  customerName: z.string(),
  customerPhone: z.string().nullable(),
  hasAccount: z.boolean(),
});

export const adminDaySchema = z.object({
  timezone: z.string(),
  appointments: z.array(adminAppointmentSchema),
});

export const adminServiceSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string().nullable(),
  price: z.number(),
  durationMinutes: z.number(),
  isActive: z.boolean(),
});

export const workingHoursSchema = z.object({
  dayOfWeek: z.number(),
  start: z.string(),
  end: z.string(),
});

export const adminBarberSchema = z.object({
  id: z.number(),
  name: z.string(),
  bio: z.string().nullable(),
  isActive: z.boolean(),
  serviceIds: z.array(z.number()),
  workingHours: z.array(workingHoursSchema),
});

export type AdminAppointment = z.infer<typeof adminAppointmentSchema>;
export type AdminService = z.infer<typeof adminServiceSchema>;
export type AdminBarber = z.infer<typeof adminBarberSchema>;
export type AppointmentStatus = AdminAppointment["status"];

// ---------- form rules (messages say how to fix the problem) ----------

export const serviceFormSchema = z.object({
  name: z.string().trim().min(2, "Enter a service name."),
  description: z.string().trim().max(500, "Keep the description under 500 characters."),
  price: z.number({ error: "Enter a price, like 25." }).min(0, "The price can’t be negative.").max(10000, "Enter a price under 10,000."),
  durationMinutes: z
    .number({ error: "Enter the length in minutes, like 30." })
    .int("Use whole minutes.")
    .min(5, "Use at least 5 minutes.")
    .max(480, "Use 8 hours or less."),
  isActive: z.boolean(),
});
export type ServiceFormValues = z.infer<typeof serviceFormSchema>;

const dayHours = z.object({ open: z.boolean(), start: z.string(), end: z.string() });

export const barberFormSchema = z.object({
  name: z.string().trim().min(2, "Enter the barber’s name."),
  bio: z.string().trim().max(500, "Keep the bio under 500 characters."),
  isActive: z.boolean(),
  /** Keyed by service id: true when this barber offers it. */
  offers: z.record(z.string(), z.boolean()),
  /** Index 0 = Sunday ... 6 = Saturday. */
  hours: z.array(dayHours).length(7).superRefine((days, ctx) => {
    days.forEach((d, i) => {
      if (d.open && (!d.start || !d.end)) {
        ctx.addIssue({ code: "custom", path: [i, "end"], message: "Set opening and closing times." });
      } else if (d.open && d.end <= d.start) {
        ctx.addIssue({ code: "custom", path: [i, "end"], message: "Closing time must be after opening time." });
      }
    });
  }),
});
export type BarberFormValues = z.infer<typeof barberFormSchema>;

/** What the API receives for a barber. */
export type BarberPayload = {
  name: string;
  bio: string | null;
  isActive: boolean;
  serviceIds: number[];
  workingHours: { dayOfWeek: number; start: string; end: string }[];
};
