import type { Filters, Lead } from "./types";
import { CATEGORIES } from "./constants";
// Preserve the source's browser-local day and exact search fields, including its omissions.
export function localDay(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
export function selectProviders(
  leads: Lead[],
  filters: Filters,
  now = new Date(),
): Lead[] {
  const today = localDay(now),
    q = filters.search.toLocaleLowerCase();
  return leads.filter((lead) => {
    if (lead.stage !== filters.stage) return false;
    const text =
      !q ||
      [
        lead.company,
        lead.nit,
        lead.country,
        lead.category,
        lead.paymentMethods,
        lead.contact,
        lead.role,
        lead.email,
        lead.whatsapp,
        lead.connectivity,
        lead.commercialConditions,
        lead.notes,
      ]
        .join(" ")
        .toLocaleLowerCase()
        .includes(q);
    const pending = lead.status === "En proceso";
    const date =
      filters.date === "Todos" ||
      (filters.date === "Vencidos" &&
        pending &&
        !!lead.nextActionDate &&
        lead.nextActionDate < today) ||
      (filters.date === "Hoy" && pending && lead.nextActionDate === today);
    return (
      text &&
      date &&
      (filters.country === "Todos los países" ||
        lead.country === filters.country) &&
      (filters.category === "Todos los tipos" ||
        lead.category === filters.category) &&
      (filters.status === "Todos los estados" || lead.status === filters.status)
    );
  });
}
export function directoryStats(leads: Lead[], now = new Date()) {
  const today = localDay(now);
  return {
    total: leads.length,
    connected: leads.filter((l) => l.status === "Conectado").length,
    pending: leads.filter((l) => l.status === "En proceso").length,
    highPriority: leads.filter((l) => l.priority === "Alta").length,
    overdue: leads.filter(
      (l) =>
        l.status === "En proceso" &&
        !!l.nextActionDate &&
        l.nextActionDate < today,
    ).length,
    dueToday: leads.filter(
      (l) => l.status === "En proceso" && l.nextActionDate === today,
    ).length,
  };
}
export function categoryCounts(leads: Lead[], stage: Filters["stage"]) {
  return Object.fromEntries(
    CATEGORIES.map((c) => [
      c,
      leads.filter((l) => l.stage === stage && l.category === c).length,
    ]),
  );
}
export function statusTone(status: string): string {
  return status === "Conectado"
    ? "border-emerald-200 bg-emerald-50 text-emerald-700"
    : status === "En proceso"
      ? "border-amber-200 bg-amber-50 text-amber-800"
      : status === "Rechazado por proveedor"
        ? "border-rose-200 bg-rose-50 text-rose-700"
        : status === "Rechazado por aVioa"
          ? "border-slate-200 bg-slate-100 text-slate-500"
          : "border-blue-200 bg-blue-50 text-blue-700";
}
export function parseConnectivity(value: string): string[] {
  const platforms = CONNECTIVITY_PLATFORMS;
  return (value || "")
    .split(";")
    .map((v) => v.trim())
    .filter(Boolean)
    .map(
      (item) =>
        platforms.find(
          (v) => v.toLocaleLowerCase() === item.toLocaleLowerCase(),
        ) ??
        (/^otro\s*:/i.test(item)
          ? `OTRO: ${item.replace(/^otro\s*:\s*/i, "")}`
          : `OTRO: ${item}`),
    );
}
const CONNECTIVITY_PLATFORMS = [
  "TRAVEL COMPOSITOR",
  "OMNIBEES",
  "HYPERGUEST",
  "DINGUS",
  "CONTRATO",
];
export function connectivityToggle(
  value: string,
  option: string,
  checked: boolean,
): string {
  let values = parseConnectivity(value).filter(
    (item) =>
      item !== option && !(option === "OTRO" && item.startsWith("OTRO:")),
  );
  if (checked) values = [...values, option === "OTRO" ? "OTRO: " : option];
  return values.join("; ");
}
export function connectivityOther(value: string, other: string): string {
  const parsed = parseConnectivity(value),
    values = parsed.filter((item) => !item.startsWith("OTRO:"));
  if (other.trim()) values.push("OTRO: " + other.trim());
  else if (parsed.some((item) => item.startsWith("OTRO:")))
    values.push("OTRO: ");
  return values.join("; ");
}
export function websiteUrl(value: string): string {
  return /^https?:\/\//i.test(value.trim())
    ? value.trim()
    : "https://" + value.trim();
}
export function whatsappUrl(value: string): string {
  return "https://wa.me/" + value.split("/")[0].replace(/\D/g, "");
}
