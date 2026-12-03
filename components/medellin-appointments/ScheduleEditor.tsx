"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X, CalendarX } from "lucide-react";

const DAYS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];

export function ScheduleEditor({ board, onRefresh }: any) {
 
  const [hours, setHours] = useState<any[]>(Array(7).fill({ start: 0, end: 0 }));
  const [closedDates, setClosedDates] = useState<string[]>([]);
  const [newDate, setNewDate] = useState("");
  const [loading, setLoading] = useState(false);

 
  useEffect(() => {
    if (board?.settings?.hours && board.settings.hours.length === 7) {
      setHours(board.settings.hours);
      setClosedDates(board.settings.closedDates || []);
    }
  }, [board]);

  const handleAddDate = () => {
    if (!newDate) return;
    if (closedDates.includes(newDate)) {
      toast.error("Esa fecha ya está en la lista");
      return;
    }
    setClosedDates([...closedDates, newDate].sort());
    setNewDate("");
  };

  const handleRemoveDate = (dateToRemove: string) => {
    setClosedDates(closedDates.filter((d) => d !== dateToRemove));
  };

  const handleSave = async () => {
    setLoading(true);
    try {
      const sanitizedHours = hours.map((h) => ({
        start: Number(h?.start ?? 0),
        end: Number(h?.end ?? 0),
      }));

      await api.patch("/medellin-appointments/settings", {
        hours: sanitizedHours,
        closedDates: closedDates || [],
      });

      toast.success("Horarios actualizados correctamente");
      
   
      if (onRefresh) onRefresh();
      
    } catch (e: any) {
      toast.error(e.response?.data?.message || "Error al guardar horarios");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-xl border bg-card p-6 space-y-8">
      <div className="space-y-4">
        <div>
          <h3 className="font-semibold text-lg">Horario Semanal</h3>
          <p className="text-sm text-muted-foreground">
            Define a qué hora abre y cierra la oficina de Medellín cada día.
          </p>
        </div>
        

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {hours.map((h, i) => (
            <div key={i} className="flex items-center gap-3 bg-muted/20 p-3 rounded-lg border">
             
              <span className="w-10 font-medium text-sm">{DAYS[i]}</span>
              
              <Input
                type="number"
                min={0}
                max={24}
                value={h?.start ?? 0}
                onChange={(e) => {
                  const newH = [...hours];
                  newH[i] = { ...newH[i], start: Number(e.target.value) };
                  setHours(newH);
                }}
                className="w-20"
              />
              
              <span className="text-muted-foreground text-sm">a</span>
              
              <Input
                type="number"
                min={0}
                max={24}
                value={h?.end ?? 0}
                onChange={(e) => {
                  const newH = [...hours];
                  newH[i] = { ...newH[i], end: Number(e.target.value) };
                  setHours(newH);
                }}
                className="w-20"
              />
              
              {(h?.start === 0 && h?.end === 0) && (
                <span className="text-xs text-muted-foreground">(Cerrado)</span>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <h3 className="font-semibold text-lg">Fechas Cerradas</h3>
          <p className="text-sm text-muted-foreground">
            Días festivos o fechas donde no se atenderá al público.
          </p>
        </div>

        <div className="flex gap-2 max-w-sm">
          <Input
            type="date"
            value={newDate}
            onChange={(e) => setNewDate(e.target.value)}
          />
          <Button variant="secondary" onClick={handleAddDate} disabled={!newDate}>
            Agregar
          </Button>
        </div>

        <div className="flex flex-wrap gap-2">
          {closedDates.length === 0 ? (
            <p className="text-sm text-muted-foreground italic">
              No hay fechas cerradas programadas.
            </p>
          ) : (
            closedDates.map((date) => (
              <div
                key={date}
                className="flex items-center gap-2 bg-destructive/10 text-destructive px-3 py-1 rounded-full text-sm border border-destructive/20"
              >
                <CalendarX className="h-3 w-3" />
                {date}
                <button
                  onClick={() => handleRemoveDate(date)}
                  className="hover:bg-destructive/20 rounded-full p-0.5 ml-1"
                >
                  <X className="h-3 w-3" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="flex justify-end pt-4 border-t">
        <Button onClick={handleSave} disabled={loading}>
          {loading ? "Guardando..." : "Guardar Cambios"}
        </Button>
      </div>
    </div>
  );
}