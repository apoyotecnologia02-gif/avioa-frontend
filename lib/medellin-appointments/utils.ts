import { type Schedule } from "./types";

export function today(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

export function scheduleSlots(date: string, settings: Schedule): string[] {
  if (settings.closedDates.includes(date)) return [];
  const day = new Date(date + "T12:00:00Z").getUTCDay();
  const hours = settings.hours[day];
  if (!hours) return [];
  return Array.from(
    { length: hours.end - hours.start },
    (_, i) => String(hours.start + i).padStart(2, "0") + ":00"
  );
}