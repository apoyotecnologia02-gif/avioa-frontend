"use client";

import { useMemo, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Inbox,
  CalendarRange,
  CalendarDays,
  Clock,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Pencil,
  Trash2,
  Loader2,
  X,
  Users,
  SearchX,
} from "lucide-react";
import { LEAVE_TYPE_META, type LeaveRequest } from "@/types/leaves.types";
import { LeaveStatusBadge } from "./LeaveStatusBadge";
import {
  LeaveSearchInput,
  LeavesPagination,
  matchesLeaveSearch,
} from "./LeavesListControls";
import { isHoliday } from "@/lib/business-days";
import { formatHours } from "@/lib/leave-hours";
import { useAuth } from "@/hooks/useAuth";
import { hasModuleAccess } from "@/lib/permissions";
import { MarkNotTakenDialog } from "./MarkNotTakenDialog";
import { RevertNotTakenDialog } from "./RevertNotTakenDialog";
import { EditLeaveDialog } from "./EditLeaveDialog";
import { toast } from "sonner";
import { api } from "@/lib/axios";
import { RejectLeaveModal } from "./RejectLeaveModal";

interface TeamLeavesViewProps {
  leaves: LeaveRequest[];
  isLoading: boolean;
  onReviewClick: (leave: LeaveRequest) => void;
  onLeaveUpdated: () => void;
  onReject?: (id: string, comment?: string) => void;
  isRejecting?: boolean;
  canReject?: boolean;
}

function fmt(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("es-CO", {
    day: "numeric",
    month: "short",
  });
}

const MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];
const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

function toKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

const INBOX_PAGE_SIZE = 6;

