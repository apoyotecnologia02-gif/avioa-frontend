"use client";

import { LEAVE_TYPE_META, LeaveRequest, LeaveType } from "@/types/leaves.types";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Switch } from "../ui/switch";
import { Input } from "../ui/input";
import { Textarea } from "../ui/textarea";
import { Button } from "../ui/button";
import { Loader2 } from "lucide-react";
import { api } from "@/lib/axios";

interface EditLeaveDialogProps {
  leave: LeaveRequest;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

function toDateInput(date: string | Date): string {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function EditLeaveDialog({
  leave,
  open,
  onOpenChange,
  onSuccess,
}: EditLeaveDialogProps) {
  const [type, setType] = useState<LeaveType>(leave.type);
  const [esCompensada, setEsCompensada] = useState(
    leave.type === "VACACIONES" ? !!leave.esCompensada : false,
  );

  const [compensatedDays, setCompensatedDays] = useState<number>(
    leave.businessDays || 1,
  );

  const [startDate, setStartDate] = useState(toDateInput(leave.startDate));
  const [endDate, setEndDate] = useState(toDateInput(leave.endDate));
  const [startTime, setStartTime] = useState(leave.startTime ?? "");
  const [endTime, setEndTime] = useState(leave.endTime ?? "");
  const [reason, setReason] = useState(leave.reason ?? "");
  const [attachmentUrl, setAttachmentUrl] = useState(leave.attachmentUrl ?? "");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType(leave.type);
    setEsCompensada(leave.type === "VACACIONES" ? !!leave.esCompensada : false);
    setCompensatedDays(leave.businessDays || 1);
    setStartDate(toDateInput(leave.startDate));
    setEndDate(toDateInput(leave.endDate));
    setStartTime(leave.startTime ?? "");
    setEndTime(leave.endTime ?? "");
    setReason(leave.reason ?? "");
    setAttachmentUrl(leave.attachmentUrl ?? "");
  }, [open, leave]);

  const isVacaciones = type === "VACACIONES";
  const showCompensatedFields = isVacaciones && esCompensada;
  const showDates = !showCompensatedFields;
  const showHours = showDates && !isVacaciones && startDate === endDate;

  useEffect(() => {
    if (!isVacaciones) setEsCompensada(false);
  }, [isVacaciones]);

  useEffect(() => {
    if (!showHours) {
      setStartTime("");
      setEndTime("");
    }
  }, [showHours]);

  const canSubmit = useMemo(() => {
    if (!reason.trim()) return false;
    if (showCompensatedFields) return compensatedDays >= 1;
    if (!startDate || !endDate) return false;
    if (endDate < startDate) return false;
    return true;
  }, [reason, showCompensatedFields, compensatedDays, startDate, endDate]);

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const payload: Record<string, unknown> = {
        type,
        reason: reason.trim(),
        attachmentUrl: attachmentUrl.trim() || null,
      };

      if (isVacaciones) {
        payload.esCompensada = esCompensada;
        if (esCompensada) {
          payload.compensatedDays = compensatedDays;
        }
      }

      if (!showCompensatedFields) {
        payload.startDate = startDate;
        payload.endDate = endDate;
        if (!isVacaciones && startTime && endTime) {
          payload.startTime = startTime;
          payload.endTiime = endTime;
        }
      }

      const res = await api.patch(
        `/leaves/${leave.leaveRequestId}/edit`,
        payload,
        { skip401Redirect: true },
      );

      const data = await res.data;

      toast.success("Solicitud actualizada correctamente");
      onOpenChange(false);
      onSuccess();
    } catch (err: any) {
      toast.error(err?.message ?? "Error al editar la solicitud");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar solicitud de ausencia</DialogTitle>
          <DialogDescription>
            Colaborador: <strong>{leave.user?.name ?? "—"}</strong>. Si el
            cambio afecta el tipo o las fechas, la solicitud vuelve al flujo de
            aprobación correspondiente.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Tipo de ausencia</Label>
            <Select value={type} onValueChange={(v) => setType(v as LeaveType)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(LEAVE_TYPE_META) as LeaveType[]).map((t) => (
                  <SelectItem key={t} value={t}>
                    {LEAVE_TYPE_META[t].short}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isVacaciones && (
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="pr-3">
                <Label className="text-sm">¿Es compensada?</Label>
                <p className="text-xs text-muted-foreground">
                  Al activarlo, la solicitud requiere validación de RRHH.
                </p>
              </div>
              <Switch
                checked={esCompensada}
                onCheckedChange={setEsCompensada}
              />
            </div>
          )}

          {showCompensatedFields && (
            <div className="space-y-1.5">
              <Label>Días a compensar</Label>
              <Input
                type="number"
                min={1}
                value={compensatedDays}
                onChange={(e) =>
                  setCompensatedDays(
                    Math.max(1, parseInt(e.target.value || "1", 10)),
                  )
                }
              />
            </div>
          )}

          {showDates && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Fecha inicio</Label>
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Fecha fin</Label>
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </div>
            </div>
          )}

          {showHours && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Hora inicio</Label>
                <Input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Hora fin</Label>
                <Input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <Label>Motivo</Label>
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={500}
              rows={3}
            />
            <p className="text-right text-xs text-muted-foreground">
              {reason.length}/500
            </p>
          </div>

          <div className="space-y-1.5">
            <Label>URL adjunto (opcional)</Label>
            <Input
              type="url"
              value={attachmentUrl}
              onChange={(e) => setAttachmentUrl(e.target.value)}
              placeholder="https://..."
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={submitting}
          >
            Cancelar
          </Button>
          <Button onClick={handleSubmit} disabled={!canSubmit || submitting}>
            {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Guardar cambios
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
