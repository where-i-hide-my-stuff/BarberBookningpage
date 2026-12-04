export type Service = {
  id: number;
  name: string;
  description: string | null;
  price: number;
  durationMinutes: number;
};

export type Barber = {
  id: number;
  name: string;
  bio: string | null;
  photoUrl: string | null;
};

export type Slot = { startsAt: string; endsAt: string };
export type SlotsResponse = { timezone: string; durationMinutes: number; slots: Slot[] };
export type Confirmation = { id: number; startsAt: string; endsAt: string };

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError((body as { error?: string }).error ?? "Request failed", res.status);
  }
  return body as T;
}

export const getServices = () => request<Service[]>("/api/services");

export const getBarbers = (serviceId: number) =>
  request<Barber[]>(`/api/barbers?serviceId=${serviceId}`);

export const getSlots = (barberId: number, serviceId: number, date: string) =>
  request<SlotsResponse>(`/api/slots?barberId=${barberId}&serviceId=${serviceId}&date=${date}`);

export const createAppointment = (payload: {
  serviceId: number;
  barberId: number;
  startsAt: string;
  guestName: string;
  guestPhone: string;
}) =>
  request<Confirmation>("/api/appointments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
