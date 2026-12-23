"use client";
import { api } from "@/lib/axios";
import { useQuery } from "@tanstack/react-query";
export interface MasterArea {
  areaId: string;
  name: string;
  isActive: boolean;
  code: string;
  _count?: { users: number; grants: number; requests: number };
}
export function useAreas() {
  return useQuery({
    queryKey: ["master-areas"],
    queryFn: async () => (await api.get<MasterArea[]>("/areas")).data,
    staleTime: 15000,
  });
}
