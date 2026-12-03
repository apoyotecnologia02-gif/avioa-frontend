"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { format } from "date-fns";
import { es } from "date-fns/locale";

export function AppointmentHistory({ open, onClose, events }: any) {
  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader><DialogTitle>Historial de la Cita</DialogTitle></DialogHeader>
        <div className="space-y-4 mt-4">
          {events.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center">No hay historial registrado.</p>
          ) : (
            events.map((e: any) => (
              <div key={e.id} className="border-l-2 border-primary pl-4 py-1">
                <p className="text-sm font-semibold">{e.action}</p>
                <p className="text-xs text-muted-foreground">Por {e.by} el {format(new Date(e.at), "dd MMM yyyy, HH:mm", { locale: es })}</p>
              </div>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}