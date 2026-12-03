"use client";

import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { api } from "@/lib/axios";
import { toast } from "sonner";
import { REASONS, Modality } from "@/lib/medellin-appointments/types";

export function AppointmentEditor({ open, onClose, initialData, slots, onRefresh }: any) {
  const [form, setForm] = useState<any>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      setForm({
        date: initialData?.date || "",
        time: initialData?.time || "",
        office: initialData?.office || "Medellín",
        client: initialData?.client || "",
        phone: initialData?.phone || "",
        reason: initialData?.reason || "Asesoría de viaje",
        people: initialData?.people || 1,
        notes: initialData?.notes || "",
        modality: initialData?.modality || "Presencial",
        quotation: initialData?.quotation || "",
        id: initialData?.id,
        revision: initialData?.revision,
      });
    }
  }, [open, initialData]);

  const isEdit = !!form.id;

  const handleSave = async () => {
    setLoading(true);
    try {
      if (isEdit) {
        await api.patch(`/medellin-appointments/${form.id}`, form);
      } else {
        await api.post("/medellin-appointments", form);
      }
      toast.success(isEdit ? "Cita actualizada" : "Cita creada");
      onRefresh();
      onClose();
    } catch (e: any) {
      toast.error(e.response?.data?.message || "Error al guardar");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>{isEdit ? "Editar Cita" : "Nueva Cita"}</DialogTitle></DialogHeader>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Fecha</Label>
            <Input type="date" value={form.date} onChange={e => setForm({...form, date: e.target.value})} disabled={isEdit} />
          </div>
          <div className="space-y-2">
            <Label>Hora</Label>
            <Select value={form.time} onValueChange={v => setForm({...form, time: v})}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {slots.map((s: string) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 col-span-2">
            <Label>Cliente</Label>
            <Input value={form.client} onChange={e => setForm({...form, client: e.target.value})} />
          </div>
          <div className="space-y-2">
            <Label>Teléfono</Label>
            <Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} />
          </div>
          <div className="space-y-2">
            <Label>Personas</Label>
            <Input type="number" value={form.people} onChange={e => setForm({...form, people: Number(e.target.value)})} />
          </div>
          <div className="space-y-2">
            <Label>Motivo</Label>
            <Select value={form.reason} onValueChange={v => setForm({...form, reason: v})}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>{REASONS.map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Modalidad</Label>
            <Select value={form.modality} onValueChange={v => setForm({...form, modality: v})}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="Presencial">Presencial</SelectItem>
                <SelectItem value="Virtual">Virtual</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2 col-span-2">
            <Label>Notas</Label>
            <Textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={handleSave} disabled={loading}>{loading ? "Guardando..." : "Guardar"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}