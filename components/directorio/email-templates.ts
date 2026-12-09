export type EmailTemplate = {
  id: string;
  title: string;
  audience: string;
  subject: string;
  body: string;
  fields: string[];
};
const reservation = ["codigo", "pasajero", "fechas"];
export const fieldLabels: Record<string, string> = {
  empresa: "Hotel / operador",
  contacto: "Nombre del destinatario",
  codigo: "Código de reserva consolidador / iTraffic",
  pasajero: "Pasajero titular",
  fechas: "Fechas del servicio",
  valor: "Valor y moneda",
  plazo: "Fecha y hora límite de respuesta",
  detalle: "Detalle de la solicitud",
  firma: "Nombre y cargo del remitente",
};
const template = (
  id: string,
  title: string,
  audience: string,
  subject: string,
  body: string,
  fields: string[] = reservation,
): EmailTemplate => ({ id, title, audience, subject, body, fields });
export const emailTemplates: EmailTemplate[] = [
  template(
    "link",
    "Solicitar link de pago",
    "Hoteles y operadores",
    "{codigo} | {pasajero} | {fechas} – Solicitud de link de pago",
    "¿Nos ayudan enviando el link de pago de esta reserva[[ por {valor}]]? Por favor indiquen su vigencia y si tiene algún cargo adicional.\n\n[[Lo necesitamos antes del {plazo}.]]",
    [...reservation, "valor", "plazo"],
  ),
  template(
    "contactos",
    "Solicitar contactos comerciales y de emergencia",
    "Hoteles y operadores",
    "aVioa – Actualización de contactos de {empresa}",
    "¿Nos comparten sus contactos para actualizar nuestro directorio?\n\n• Comercial, reservas y pagos: nombre, correo y teléfono o WhatsApp.\n• Emergencias: correo, teléfono o WhatsApp y horario de atención.\n\n[[Agradecemos recibirlos antes del {plazo}.]]",
    ["plazo"],
  ),
  template(
    "pago",
    "Solicitar pago total de la reserva",
    "Equipo interno",
    "{codigo} | {pasajero} | {fechas} – Solicitud de pago total",
    "Por favor gestionen el pago total de esta reserva[[ a {empresa}]].\n\n[[Valor: {valor}.]]\n[[Pagar antes del {plazo}.]]\n[[Instrucciones: {detalle}.]]\n\nValiden el saldo y envíen el comprobante por este mismo correo, con copia a todos.",
    [...reservation, "valor", "plazo", "detalle"],
  ),
  template(
    "estado",
    "Validar reserva activa o para anular",
    "Equipo interno",
    "{codigo} | {pasajero} | {fechas} – Validación de estado",
    "¿Nos confirman si esta reserva sigue activa o debemos anularla? Por favor indiquen los pagos pendientes y las posibles penalidades[[ antes del {plazo}]].\n\nEsperamos su autorización antes de tramitar cualquier anulación.",
    [...reservation, "plazo"],
  ),
  template(
    "confirmacion",
    "Solicitar confirmación de reserva",
    "Hoteles y operadores",
    "{codigo} | {pasajero} | {fechas} – Confirmación de reserva",
    "¿Nos confirman que esta reserva está activa y garantizada? Por favor incluyan el código de confirmación y las condiciones de pago y cancelación.\n\n[[Detalle: {detalle}.]]\n[[Agradecemos su respuesta antes del {plazo}.]]",
    [...reservation, "detalle", "plazo"],
  ),
  template(
    "voucher",
    "Solicitar voucher y documentos",
    "Hoteles y operadores",
    "{codigo} | {pasajero} | {fechas} – Solicitud de voucher",
    "¿Nos envían el voucher y los documentos de esta reserva[[ antes del {plazo}]]? Por favor incluyan horarios, punto de encuentro y contacto de asistencia, cuando aplique.",
    [...reservation, "plazo"],
  ),
  template(
    "factura",
    "Solicitar factura o corregir facturación",
    "Hoteles y operadores",
    "{codigo} | {pasajero} | {fechas} – Solicitud de facturación",
    "¿Nos ayudan con esta solicitud de facturación?\n\n[[{detalle}]]\n\nPor favor envíen la factura con el código de reserva a reservas@avioa.co y facturacionavioa@gmail.com[[ antes del {plazo}]].",
    [...reservation, "detalle", "plazo"],
  ),
  template(
    "soporte",
    "Enviar comprobante y validar aplicación",
    "Hoteles y operadores",
    "{codigo} | {pasajero} | {fechas} – Comprobante de pago",
    "Compartimos el comprobante de pago[[ por {valor}]]. ¿Nos confirman que quedó aplicado y si hay algún saldo pendiente?\n\n[[Detalle: {detalle}.]]\n[[Agradecemos su confirmación antes del {plazo}.]]",
    [...reservation, "valor", "detalle", "plazo"],
  ),
  template(
    "tarifa",
    "Solicitar tarifa neta y disponibilidad",
    "Hoteles y operadores",
    "aVioa – Solicitud de tarifa neta y disponibilidad | {fechas}",
    "¿Nos cotizan tarifa neta y disponibilidad para lo siguiente?\n\n[[{detalle}]]\n\n[[Fechas: {fechas}.]]\nPor favor incluyan moneda, impuestos, servicios y condiciones de pago y cancelación. [[Agradecemos su respuesta antes del {plazo}.]]",
    ["fechas", "detalle", "plazo"],
  ),
  template(
    "cambios",
    "Solicitar cambio de reserva",
    "Hoteles y operadores",
    "{codigo} | {pasajero} | {fechas} – Consulta de modificación",
    "¿Nos ayudan a revisar este cambio?\n\n[[{detalle}]]\n\nPor favor confirmen disponibilidad y costos[[ antes del {plazo}]]. Mantengan la reserva actual hasta recibir nuestra aprobación por escrito.",
    [...reservation, "detalle", "plazo"],
  ),
  template(
    "cancelacion",
    "Consultar condiciones de cancelación",
    "Hoteles y operadores",
    "{codigo} | {pasajero} | {fechas} – Consulta de cancelación",
    "¿Nos confirman las penalidades, el valor reembolsable y el plazo para cancelar esta reserva?\n\n[[Detalle: {detalle}.]]\n[[Agradecemos su respuesta antes del {plazo}.]] Por favor mantengan la reserva activa hasta recibir nuestra autorización.",
    [...reservation, "detalle", "plazo"],
  ),
  template(
    "seguimiento",
    "Hacer seguimiento a una solicitud",
    "Equipo y proveedores",
    "aVioa – Seguimiento pendiente | {codigo}",
    "¿Nos ayudan con una respuesta a esta solicitud pendiente?\n\n[[{detalle}]]\n\n[[Agradecemos su respuesta antes del {plazo}.]] Si necesitan más tiempo, por favor confirmen una fecha de solución.",
    ["codigo", "detalle", "plazo"],
  ),
  template(
    "incidencia",
    "Reportar una incidencia urgente",
    "Equipo y proveedores",
    "URGENTE | {codigo} | {pasajero} – Apoyo operativo",
    "Necesitamos su apoyo urgente con este caso:\n\n[[{detalle}]]\n\nPor favor confirmen quién lo atenderá y la solución[[ antes del {plazo}]], por este mismo correo.",
    [...reservation, "detalle", "plazo"],
  ),
  template(
    "convenio",
    "Solicitar convenio y conectividad",
    "Hoteles y operadores",
    "aVioa – Solicitud de convenio comercial con {empresa}",
    "Somos aVioa, mayorista de viajes con 14 años de experiencia. [[Nos gustaría trabajar con ustedes en {detalle}.]]\n\nTenemos conectividad con Travel Compositor, Omnibees, HyperGuest y Orchestra. ¿Nos confirman si están conectados y nos comparten tarifas netas y requisitos para el convenio?\n\n[[Agradecemos su respuesta antes del {plazo}.]]",
    ["detalle", "plazo"],
  ),
];
// Conditional fragments disappear entirely when their data is empty.
export function fillTemplate(text: string, values: Record<string, string>) {
  return text
    .replace(/\[\[([\s\S]*?)\]\]/g, (_, fragment: string) => {
      const keys = Array.from(fragment.matchAll(/\{(\w+)\}/g), (m) => m[1]);
      return keys.every((key) => values[key]?.trim()) ? fragment : "";
    })
    .replace(/\{(\w+)\}/g, (_, key: string) => values[key]?.trim() || "")
    .split("\n")
    .map((line) => line.trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
export function composeEmail(
  template: EmailTemplate,
  values: Record<string, string>,
) {
  const subject = fillTemplate(template.subject, values)
    .split("|")
    .map((part) => part.trim())
    .filter(Boolean)
    .join(" | ")
    .replace(/\|\s*–/g, "–")
    .replace(/^[–|\s]+/, "")
    .replace(/\s+[–|]\s*$/, "")
    .replace(/\s+con$/, "")
    .replace(/\s+de$/, "");
  const info = template.fields.includes("pasajero")
    ? [
        ["codigo", "Reserva"],
        ["pasajero", "Pasajero"],
        ["fechas", "Fechas"],
      ]
        .filter(([key]) => values[key]?.trim())
        .map(([key, label]) => `${label}: ${values[key].trim()}`)
        .join("\n")
    : "";
  const greeting = values.contacto?.trim()
    ? `Buen día, ${values.contacto.trim()}.`
    : "Buen día.";
  const body = [
    greeting,
    fillTemplate(template.body, values),
    info,
    "Gracias por su ayuda.",
    [values.firma?.trim(), "aVioa"].filter(Boolean).join("\n"),
  ]
    .filter(Boolean)
    .join("\n\n");
  return { subject, body };
}

export function gmailComposeUrl(
  to: string,
  cc: string,
  subject: string,
  body: string,
) {
  const params = new URLSearchParams({
    view: "cm",
    fs: "1",
    tf: "1",
    to: to.trim(),
    cc: cc.trim(),
    su: subject,
    body,
  });
  return `https://mail.google.com/mail/u/0/?${params.toString()}`;
}
