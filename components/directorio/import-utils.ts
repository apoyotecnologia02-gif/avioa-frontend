import type { Lead } from "./types";

export const providerTypes = [
  "Hotel",
  "Aerolínea",
  "Operador",
  "Mayorista",
  "Asistencia",
  "Oficinas de turismo",
  "Traslados",
  "Rentadora de autos",
  "Actividades",
  "Otro",
];
export const directoryFields: [string, keyof Lead][] = [
  ["Estado", "status"],
  ["Crédito", "creditAvailable"],
  ["Monto de crédito", "creditAmount"],
  ["Medios de pago", "paymentMethods"],
  ["Correo emergencia", "emergencyEmail"],
  ["Teléfono emergencia", "emergencyPhone"],
  ["WhatsApp emergencia", "emergencyWhatsapp"],
  ["Contactos de emergencia adicionales", "emergencyAdditional"],
  ["Empresa / entidad", "company"],
  ["NIT", "nit"],
  ["Dirección", "address"],
  ["País / región", "country"],
  ["Tipo de proveedor", "category"],
  ["Persona de contacto", "contact"],
  ["Cargo", "role"],
  ["Correo", "email"],
  ["Teléfono", "phone"],
  ["WhatsApp", "whatsapp"],
  ["Página web", "website"],
  ["Conectividad", "connectivity"],
  ["Prioridad", "priority"],
  ["Próximo paso", "nextAction"],
  ["Condiciones comerciales", "commercialConditions"],
  ["Observaciones", "notes"],
];
export const fold = (v: string) =>
  v
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
export const companyKey = (v: string) =>
  fold(v).replace(/[\s.,;:/\\()\[\]{}'"&+_\-·]/g, "");
// Same canonicalization in SQLite, so the duplicate check is part of each INSERT.
export function companyKeySql(column = "company") {
  let sql = `lower(${column})`;
  for (const [a, b] of Object.entries({
    á: "a",
    é: "e",
    í: "i",
    ó: "o",
    ú: "u",
    ü: "u",
    ñ: "n",
    Á: "a",
    É: "e",
    Í: "i",
    Ó: "o",
    Ú: "u",
    Ü: "u",
    Ñ: "n",
  }))
    sql = `replace(${sql},'${a}','${b}')`;
  for (const char of " .,;:/\\()[]{}'\"&+_-·\t\r\n")
    sql = `replace(${sql},'${char.replaceAll("'", "''")}','')`;
  return sql;
}
export type ImportContact = Partial<Lead> & {
  company: string;
  category: string;
};
const aliases: Record<string, keyof Lead> = {
  
  empresa: "company",
  hotel: "company",
  nombredehotel: "company",
  nombredelhoteloestablecimiento: "company",
  hotelempresa: "company",
  nombreempresa: "company",
  nombre: "contact",
  nombredecontacto: "contact",
  contacto: "contact",
  email: "email",
  correoelectronico: "email",
  telefono: "phone",
  nocontacto: "phone",
  ubicacion: "country",
  tipoproveedor: "category",
  tipo: "category",
  categoria: "category",
  website: "website",
  rnt: "notes",
};
const headerKey = (v: string) => fold(v).replace(/[^a-z0-9]/g, "");
export function cleanContact(input: unknown): ImportContact {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw Error("Registro no válido.");
  const src = input as Record<string, unknown>,
    row: Record<string, string> = {};
  for (const [, key] of directoryFields) {
    if (typeof src[key] === "string" || typeof src[key] === "number")
      row[key] = String(src[key])
        .trim()
        .replace(/^'(?=[=+@\-])/, "");
  }
  row.company = row.company || "";
  row.category =
    providerTypes.find((t) => fold(t) === fold(row.category || "")) ||
    row.category ||
    "Otro";
  row.status = "En proceso";
  row.stage = "En proceso";
  row.tc = "Por evaluar";
  row.priority = ["Alta", "Media", "Baja"].includes(row.priority)
    ? row.priority
    : "Media";
  row.creditAvailable = ["Sí", "No", "Por confirmar"].includes(
    row.creditAvailable,
  )
    ? row.creditAvailable
    : "Por confirmar";
  return row as ImportContact;
}
export function contactIssues(row: ImportContact) {
  const errors: string[] = [];
  if (!row.company || !companyKey(row.company)) errors.push("Falta empresa");
  if (!providerTypes.includes(row.category))
    errors.push("Revisa el tipo de proveedor");
  for (const [key, value] of Object.entries(row))
    if (
      typeof value === "string" &&
      value.length >
        (["notes", "commercialConditions", "emergencyAdditional"].includes(key)
          ? 6000
          : 1000)
    )
      errors.push(`Campo demasiado largo: ${key}`);
  if (row.address && row.address.length > 500)
    errors.push("Dirección: máximo 500 caracteres");
  if (
    row.email &&
    row.email
      .split(/[;,\s]+/)
      .filter(Boolean)
      .some((e) => !/^\S+@\S+\.\S+$/.test(e))
  )
    errors.push("Revisa el correo");
  return errors;
}
export function contactsFromMatrix(matrix: unknown[][]) {
  const map = new Map(
    directoryFields.map(([label, key]) => [headerKey(label), key]),
  );
  Object.entries(aliases).forEach(([k, v]) => map.set(k, v));
  const headerIndex = matrix.findIndex((row) =>
    row.some((c) => map.get(headerKey(String(c ?? ""))) === "company"),
  );
  if (headerIndex < 0)
    throw Error(
      "No se encontró la columna Empresa / entidad. Usa las columnas de Descargar base para Excel.",
    );
  const keys = matrix[headerIndex].map((c) =>
    map.get(headerKey(String(c ?? ""))),
  );
  const rows = matrix
    .slice(headerIndex + 1)
    .filter((row) => row.some((c) => String(c ?? "").trim()));
  // if (rows.length > 100)
  //   throw Error("Importa hasta 100 contactos por archivo.");
  if (!rows.length) throw Error("El archivo no contiene contactos.");
  return rows.map((cells) => {
    const r: Record<string, string> = {};
    keys.forEach((key, i) => {
      if (key) r[key] = String(cells[i] ?? "").trim();
    });
    return cleanContact(r);
  });
}
export function previewContacts(
  rows: ImportContact[],
  existing: { company: string }[],
) {
  const known = new Set(existing.map((r) => companyKey(r.company))),
    seen = new Set<string>();
  return rows.map((row) => {
    const key = companyKey(row.company),
      duplicate = known.has(key)
        ? "Ya existe en el directorio"
        : seen.has(key)
          ? "Repetido en el archivo"
          : "";
    seen.add(key);
    return { duplicate, errors: contactIssues(row) };
  });
}
