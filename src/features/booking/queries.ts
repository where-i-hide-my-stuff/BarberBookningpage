import { queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchSlots, postAppointment, type SlotsParams } from "./api";

export const bookingKeys = {
  all: ["booking"] as const,
  slots: () => [...bookingKeys.all, "slots"] as const,
  slotsFor: (params: SlotsParams) => [...bookingKeys.slots(), params] as const,
};

export const slotsQueryOptions = (params: SlotsParams) =>
  queryOptions({
    queryKey: bookingKeys.slotsFor(params),
    queryFn: ({ signal }) => fetchSlots(params, signal),
    staleTime: 15_000, // free times go stale quickly: someone else may book them
  });

export function useCreateAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: postAppointment,
    // Whether it worked or the slot was just taken, the cached free times are now wrong.
    onSettled: () => queryClient.invalidateQueries({ queryKey: bookingKeys.slots() }),
  });
}
