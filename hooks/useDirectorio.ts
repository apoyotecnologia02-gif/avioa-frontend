"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/axios";
import { toast } from "sonner";
import type { Lead, ProviderDraft } from "@/components/directorio/types"; // Ajusta la ruta según donde pongas los componentes

export function useDirectorio() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<Lead[]>("/directorio");
      setLeads(data);
    } catch {
      toast.error("Error al cargar el directorio");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const createLead = async (draft: ProviderDraft) => {
    try {
      const { data } = await api.post<Lead>("/directorio", draft);
      setLeads((prev) => [...prev, data].sort((a, b) => a.company.localeCompare(b.company)));
      toast.success("Proveedor creado");
      return true;
    } catch {
      toast.error("Error al crear proveedor");
      return false;
    }
  };

  const updateLead = async (id: string, draft: ProviderDraft) => {
    try {
      const { data } = await api.patch<Lead>(`/directorio/${id}`, draft);
      setLeads((prev) => prev.map((l) => (l.id === id ? data : l)));
      toast.success("Proveedor actualizado");
      return true;
    } catch {
      toast.error("Error al actualizar proveedor");
      return false;
    }
  };    

  const removeLead = async (id: string) => {
    try {
      await api.delete(`/directorio/${id}`);
      setLeads((prev) => prev.filter((l) => l.id !== id));
      toast.success("Proveedor eliminado");
      return true;
    } catch {
      toast.error("Error al eliminar proveedor");
      return false;
    }
  };

  const addActivity = async (id: string, text: string) => {
    try {
      const { data } = await api.post<Lead>(`api/directorio/${id}/activity`, { text });
      setLeads((prev) => prev.map((l) => (l.id === id ? data : l)));
      toast.success("Interacción agregada");
      return true;
    } catch {
      toast.error("Error al agregar interacción");
      return false;
    }
  };

  return { leads, loading, createLead, updateLead, removeLead, addActivity, refresh: load };
}