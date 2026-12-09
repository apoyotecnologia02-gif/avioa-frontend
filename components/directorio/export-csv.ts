import { directoryFields } from "./import-utils";
import type { Lead } from "./types";
export function directoryCsv(leads: Lead[]): string {
  const escapeCell = (value: unknown) => {
    const text = String(value ?? ""),
      safe = /^[=+@\-\t\r]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  return (
    "\uFEFF" +
    [
      directoryFields.map(([label]) => escapeCell(label)).join(";"),
      ...leads.map((lead) =>
        directoryFields.map(([, key]) => escapeCell(lead[key])).join(";"),
      ),
    ].join("\r\n")
  );
}
export function downloadDirectoryCsv(leads: Lead[]): void {
  const url = URL.createObjectURL(
      new Blob([directoryCsv(leads)], { type: "text/csv;charset=utf-8" }),
    ),
    a = document.createElement("a");
  a.href = url;
  a.download = "base-proveedores-avioa.csv";
  a.click();
  URL.revokeObjectURL(url);
}
