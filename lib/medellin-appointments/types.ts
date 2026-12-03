export const REASONS = [
  "Asesoría de viaje",
  "Entrega de documentos",
  "Reserva de viaje",
] as const;

export const STATUSES = [
  "Confirmada",
  "En espera",
  "En atención",
  "Atendida",
  "No asistió",
  "Cancelada",
] as const;

export type Reason = (typeof REASONS)[number];
export type Status = (typeof STATUSES)[number];
export type Modality = "Presencial" | "Virtual";

export interface Schedule {
  hours: { start: number; end: number }[];
  closedDates: string[];
}

export interface AppointmentInput {
  date: string;
  time: string;
  office: string;
  client: string;
  phone: string;
  reason: Reason;
  people: number;
  notes: string;
  modality: Modality;
  quotation: string;
}

export interface Appointment extends AppointmentInput {
  id: string;
  advisorId: string;
  advisorName: string;
  status: Status;
  receptionNote: string;
  revision: number;
  createdAt: string;
  updatedAt: string;
}

export interface Board {
  date: string;
  settings: Schedule;
  settingsRevision: number;
  slots: string[];
  busy: string[];
  rows: Appointment[];
  upcoming: Appointment[];
  manager: boolean;
  name: string;
  history: any[]; 
}