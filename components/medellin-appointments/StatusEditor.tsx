"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/lib/axios";
import { toast } from "sonner";
import { STATUSES } from "@/lib/medellin-appointments/types";

export function StatusEditor({ open, onClose, appointment, isManager, onRefresh }: any) {
  const [status, setStatus] = useState("");
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && appointment) {
      setStatus(isManager ? appointment.status : "Cancelada");
      setNote(appointment.receptionNote || "");
    }
  }, [open, appointment, isManager]);

  const handleSave = async () => {
    setLoading(true);
    try {
      await api.patch(`/medellin-appointments/${appointment.id}/status`, {
        revision: appointment.revision,
        status,
        receptionNote: note
      });
      toast.success("Estado actualizado");
      onRefresh();
      onClose();
    } catch (e: any) {
      toast.error(e.response?.data?.message || "Error al cambiar estado");
    } finally {
      setLoading(false);
    }
  };

  if (!isManager) {
    return (
      <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
        <DialogContent>
          <DialogHeader><DialogTitle>Cancelar Cita</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">¿Estás seguro de que deseas cancelar esta cita?</p>
          <DialogFooter>
            <Button variant="outline" onClick={onClose}>Volver</Button>
            <Button variant="destructive" onClick={handleSave} disabled={loading}>Sí, cancelar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Actualizar Estado</DialogTitle></DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-2">
            <Label>Nuevo Estado</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Nota de recepción</Label>
            <Textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Ej: Llegó con equipaje extra..." />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleSave} disabled={loading}>Guardar Cambios</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}