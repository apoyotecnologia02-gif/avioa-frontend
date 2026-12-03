"use client";

import { Search, Calendar, Clock, Edit, Activity, History } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Appointment, STATUSES } from "@/lib/medellin-appointments/types";

export function AppointmentList({ rows, search, onSearch, status, onStatusFilter, onEdit, onStatus, onHistory }: any) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-4 items-center bg-muted/30 p-3 rounded-lg border">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar cliente o asesor..." className="pl-9" value={search} onChange={e => onSearch(e.target.value)} />
        </div>
        <Select value={status} onValueChange={onStatusFilter}>
          <SelectTrigger className="w-[180px]"><SelectValue placeholder="Estado" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos los estados</SelectItem>
            {STATUSES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {rows.length === 0 ? (
        <div className="text-center py-10 text-muted-foreground bg-muted/20 border border-dashed rounded-lg">
          No hay citas para esta selección.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {rows.map((row: Appointment) => (
            <div key={row.id} className="rounded-xl border bg-card p-4 space-y-3 shadow-sm hover:shadow-md transition-all">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="font-semibold">{row.client}</h3>
                  <p className="text-sm text-muted-foreground">{row.advisorName}</p>
                </div>
                <Badge variant={row.status === "Cancelada" ? "destructive" : "default"}>{row.status}</Badge>
              </div>
              
              <div className="flex gap-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {row.date}</span>
                <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {row.time}</span>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t mt-2">
                <Button variant="outline" size="sm" className="flex-1" onClick={() => onEdit(row)}><Edit className="h-3 w-3 mr-1" /> Editar</Button>
                <Button variant="outline" size="sm" className="flex-1" onClick={() => onStatus(row)}><Activity className="h-3 w-3 mr-1" /> Estado</Button>
                <Button variant="ghost" size="icon" className="shrink-0" onClick={() => onHistory(row)}><History className="h-4 w-4" /></Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}