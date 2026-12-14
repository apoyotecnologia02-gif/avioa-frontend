"use client";

import { useState } from "react";
import { CalendarDays, MapPin, RefreshCw, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useMedellinAppointments } from "@/hooks/useMedellinAppointments";
import { AppointmentList } from "./AppointmentList";
import { AppointmentEditor } from "./AppointmentEditor";
import { StatusEditor } from "./StatusEditor";
import { ScheduleEditor } from "./ScheduleEditor";
import { AppointmentHistory } from "./AppointmentHistory";
import { Appointment } from "@/lib/medellin-appointments/types";
import { GoogleCalendarConfig } from "./GoogleCalendarConfig";
import { useAuthStore } from "@/store/authStore";

export default function MedellinAppointmentsPage() {
  const h = useMedellinAppointments();
  const [activeTab, setActiveTab] = useState("book");

  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "ADMIN";

  if (h.loading && !h.board) {
    return (
      <div className="flex h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!h.board) {
    return (
      <div className="p-10 text-center space-y-4">
        <p className="text-destructive font-semibold">
          No se pudo cargar la agenda.
        </p>
        <Button onClick={h.refresh}>Reintentar</Button>
      </div>
    );
  }

  const currentRows = activeTab === "mine" ? h.board.upcoming : h.board.rows;

  const filteredRows = currentRows.filter((r: Appointment) => {
    const matchesSearch =
      r.client.toLowerCase().includes(h.search.toLowerCase()) ||
      r.advisorName.toLowerCase().includes(h.search.toLowerCase());
    const matchesStatus =
      h.statusFilter === "all" || r.status === h.statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 p-4 sm:p-6">
      <header className="space-y-3 rounded-2xl border bg-card p-5 sm:p-8">
        <p className="flex items-center gap-2 text-sm font-medium text-primary">
          <CalendarDays className="h-5 w-5" /> Citas Medellín · aVioa
        </p>
        <h1 className="text-2xl font-bold sm:text-3xl">
          Una cita, todo preparado.
        </h1>
        <p className="max-w-3xl text-sm text-muted-foreground">
          Agenda la visita de tu pasajero y coordina la atención con Sandra
          Taborda, responsable de Medellín.
        </p>
        <p className="flex items-start gap-2 text-sm font-medium">
          <MapPin className="h-4 w-4 shrink-0" />
          Premium Plaza · Local 99105 · Sótano amarillo, torre norte · Cra. 43A
          #30-25
        </p>
      </header>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        className="space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList className="flex h-auto max-w-full flex-wrap justify-start gap-1">
            <TabsTrigger value="book">Agendar cita</TabsTrigger>
            <TabsTrigger value="mine">Mis próximas citas</TabsTrigger>
            <TabsTrigger value="day">
              {h.board.manager ? "Recepción Medellín" : "Mis citas del día"}
            </TabsTrigger>
            {h.board.manager && (
              <TabsTrigger value="settings">Horarios y cierres</TabsTrigger>
            )}

             {isAdmin && (
          <TabsTrigger value="google-calendar">Google Calendar</TabsTrigger>
        )}
          </TabsList>
          <Button variant="outline" size="sm" onClick={h.refresh}>
            <RefreshCw className="mr-2 h-4 w-4" /> Actualizar
          </Button>
        </div>


        <TabsContent value="book" className="space-y-4">
          <div className="rounded-xl border bg-card p-4 space-y-4">
            <div className="flex items-end gap-4">
              <div className="space-y-2">
                <Label>Fecha de la cita</Label>
                <Input
                  type="date"
                  value={h.date}
                  onChange={(e) => h.setDate(e.target.value)}
                />
              </div>
            </div>

            {h.board.slots.length === 0 ? (
              <div className="p-4 bg-muted/50 rounded-lg text-sm text-muted-foreground text-center">
                No hay horarios disponibles para esta fecha.
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {h.board.slots.map((time: string) => {
                  const isBusy = h.board!.busy.includes(time);
                  return (
                    <Button
                      key={time}
                      variant={isBusy ? "secondary" : "outline"}
                      disabled={isBusy}
                      onClick={() => {
                        h.setSelectedAppointment({
                          date: h.date,
                          time,
                          office: "Medellín",
                        });
                        h.setIsEditorOpen(true);
                      }}
                    >
                      {time} {isBusy && "(Ocupado)"}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="mine" className="space-y-4">
          <AppointmentList
            rows={filteredRows}
            search={h.search}
            onSearch={h.setSearch}
            status={h.statusFilter}
            onStatusFilter={h.setStatusFilter}
            onEdit={(row: Appointment) => {
              h.setSelectedAppointment(row);
              h.setIsEditorOpen(true);
            }}
            onStatus={(row: Appointment) => {
              h.setSelectedAppointment(row);
              h.setIsStatusOpen(true);
            }}
            onHistory={(row: Appointment) => {
              h.loadHistory(row.id);
              h.setIsHistoryOpen(true);
            }}
          />
        </TabsContent>

        {isAdmin && (
          <TabsContent value="google-calendar">
            <GoogleCalendarConfig />
          </TabsContent>
        )}

        <TabsContent value="day" className="space-y-4">
          <div className="max-w-xs space-y-1">
            <Label>Fecha de atención</Label>
            <Input
              type="date"
              value={h.date}
              onChange={(e) => h.setDate(e.target.value)}
            />
          </div>
          <AppointmentList
            rows={filteredRows}
            search={h.search}
            onSearch={h.setSearch}
            status={h.statusFilter}
            onStatusFilter={h.setStatusFilter}
            onEdit={(row: Appointment) => {
              h.setSelectedAppointment(row);
              h.setIsEditorOpen(true);
            }}
            onStatus={(row: Appointment) => {
              h.setSelectedAppointment(row);
              h.setIsStatusOpen(true);
            }}
            onHistory={(row: Appointment) => {
              h.loadHistory(row.id);
              h.setIsHistoryOpen(true);
            }}
          />
        </TabsContent>

        {h.board.manager && (
          <TabsContent value="settings">
            <ScheduleEditor board={h.board} onRefresh={h.refresh} />
          </TabsContent>
        )}
      </Tabs>

      <AppointmentEditor
        open={h.isEditorOpen}
        onClose={() => h.setIsEditorOpen(false)}
        initialData={h.selectedAppointment}
        slots={h.board.slots}
        onRefresh={h.refresh}
      />

      <StatusEditor
        open={h.isStatusOpen}
        onClose={() => h.setIsStatusOpen(false)}
        appointment={h.selectedAppointment}
        isManager={h.board.manager}
        onRefresh={h.refresh}
      />

      <AppointmentHistory
        open={h.isHistoryOpen}
        onClose={() => h.setIsHistoryOpen(false)}
        events={h.historyData}
      />
    </main>
  );
}
