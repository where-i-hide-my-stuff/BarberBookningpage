import { z } from "zod";
import { fetchJson } from "@/shared/api/http";
import {
  adminBarberSchema,
  adminDaySchema,
  adminServiceSchema,
  type AppointmentStatus,
  type BarberPayload,
} from "./schemas";

const send = (method: "POST" | "PATCH", body: unknown): RequestInit => ({
  method,
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(body),
});

export const fetchDay = (date: string, signal?: AbortSignal) =>
  fetchJson(`/api/admin/appointments?date=${date}`, adminDaySchema, { signal });

export const setAppointmentStatus = ({ id, status }: { id: number; status: AppointmentStatus }) =>
  fetchJson(`/api/admin/appointments/${id}/status`, z.object({ id: z.number(), status: z.string() }), send("POST", { status }));

export type ServicePayload = {
  name: string;
  description: string | null;
  price: number;
  durationMinutes: number;
  isActive: boolean;
};

export const fetchServices = (signal?: AbortSignal) =>
  fetchJson("/api/admin/services", z.array(adminServiceSchema), { signal });

export const saveService = ({ id, ...payload }: ServicePayload & { id?: number }) =>
  id === undefined
    ? fetchJson("/api/admin/services", adminServiceSchema, send("POST", payload))
    : fetchJson(`/api/admin/services/${id}`, adminServiceSchema, send("PATCH", payload));

export const fetchBarbers = (signal?: AbortSignal) =>
  fetchJson("/api/admin/barbers", z.array(adminBarberSchema), { signal });

export const saveBarber = ({ id, ...payload }: BarberPayload & { id?: number }) =>
  id === undefined
    ? fetchJson("/api/admin/barbers", adminBarberSchema, send("POST", payload))
    : fetchJson(`/api/admin/barbers/${id}`, adminBarberSchema, send("PATCH", payload));
