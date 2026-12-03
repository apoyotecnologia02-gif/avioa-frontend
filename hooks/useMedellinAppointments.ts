"use client";

import { useState, useEffect, useCallback } from "react";
import { api } from "@/lib/axios";
import { toast } from "sonner";
import { Board, Status } from "@/lib/medellin-appointments/types";
import { today } from "@/lib/medellin-appointments/utils";

export function useMedellinAppointments() {
  const [date, setDate] = useState(today());
  const [board, setBoard] = useState<Board | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");
  
  // Para manejar la cita seleccionada o en edición
  const [selectedAppointment, setSelectedAppointment] = useState<any | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyData, setHistoryData] = useState<any[]>([]);

  const loadBoard = useCallback(async (isBackground = false) => {
    if (!isBackground) setLoading(true);
    try {
      const { data } = await api.get<Board>(`/medellin-appointments/board?date=${date}`);
      setBoard(data);
    } catch (error: any) {
      if (!isBackground) toast.error("Error al cargar la agenda.");
    } finally {
      if (!isBackground) setLoading(false);
    }
  }, [date]);

  useEffect(() => {
    loadBoard();
  }, [loadBoard]);

  // Polling opcional cada 30s
  useEffect(() => {
    const interval = setInterval(() => loadBoard(true), 30000);
    return () => clearInterval(interval);
  }, [loadBoard]);

  const loadHistory = async (id: string) => {
    try {
      const { data } = await api.get<Board>(`/medellin-appointments/board?date=${date}&history=${id}`);
      setHistoryData(data.history || []);
    } catch {
      toast.error("Error al cargar historial");
    }
  };

  return {
    board,
    loading,
    date,
    setDate,
    search,
    setSearch,
    statusFilter,
    setStatusFilter,
    refresh: () => loadBoard(true),
    selectedAppointment,
    setSelectedAppointment,
    isEditorOpen,
    setIsEditorOpen,
    isStatusOpen,
    setIsStatusOpen,
    isHistoryOpen,
    setIsHistoryOpen,
    historyData,
    loadHistory,
  };
}