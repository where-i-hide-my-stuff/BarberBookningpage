import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { cancelAppointment, fetchMine } from "./api";

export const appointmentKeys = {
  all: ["appointments"] as const,
  mine: () => [...appointmentKeys.all, "mine"] as const,
};

export const myAppointmentsOptions = () =>
  queryOptions({
    queryKey: appointmentKeys.mine(),
    queryFn: ({ signal }) => fetchMine(signal),
    staleTime: 0, // always re-check: a booking may have been made in another tab
  });

export const useMyAppointments = () => useQuery(myAppointmentsOptions());

export function useCancelAppointment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: cancelAppointment,
    onSettled: () => queryClient.invalidateQueries({ queryKey: appointmentKeys.mine() }),
  });
}
