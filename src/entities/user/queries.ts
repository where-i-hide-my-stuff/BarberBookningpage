import { queryOptions, useQuery } from "@tanstack/react-query";
import { fetchJson } from "@/shared/api/http";
import { meResponseSchema } from "./schema";

export const userKeys = {
  me: ["user", "me"] as const,
};

/** The signed-in user, or null. */
export const meQueryOptions = () =>
  queryOptions({
    queryKey: userKeys.me,
    queryFn: async ({ signal }) => (await fetchJson("/api/auth/me", meResponseSchema, { signal })).user,
    staleTime: 5 * 60_000,
    retry: false,
  });

export const useMe = () => useQuery(meQueryOptions());
