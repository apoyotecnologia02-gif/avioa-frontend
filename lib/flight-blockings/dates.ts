/** Fechas del inventario: yyyy-mm-dd, sin convertirlas a UTC. */
export function isFlightDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || month < 1 || month > 12 || day < 1) return false;
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  const days = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return day <= days[month - 1];
}

export function formatFlightDate(
  value: string | null | undefined,
  fallback = "—",
): string {
  if (!value || !isFlightDate(value)) return fallback;
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

export function flightDateToCalendar(value: string): Date | undefined {
  if (!isFlightDate(value)) return undefined;
  const [year, month, day] = value.split("-").map(Number);
  const result = new Date(0);
  result.setFullYear(year, month - 1, day);
  result.setHours(12, 0, 0, 0);
  return result;
}

export function calendarToFlightDate(value: Date | undefined): string {
  if (!value || !Number.isFinite(value.getTime())) return "";
  const year = String(value.getFullYear()).padStart(4, "0");
  const month = String(value.getMonth() + 1).padStart(2, "0");
  const day = String(value.getDate()).padStart(2, "0");
  const result = `${year}-${month}-${day}`;
  return isFlightDate(result) ? result : "";
}

export function matchesFlightDateRange(
  departure: string,
  from = "",
  to = "",
): boolean {
  if (!from && !to) return true;
  if (!isFlightDate(departure)) return false;
  if (from && !isFlightDate(from)) return false;
  if (to && !isFlightDate(to)) return false;
  if (from && to && from > to) return false;
  return (!from || departure >= from) && (!to || departure <= to);
}
