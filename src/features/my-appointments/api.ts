import { z } from "zod";
import { fetchJson } from "@/shared/api/http";
import { mineResponseSchema } from "./schemas";

export const fetchMine = (signal?: AbortSignal) => fetchJson("/api/appointments/mine", mineResponseSchema, { signal });

export const cancelAppointment = (id: number) =>
  fetchJson(`/api/appointments/${id}/cancel`, z.object({ id: z.number(), status: z.string() }), { method: "POST" });
