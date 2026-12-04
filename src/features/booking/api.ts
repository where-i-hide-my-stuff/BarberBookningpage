import { fetchJson } from "@/shared/api/http";
import {
  confirmationSchema,
  slotsResponseSchema,
  type BookingRequest,
} from "./schemas";

export type SlotsParams = { barberId: number; serviceId: number; date: string };

export const fetchSlots = ({ barberId, serviceId, date }: SlotsParams, signal?: AbortSignal) =>
  fetchJson(`/api/slots?barberId=${barberId}&serviceId=${serviceId}&date=${date}`, slotsResponseSchema, { signal });

export const postAppointment = ({ contact, ...rest }: BookingRequest) =>
  fetchJson("/api/appointments", confirmationSchema, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...rest, guestName: contact?.name, guestPhone: contact?.phone }),
  });
