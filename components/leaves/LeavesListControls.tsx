"use client";

import { ChevronLeft, ChevronRight, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  LEAVE_STATUS_META,
  LEAVE_TYPE_META,
  type LeaveRequest,
} from "@/types/leaves.types";

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function formatSearchDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function matchesLeaveSearch(
  leave: LeaveRequest,
  rawQuery: string,
  options?: { includeUser?: boolean },
): boolean {
  const query = normalizeText(rawQuery.trim());
  if (!query) return true;

  const typeMeta = LEAVE_TYPE_META[leave.type];
  const statusMeta = LEAVE_STATUS_META[leave.status];

  const fields: Array<string | null | undefined> = [
    typeMeta?.label,
    typeMeta?.short,
    statusMeta?.label,
    leave.reason,
    leave.comment,
    formatSearchDate(leave.startDate),
    formatSearchDate(leave.endDate),
    leave.esCompensada ? "compensada" : undefined,
    leave.isPartialDay ? "parcial" : undefined,
    leave.notTaken ? "no tomada" : undefined,
  ];

  if (options?.includeUser) {
    fields.push(
      leave.user?.name,
      leave.user?.email,
      leave.user?.position,
      leave.user?.department,
    );
  }

  return fields.some((field) =>
    field ? normalizeText(field).includes(query) : false,
  );
}

interface LeaveSearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}

export function LeaveSearchInput({
  value,
  onChange,
  placeholder = "Buscar solicitudes...",
  className = "",
}: LeaveSearchInputProps) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        type="text"
        role="searchbox"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className="h-9 pl-9 pr-9 text-sm"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange("")}
          aria-label="Limpiar búsqueda"
          className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

interface LeavesPaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
}

export function LeavesPagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: LeavesPaginationProps) {
  if (totalItems === 0) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, totalItems);

  return (
    <div className="mt-4 flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-center sm:justify-between">
      <p className="text-xs text-muted-foreground">
        Mostrando {start}–{end} de {totalItems}{" "}
        {totalItems === 1 ? "solicitud" : "solicitudes"} · Página {page} de{" "}
        {totalPages}
      </p>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1 px-2.5 text-xs"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Anterior
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-8 gap-1 px-2.5 text-xs"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          Siguiente
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}
