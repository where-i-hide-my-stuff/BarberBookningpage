import { queryOptions, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { fetchJson } from "@/shared/api/http";
import { serviceSchema } from "./schema";

export const serviceKeys = {
  all: ["services"] as const,
  list: () => [...serviceKeys.all, "list"] as const,
};

export const servicesQueryOptions = () =>
  queryOptions({
    queryKey: serviceKeys.list(),
    queryFn: () => fetchJson("/api/services", z.array(serviceSchema)),
    staleTime: 5 * 60_000, // the menu rarely changes
  });

export const useServices = () => useQuery(servicesQueryOptions());
