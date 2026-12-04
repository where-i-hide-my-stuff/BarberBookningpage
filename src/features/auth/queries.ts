import { useMutation, useQueryClient } from "@tanstack/react-query";
import { userKeys } from "@/entities/user";
import { login, logout, register } from "./api";

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: login,
    onSuccess: ({ user }) => queryClient.setQueryData(userKeys.me, user),
  });
}

export function useRegister() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: register,
    onSuccess: ({ user }) => queryClient.setQueryData(userKeys.me, user),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: logout,
    onSuccess: () => {
      // Drop everything cached for the previous person, then record that nobody is signed in.
      queryClient.clear();
      queryClient.setQueryData(userKeys.me, null);
    },
  });
}
