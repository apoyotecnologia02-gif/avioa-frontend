import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/axios";

export function useGetUsers() {
  return useQuery({
    queryKey: ["users"],
    queryFn: async () => {
      const { data } = await api.get("/admin/users/directory");
      return data;
    },
  });
}

export function useGetUsersForNomina() {
  return useQuery({
    queryKey: ["users-nomina"],
    queryFn: async () => {
      const { data } = await api.get("/admin/users/nomina");
      return data;
    },
  });
}

export function useGetAllUsers() {
  return useQuery({
    queryKey: ["all-users"],
    queryFn: async () => {
      const { data } = await api.get("/admin/users/all");
      return data;
    },
  });
}