export function TeamLeavesView({
  leaves,
  isLoading,
  onReviewClick,
  onLeaveUpdated,
  onReject,
  isRejecting,
  canReject,
}: TeamLeavesViewProps) {
  const { user } = useAuth();
  const canMarkNotTaken = hasModuleAccess(user, "LEAVE_MARK_NOT_TAKEN");
  const [notTakenTarget, setNotTakenTarget] = useState<LeaveRequest | null>(
    null,
  );

  const [revertTarget, setRevertTarget] = useState<LeaveRequest | null>(null);
  const [editTarget, setEditTarget] = useState<LeaveRequest | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [inboxSearch, setInboxSearch] = useState("");
  const [inboxPage, setInboxPage] = useState(1);
  const [rejectTarget, setRejectTarget] = useState<LeaveRequest | null>(null);

  const puedeMarcarComoNoTomada = (leave: LeaveRequest) => {
    const puede =
      canMarkNotTaken &&
      leave.status === "APPROVED" &&
      leave.type === "VACACIONES" &&
      !leave.esCompensada &&
      !leave.notTaken &&
      new Date(leave.startDate) > new Date();

    return puede;
  };

  const puedeRevertir = (leave: LeaveRequest) => {
    return canMarkNotTaken && !!leave.notTaken;
  };

  const puedeEleminarLeave = hasModuleAccess(user, "DELETE_LEAVE");

  const pending = leaves.filter((l) => l.status === "PENDING");

  const sortedAndFilteredLeaves = useMemo(() => {
    return [...leaves]
      .filter((leave) =>
        matchesLeaveSearch(leave, inboxSearch, { includeUser: true }),
      )
      .sort((a, b) => {
        if (a.status === "PENDING" && b.status !== "PENDING") return -1;
        if (a.status !== "PENDING" && b.status === "PENDING") return 1;
        return 0;
      });
  }, [leaves, inboxSearch]);

  const inboxTotalPages = Math.max(
    1,
    Math.ceil(sortedAndFilteredLeaves.length / INBOX_PAGE_SIZE),
  );
  const safeInboxPage = Math.min(inboxPage, inboxTotalPages);
  const paginatedInboxLeaves = useMemo(() => {
    const start = (safeInboxPage - 1) * INBOX_PAGE_SIZE;
    return sortedAndFilteredLeaves.slice(start, start + INBOX_PAGE_SIZE);
  }, [sortedAndFilteredLeaves, safeInboxPage]);

  const handleInboxSearchChange = (value: string) => {
    setInboxSearch(value);
    setInboxPage(1);
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await api.delete(`/leaves/${id}/delete`, {
        skip401Redirect: true,
      });

      toast.success("Ausencia eliminada exitosamente");
      onLeaveUpdated();
    } catch (error) {
      toast.error("No se pudo eliminar la ausencia");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <Tabs defaultValue="inbox" className="w-full">
      <TabsList>
        <TabsTrigger value="inbox" className="gap-1.5">
          <Inbox className="h-4 w-4" />
          Bandeja
          {pending.length > 0 && (
            <span className="ml-1 rounded-full bg-amber-100 px-1.5 text-xs text-amber-700 dark:bg-amber-900/30 dark:text-amber-400">
              {pending.length}
            </span>
          )}
        </TabsTrigger>
        <TabsTrigger value="calendar" className="gap-1.5">
          <CalendarRange className="h-4 w-4" />
          Calendario de equipo
        </TabsTrigger>
      </TabsList>

      {/* --- BANDEJA --- */}
      <TabsContent value="inbox" className="mt-4">
        {isLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-xl" />
            ))}
          </div>
        ) : leaves.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-12 text-center">
            <Inbox className="mb-2 h-8 w-8 text-muted-foreground/50" />
            <p className="text-sm font-medium">No hay solicitudes</p>
            <p className="text-xs text-muted-foreground">
              Cuando tu equipo solicite ausencias, aparecerán aquí.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <LeaveSearchInput
              value={inboxSearch}
              onChange={handleInboxSearchChange}
              placeholder="Buscar por colaborador, tipo, estado o motivo..."
            />

            {paginatedInboxLeaves.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed py-10 text-center">
                <SearchX className="mb-2 h-7 w-7 text-muted-foreground/50" />
                <p className="text-sm font-medium">
                  No se encontraron solicitudes
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Intenta con otro término de búsqueda.
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="mt-3 h-8 text-xs"
                  onClick={() => handleInboxSearchChange("")}
                >
                  Limpiar búsqueda
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Pendientes primero */}
                {paginatedInboxLeaves.map((leave) => {
                  const meta = LEAVE_TYPE_META[leave.type];
                  return (
                    <div
                      key={leave.leaveRequestId}
                      className="flex items-center gap-3 rounded-xl border bg-card p-3"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-medium text-primary">
                        {leave.user?.name?.charAt(0) ?? "?"}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium">
                            {leave.user?.name}
                          </p>
                          <span
                            className={`h-2 w-2 rounded-full ${meta.dot}`}
                          />
                          <span className="truncate text-xs text-muted-foreground">
                            {meta.short}
                          </span>

                          {leave.esCompensada && (
                            <span
                              className="rounded-full border border-dashed border-sky-500/60 bg-sky-50 px-1.5 text-[10px] font-medium text-sky-700 dark:bg-sky-900/20 dark:text-sky-300"
                              title="Días compensados: no genera ausencia"
                            >
                              Compensada
                            </span>
                          )}

                          {leave.isPartialDay && (
                            <span
                              className="rounded-full border border-purple-500/60 bg-purple-50 px-1.5 text-[10px] font-medium text-purple-700 dark:bg-purple-900/20 dark:text-purple-300"
                              title={`Ausencia parcial: ${leave.startTime} – ${leave.endTime}`}
                            >
                              Parcial
                            </span>
                          )}

                          {leave.notTaken && (
                            <span
                              className="rounded-full border border-slate-400/60 bg-slate-50 px-1.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800/40 dark:text-slate-300"
                              title={leave.notTaken.reason}
                            >
                              No tomada
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {leave.isPartialDay ? (
                            <>
                              {fmt(leave.startDate)} · {leave.startTime} –{" "}
                              {leave.endTime} ·{" "}
                              {formatHours(leave.totalHours ?? 0)}
                            </>
                          ) : (
                            <>
                              {fmt(leave.startDate)} – {fmt(leave.endDate)} ·{" "}
                              {leave.businessDays}d
                            </>
                          )}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1"
                        onClick={() => setEditTarget(leave)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      {leave.status === "PENDING" ? (
                        <Button size="sm" onClick={() => onReviewClick(leave)}>
                          Revisar
                        </Button>
                      ) : (
                        <LeaveStatusBadge status={leave.status} />
                      )}
                      {puedeMarcarComoNoTomada(leave) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 gap-1 px-2 text-[11px] text-muted-foreground hover:text-destructive"
                          onClick={() => setNotTakenTarget(leave)}
                        >
                          <RotateCcw className="h-3 w-3" />
                          No se tomó
                        </Button>
                      )}

                      {puedeRevertir(leave) && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-6 gap-1 px-2 text-[11px] text-muted-foreground hover:text-primary"
                          onClick={() => setRevertTarget(leave)}
                        >
                          <RotateCcw className="h-3 w-3" />
                          Revertir no tomada
                        </Button>
                      )}

                      {puedeEleminarLeave && (
                        <Button
                          size="sm"
                          variant="destructive"
                          className="gap-1"
                          onClick={() => handleDelete(leave.leaveRequestId)}
                          disabled={deletingId === leave.leaveRequestId}
                        >
                          {deletingId === leave.leaveRequestId ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          Eliminar
                        </Button>
                      )}

                      {leave.status === "APPROVED" && canReject && onReject && (
                        <div className="mt-2 flex justify-end">
                          <Button
                            variant="ghost"
                            size="sm"
                            className="h-7 text-xs text-muted-foreground hover:text-rose-600"
                            onClick={() => setRejectTarget(leave)}
                            disabled={isRejecting}
                          >
                            <X className="mr-1 h-3 w-3" />
                            Rechazar
                          </Button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            <LeavesPagination
              page={safeInboxPage}
              totalPages={inboxTotalPages}
              totalItems={sortedAndFilteredLeaves.length}
              pageSize={INBOX_PAGE_SIZE}
              onPageChange={setInboxPage}
            />
          </div>
        )}
      </TabsContent>

      {/* --- CALENDARIO DE EQUIPO --- */}
      <TabsContent value="calendar" className="mt-4">
        <TeamCalendar leaves={leaves} onReviewClick={onReviewClick} />
      </TabsContent>

      {notTakenTarget && (
        <MarkNotTakenDialog
          leaveRequestId={notTakenTarget.leaveRequestId}
          nombreColaborador={notTakenTarget.user?.name ?? "el colaborador"}
          businessDays={notTakenTarget.businessDays}
          open={!!notTakenTarget}
          onOpenChange={(open: any) => !open && setNotTakenTarget(null)}
          onSuccess={onLeaveUpdated}
        />
      )}

      {editTarget && (
        <EditLeaveDialog
          leave={editTarget}
          open={!!editTarget}
          onOpenChange={(open) => !open && setEditTarget(null)}
          onSuccess={() => {
            onLeaveUpdated();
          }}
        />
      )}

      {revertTarget && (
        <RevertNotTakenDialog
          leaveRequestId={revertTarget.leaveRequestId}
          nombreColaborador={revertTarget.user?.name ?? "el colaborador"}
          businessDays={revertTarget.businessDays}
          open={!!revertTarget}
          onOpenChange={(open) => !open && setRevertTarget(null)}
          onSuccess={onLeaveUpdated}
        />
      )}

      <RejectLeaveModal
        leave={rejectTarget}
        open={!!rejectTarget}
        onOpenChange={(open) => {
          if (!open) setRejectTarget(null);
        }}
        onConfirm={async (comment) => {
          if (!rejectTarget || !onReject) return;
          await onReject(rejectTarget.leaveRequestId, comment);
          setRejectTarget(null);
        }}
        isRejecting={isRejecting}
      />
    </Tabs>
  );
}

function fmtFullDate(d: Date) {
  const weekday = d.toLocaleDateString("es-CO", { weekday: "long" });
  const dayMonth = d.toLocaleDateString("es-CO", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return {
    weekday: weekday.charAt(0).toUpperCase() + weekday.slice(1),
    dayMonth,
  };
}

function DayLeaveItem({
  leave,
  compensated = false,
  onReviewClick,
}: {
  leave: LeaveRequest;
  compensated?: boolean;
  onReviewClick?: (leave: LeaveRequest) => void;
}) {
  const meta = LEAVE_TYPE_META[leave.type];
  const initial = leave.user?.name?.charAt(0)?.toUpperCase() ?? "?";
  const sameDay =
    new Date(leave.startDate).toDateString() ===
    new Date(leave.endDate).toDateString();

  return (
    <div
      className={`rounded-lg border p-3 transition-colors ${
        compensated
          ? "border-dashed border-sky-500/60 bg-sky-50/40 dark:bg-sky-900/10"
          : "bg-background/60"
      }`}
    >
      <div className="flex items-start gap-2.5">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
            compensated
              ? "border border-dashed border-sky-500/70 bg-sky-50 text-sky-700 dark:bg-sky-900/20 dark:text-sky-300"
              : `${meta.accent} border`
          }`}
        >
          {initial}
        </div>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium leading-tight">
                {leave.user?.name ?? "Colaborador"}
              </p>
              {(leave.user?.position || leave.user?.department) && (
                <p className="truncate text-xs text-muted-foreground">
                  {[leave.user?.position, leave.user?.department]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border bg-muted/40 px-2 py-0.5 text-[11px] font-medium text-foreground">
              <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
              {meta.short}
            </span>

            <LeaveStatusBadge status={leave.status} />

            {leave.isPartialDay && (
              <span
                className="rounded-full border border-purple-500/60 bg-purple-50 px-1.5 py-0.5 text-[10px] font-medium text-purple-700 dark:bg-purple-900/20 dark:text-purple-300"
                title={`Ausencia parcial: ${leave.startTime} – ${leave.endTime}`}
              >
                Parcial
              </span>
            )}

            {leave.notTaken && (
              <span
                className="rounded-full border border-slate-400/60 bg-slate-50 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 dark:bg-slate-800/40 dark:text-slate-300"
                title={leave.notTaken.reason}
              >
                No tomada
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 pt-0.5 text-xs text-muted-foreground">
            {leave.isPartialDay ? (
              <>
                <Clock className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {leave.startTime} – {leave.endTime} ·{" "}
                  {formatHours(leave.totalHours ?? 0)}
                </span>
              </>
            ) : (
              <>
                <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {sameDay
                    ? fmt(leave.startDate)
                    : `${fmt(leave.startDate)} – ${fmt(leave.endDate)}`}{" "}
                  · {leave.businessDays}{" "}
                  {leave.businessDays === 1 ? "día" : "días"}
                </span>
              </>
            )}
          </div>

          {leave.reason && leave.reason.trim().length > 0 && (
            <p
              className="line-clamp-2 border-t border-border/50 pt-1.5 text-xs text-muted-foreground"
              title={leave.reason}
            >
              {leave.reason}
            </p>
          )}

          {leave.status === "PENDING" && onReviewClick && (
            <div className="pt-1">
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => onReviewClick(leave)}
              >
                Revisar solicitud
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function TeamCalendar({
  leaves,
  onReviewClick,
}: {
  leaves: LeaveRequest[];
  onReviewClick?: (leave: LeaveRequest) => void;
}) {
  const [cursor, setCursor] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const todayKey = toKey(new Date());

  const dayMap = useMemo(() => {
    const map = new Map<string, LeaveRequest[]>();

    for (const leave of leaves) {
      if (leave.status === "REJECTED" || leave.status === "CANCELLED") continue;
      const start = new Date(leave.startDate);
      const end = new Date(leave.endDate);
      const cur = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate(),
      );

      while (cur <= end) {
        const k = toKey(cur);
        if (!map.has(k)) map.set(k, []);
        map.get(k)!.push(leave);
        cur.setDate(cur.getDate() + 1);
      }
    }

    return map;
  }, [leaves]);

  const cells = useMemo(() => {
    const firstDay = new Date(year, month, 1);
    const startOffset = (firstDay.getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const arr: Array<Date | null> = [];

    for (let i = 0; i < startOffset; i++) arr.push(null);
    for (let d = 1; d <= daysInMonth; d++) arr.push(new Date(year, month, d));
    return arr;
  }, [year, month]);

  const selectedKey = selectedDate ? toKey(selectedDate) : null;
  const selectedLeaves = useMemo(() => {
    if (!selectedKey) return { absent: [], compensated: [] };
    const people = dayMap.get(selectedKey) ?? [];
    const sortByPendingThenName = (a: LeaveRequest, b: LeaveRequest) => {
      if (a.status === "PENDING" && b.status !== "PENDING") return -1;
      if (a.status !== "PENDING" && b.status === "PENDING") return 1;
      return (a.user?.name ?? "").localeCompare(b.user?.name ?? "", "es");
    };
    return {
      absent: people.filter((p) => !p.esCompensada).sort(sortByPendingThenName),
      compensated: people
        .filter((p) => p.esCompensada)
        .sort(sortByPendingThenName),
    };
  }, [dayMap, selectedKey]);

  const selectedFormatted = selectedDate ? fmtFullDate(selectedDate) : null;
  const selectedIsWeekend = selectedDate
    ? selectedDate.getDay() === 0 || selectedDate.getDay() === 6
    : false;
  const selectedIsHoliday = selectedDate ? isHoliday(selectedDate) : false;

  return (
    <div
      className={
        selectedDate
          ? "grid gap-4 lg:grid-cols-[minmax(0,1fr)_350px] items-start"
          : ""
      }
    >
      <div className="rounded-xl border bg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-medium">
            {MONTHS[month]} {year}
          </p>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-7 w-7"
              onClick={() => setCursor(new Date(year, month - 1, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-7 w-7"
              onClick={() => setCursor(new Date(year, month + 1, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>

        <div className="mb-1 grid grid-cols-7 gap-1">
          {WEEKDAYS.map((d, i) => (
            <div
              key={i}
              className="text-center text-xs font-medium text-muted-foreground"
            >
              {d}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {cells.map((date, i) => {
            if (!date) return <div key={i} />;
            const k = toKey(date);
            const people = dayMap.get(k) ?? [];

            const absent = people.filter((p) => !p.esCompensada);
            const compensated = people.filter((p) => p.esCompensada);

            const weekend = date.getDay() === 0 || date.getDay() === 6;
            const holiday = isHoliday(date);
            const isToday = k === todayKey;
            const isSelected = k === selectedKey;

            return (
              <button
                key={i}
                type="button"
                aria-pressed={isSelected}
                aria-label={`${date.getDate()} de ${MONTHS[month]} de ${year}${
                  absent.length > 0
                    ? `, ${absent.length} ${absent.length === 1 ? "persona ausente" : "personas ausentes"}`
                    : ""
                }`}
                onClick={() =>
                  setSelectedDate((prev) =>
                    prev && toKey(prev) === k ? null : date,
                  )
                }
                className={`flex min-h-[56px] flex-col items-start rounded-lg border p-1.5 text-left text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                  isSelected
                    ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                    : weekend || holiday
                      ? "border-transparent bg-muted/30 hover:border-border/60 hover:bg-muted/50"
                      : "border-border/50 hover:border-border hover:bg-muted/40"
                }`}
              >
                <span
                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] leading-none ${
                    isSelected
                      ? "bg-primary font-semibold text-primary-foreground"
                      : isToday
                        ? "bg-primary/15 font-semibold text-primary"
                        : "text-muted-foreground"
                  }`}
                >
                  {date.getDate()}
                </span>
                <div className="mt-1 flex flex-wrap gap-0.5">
                  {absent.slice(0, 3).map((p, j) => {
                    const meta = LEAVE_TYPE_META[p.type];
                    return (
                      <span
                        key={`a-${j}`}
                        className={`flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-medium ${meta.accent}`}
                        title={`${p.user?.name} · ${meta.short} (ausente)`}
                      >
                        {p.user?.name?.charAt(0)?.toUpperCase() ?? "?"}
                      </span>
                    );
                  })}
                  {absent.length > 3 && (
                    <span className="text-[9px] leading-4 text-muted-foreground">
                      +{absent.length - 3}
                    </span>
                  )}

                  {compensated.slice(0, 2).map((p, j) => (
                    <span
                      key={`c-${j}`}
                      className="flex h-4 w-4 items-center justify-center rounded-full border border-dashed border-sky-500/70 text-[9px] font-medium text-sky-700 dark:text-sky-300"
                      title={`${p.user?.name} · Día compensado (no ausente)`}
                    >
                      {p.user?.name?.charAt(0)?.toUpperCase() ?? "?"}
                    </span>
                  ))}
                  {compensated.length > 2 && (
                    <span className="text-[9px] leading-4 text-muted-foreground">
                      +{compensated.length - 2}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-4 border-t pt-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-1.5">
            <span className="flex h-4 w-4 items-center justify-center rounded-full bg-primary/20 text-[9px] font-medium text-primary">
              A
            </span>
            <span>Ausente</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="flex h-4 w-4 items-center justify-center rounded-full border border-dashed border-sky-500/70 text-[9px] font-medium text-sky-700 dark:text-sky-300">
              C
            </span>
            <span>Día compensado (no ausente)</span>
          </div>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Haz clic en un día para ver el detalle de las personas ausentes. Los
          días compensados no representan ausencia del colaborador; solo indican
          que decidió disfrutar esos días en dinero.
        </p>
      </div>

      {/* Panel lateral con el detalle del día seleccionado */}
      {selectedDate && selectedFormatted && (
        <aside
          aria-label={`Ausencias del ${selectedFormatted.dayMonth}`}
          className="rounded-xl border bg-card p-4 shadow-sm animate-in fade-in slide-in-from-right-2 duration-200 lg:sticky lg:top-4"
        >
          <div className="flex items-start justify-between gap-2 border-b pb-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-muted-foreground">
                  {selectedFormatted.weekday}
                </span>
                {selectedIsHoliday && (
                  <span className="rounded-full border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Festivo
                  </span>
                )}
                {!selectedIsHoliday && selectedIsWeekend && (
                  <span className="rounded-full border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                    Fin de semana
                  </span>
                )}
              </div>
              <h3 className="text-sm font-semibold leading-snug">
                {selectedFormatted.dayMonth}
              </h3>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 shrink-0"
              aria-label="Cerrar detalle del día"
              onClick={() => setSelectedDate(null)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {selectedLeaves.absent.length === 0 &&
          selectedLeaves.compensated.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-8 text-center mt-3 px-4">
              <Users className="mb-2 h-7 w-7 text-muted-foreground/50" />
              <p className="text-sm font-medium">Sin ausencias</p>
              <p className="mt-0.5 text-xs text-muted-foreground">
                No hay personas ausentes registradas para este día.
              </p>
            </div>
          ) : (
            <div className="mt-3 max-h-[460px] space-y-4 overflow-y-auto pr-1">
              {selectedLeaves.absent.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-muted-foreground">
                      Ausentes
                    </p>
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-foreground">
                      {selectedLeaves.absent.length}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {selectedLeaves.absent.map((leave) => (
                      <DayLeaveItem
                        key={leave.leaveRequestId}
                        leave={leave}
                        onReviewClick={onReviewClick}
                      />
                    ))}
                  </div>
                </div>
              )}

              {selectedLeaves.compensated.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-medium text-sky-700 dark:text-sky-300">
                      Días compensados (no ausentes)
                    </p>
                    <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[11px] font-medium text-sky-700 dark:bg-sky-900/30 dark:text-sky-300">
                      {selectedLeaves.compensated.length}
                    </span>
                  </div>
                  <div className="space-y-2">
                    {selectedLeaves.compensated.map((leave) => (
                      <DayLeaveItem
                        key={leave.leaveRequestId}
                        leave={leave}
                        compensated
                        onReviewClick={onReviewClick}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </aside>
      )}
    </div>
  );
}
