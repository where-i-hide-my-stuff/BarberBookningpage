import { queryOptions, skipToken, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { fetchJson } from "@/shared/api/http";
import { barberSchema } from "./schema";

export const barberKeys = {
  all: ["barbers"] as const,
  byService: (serviceId: number) => [...barberKeys.all, "by-service", serviceId] as const,
};

export const barbersByServiceOptions = (serviceId: number | null) =>
  queryOptions({
    queryKey: barberKeys.byService(serviceId ?? 0),
    // skipToken: no request until a service has been chosen
    queryFn:
      serviceId === null
        ? skipToken
        : () => fetchJson(`/api/barbers?serviceId=${serviceId}`, z.array(barberSchema)),
    staleTime: 5 * 60_000,
  });

export const useBarbersForService = (serviceId: number | null) => useQuery(barbersByServiceOptions(serviceId));
