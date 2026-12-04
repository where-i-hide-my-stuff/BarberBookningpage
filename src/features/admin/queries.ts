import { queryOptions, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { barberKeys } from "@/entities/barber";
import { serviceKeys } from "@/entities/service";
import { fetchBarbers, fetchDay, fetchServices, saveBarber, saveService, setAppointmentStatus } from "./api";

export const adminKeys = {
  all: ["admin"] as const,
  day: (date: string) => [...adminKeys.all, "day", date] as const,
  services: () => [...adminKeys.all, "services"] as const,
  barbers: () => [...adminKeys.all, "barbers"] as const,
};

export const dayOptions = (date: string) =>
  queryOptions({
    queryKey: adminKeys.day(date),
    queryFn: ({ signal }) => fetchDay(date, signal),
    staleTime: 0, // a customer may have just booked
  });

export const servicesOptions = () =>
  queryOptions({ queryKey: adminKeys.services(), queryFn: ({ signal }) => fetchServices(signal), staleTime: 30_000 });

export const barbersOptions = () =>
  queryOptions({ queryKey: adminKeys.barbers(), queryFn: ({ signal }) => fetchBarbers(signal), staleTime: 30_000 });

export const useDay = (date: string) => useQuery(dayOptions(date));
export const useAdminServices = () => useQuery(servicesOptions());
export const useAdminBarbers = () => useQuery(barbersOptions());

export function useSetAppointmentStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: setAppointmentStatus,
    onSettled: () => queryClient.invalidateQueries({ queryKey: [...adminKeys.all, "day"] }),
  });
}

export function useSaveService() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveService,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.services() });
      // Customers see the menu too, so refresh their cached copy and the barbers who offer it
      void queryClient.invalidateQueries({ queryKey: serviceKeys.all });
      void queryClient.invalidateQueries({ queryKey: barberKeys.all });
    },
  });
}

export function useSaveBarber() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: saveBarber,
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: adminKeys.barbers() });
      void queryClient.invalidateQueries({ queryKey: barberKeys.all });
    },
  });
}
