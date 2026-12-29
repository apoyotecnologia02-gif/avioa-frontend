"use client";
import { auxiliaryFetch } from "@/lib/auxiliary-operational/client";
import { useEffect, useState, type FormEvent } from "react";
import {
  Bus,
  Mail,
  Send,
  Plus,
  CheckCircle,
  Copy,
  Trash2,
  Pencil,
  MessageSquare,
  ChevronUp,
  ChevronDown,
  X,
} from "lucide-react";
import {
  newTransferRequest,
  transferLabels,
  transferOperators,
  operatorFor,
  transferMessage,
  transferSubject,
  transferWhatsApp,
  transferStateLabels,
  type TransferRequestData,
  type TransferRequestRecord,
} from "@/lib/auxiliary-operational/domain/transfer-requests";
import TransferRequestToursEditor from "./transfer-request-tours-editor";
import { api } from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
const groups = [
  {
    title: "Reserva y pasajeros",
    keys: [
      "advisor",
      "reservationCode",
      "holder",
      "phone",
      "adults",
      "infants",
    ],
  },
  { title: "Destino y servicio", keys: ["hotel", "tours", "tourNotes"] },
  {
    title: "Vuelo de llegada",
    keys: ["arrivalAirline", "arrivalFlight", "arrivalDate", "arrivalTime"],
  },
  {
    title: "Vuelo de regreso",
    keys: ["returnAirline", "returnFlight", "returnDate", "returnTime"],
  },
];
const onVacationForm =
  "https://forms.cloud.microsoft/pages/responsepage.aspx?id=4psVSYo5Z0WsG0I4Zw5h6oGhzQ9Wi2BJhS1lXyOtlvRUN05NQ0xaNTVJTTAyMzcyMTI4VzJGOVJaNS4u&route=shorturl";
const original =
  "https://docs.google.com/forms/d/e/1FAIpQLScOwyfsKHQC8NBC0Ou-B_ULi1gyUhT2l0wbZ_C8QXBdv6dd4A/viewform";
function requestStateLabel(record: TransferRequestRecord) {
  if (record.state === "sent" && record.data.destination === "Palomino")
    return "Recibida por n8n · entrega por WhatsApp sin verificar";
  return transferStateLabels[record.state] || record.state;
}

export default function TransferRequestPanel({
  canEdit,
}: {
  canEdit: boolean;
}) {
  const [data, setData] = useState(newTransferRequest),
    [records, setRecords] = useState<TransferRequestRecord[]>([]),
    [active, setActive] = useState<TransferRequestRecord | null>(null),
    [requestId, setRequestId] = useState(""),
    [emailConfigured, setEmailConfigured] = useState(false),
    [busy, setBusy] = useState(false),
    [loaded, setLoaded] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [query, setQuery] = useState(""),
    [editingTours, setEditingTours] = useState<TransferRequestRecord | null>(
      null,
    ),
    [repliesFor, setRepliesFor] = useState<TransferRequestRecord | null>(null);
  async function load() {
    try {
      const r = await auxiliaryFetch(
          "/api/auxiliary-operational/transfer-requests",
          { cache: "no-store" },
        ),
        v = (await r.json()) as {
          records: TransferRequestRecord[];
          emailConfigured: boolean;
          error?: string;
        };
      if (!r.ok) throw Error(v.error);
      setRecords(v.records);
      setEmailConfigured(v.emailConfigured);
      setActive((prev) =>
        prev
          ? v.records.find((x: TransferRequestRecord) => x.id === prev.id) ||
            prev
          : null,
      );
      setLoaded(true);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  useEffect(() => {
    setRequestId(crypto.randomUUID());
    void load();
  }, []);
  const op = data.destination
    ? transferOperators[data.destination as keyof typeof transferOperators]
    : null;
  async function action(payload: { action: string; [key: string]: unknown }) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const r = await auxiliaryFetch(
          "/api/auxiliary-operational/transfer-requests",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
          },
        ),
        v = (await r.json()) as {
          record?: TransferRequestRecord;
          error?: string;
        };
      if (!r.ok) throw Error(v.error);
      if (payload.action === "send") {
        // Si la recarga falla, no ofrecer un segundo envío de la misma solicitud.
        const markSent = (record: TransferRequestRecord) =>
          record.id === payload.id ? { ...record, state: "sent" } : record;
        setRecords((rows) => rows.map(markSent));
        setActive((current) => (current ? markSent(current) : null));
      }
      if (v.record) setActive(v.record);
      await load();
      return true;
    } catch (e) {
      if (payload.action === "send") await load();
      setError((e as Error).message);
      return false;
    } finally {
      setBusy(false);
    }
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (data.destination === "On Vacation") return;
    if (await action({ action: "save", requestId, data }))
      setNotice(
        "Solicitud y voucher preparados. Descarga el PDF y elige cómo enviar la solicitud al operador.",
      );
  }
  async function saveTours(tours: string, tourNotes: string) {
    if (busy || !editingTours) return;
    if (
      await action({
        action: "updateTours",
        id: editingTours.id,
        editVersion: editingTours.editVersion,
        tours,
        tourNotes,
      })
    ) {
      setEditingTours(null);
      setNotice(
        "Tours actualizados en la solicitud y el voucher. Vuelve a descargar el PDF." +
          (editingTours.state !== "pending"
            ? " Comunica la corrección al operador."
            : ""),
      );
    }
  }
  function editTours(record: TransferRequestRecord) {
    if (!canEdit || busy || record.state === "sending" || !record.voucherId)
      return;
    if (
      !active &&
      data.holder &&
      !window.confirm("¿Dejar los datos sin guardar y editar esta solicitud?")
    )
      return;
    setActive(record);
    setEditingTours(record);
    setError("");
    setNotice("");
  }
  function fresh() {
    if (
      !active &&
      Object.values(data).some(
        (v, i) => v !== Object.values(newTransferRequest())[i],
      ) &&
      !window.confirm(
        "¿Descartar los datos sin guardar e iniciar otra solicitud?",
      )
    )
      return;
    setActive(null);
    setData(newTransferRequest());
    setRequestId(crypto.randomUUID());
    setError("");
    setNotice("");
  }
  async function remove(record: TransferRequestRecord) {
    if (!canEdit || busy) return;
    if (
      !window.confirm(
        `¿Eliminar la solicitud ${record.data.reservationCode} de ${record.data.holder}? Se quitará de la lista. El voucher guardado se conserva y esto no cancela el servicio con el operador.`,
      )
    )
      return;
    if (await action({ action: "delete", id: record.id, confirmed: true })) {
      setRecords((previous) =>
        previous.filter((item) => item.id !== record.id),
      );
      setActive((previous) => (previous?.id === record.id ? null : previous));
      if (active?.id === record.id) {
        setData(newTransferRequest());
        setRequestId(crypto.randomUUID());
      }
      setNotice(
        record.voucherId
          ? "Solicitud eliminada. El voucher se conserva en Voucher de traslados → Traslados guardados."
          : "Solicitud eliminada.",
      );
    }
  }
  const visible = records.filter((r) =>
    [r.data.reservationCode, r.data.holder, r.data.destination]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  return (
    <Card className="mb-5 gap-0 overflow-hidden p-0">
      <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border bg-card px-6 py-5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Bus size={20} />
          </span>
          <div className="min-w-0">
            <CardTitle className="text-lg">Solicitud de traslados</CardTitle>
            <CardDescription className="mt-1">
              Completa los datos una vez: prepara la solicitud y su voucher de
              traslados.
            </CardDescription>
          </div>
        </div>
        {canEdit && !editingTours && (
          <Button
            variant="outline"
            type="button"
            onClick={fresh}
            disabled={busy}
          >
            <Plus size={16} /> Nueva solicitud
          </Button>
        )}
      </CardHeader>
      <div className="tr-workspace">
        {error && (
          <p className="aux-error" role="alert">
            {error}
          </p>
        )}
        {notice && (
          <p className="aux-notice" role="status">
            {notice}
          </p>
        )}
        {!loaded ? (
          <p role="status">Cargando solicitudes…</p>
        ) : (
          <>
            {!emailConfigured && (
              <div className="tr-connection">
                <Mail size={22} />
                <div>
                  <strong>Correo automático pendiente de conexión</strong>
                  <p>
                    Puedes guardar la solicitud y abrir el correo preparado para
                    enviarlo desde reservas@avioa.co. Para Palomino, abre
                    WhatsApp y pulsa Enviar allí.
                  </p>
                  <a href={original} target="_blank" rel="noopener noreferrer">
                    Usar formulario anterior con su automatización ↗
                  </a>
                </div>
              </div>
            )}
            {!active && canEdit && (
              <form onSubmit={save}>
                <fieldset disabled={busy} className="tr-fieldset">
                  <label className="tr-destination-choice">
                    Destino u operador
                    <Select
                      required
                      value={data.destination || undefined}
                      onValueChange={(destination) => {
                        setData({ ...data, destination });
                        if (destination === "On Vacation")
                          window.open(
                            onVacationForm,
                            "_blank",
                            "noopener,noreferrer",
                          );
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Selecciona" />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.keys(transferOperators).map((v) => (
                          <SelectItem key={v} value={v}>
                            {v}
                          </SelectItem>
                        ))}
                        <SelectItem value="On Vacation">
                          On Vacation · Formulario del operador
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </label>
                  {data.destination === "On Vacation" ? (
                    <div className="tr-external-operator">
                      <Bus size={30} />
                      <h3>Traslados On Vacation</h3>
                      <p>
                        Completa la solicitud directamente en el formulario de
                        On Vacation. El operador recibe los datos y gestiona el
                        servicio por su proceso habitual.
                      </p>
                      <a
                        className="tr-external-link"
                        href={onVacationForm}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Abrir formulario de On Vacation ↗
                      </a>
                      <p className="aux-muted">
                        Se abre en otra pestaña. Esta solicitud no se guarda ni
                        se envía desde el portal.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="tr-sections">
                        {groups.map((g, index) => (
                          <section className="tr-group" key={g.title}>
                            <h3>
                              <span>{index + 1}</span>
                              {g.title}
                            </h3>
                            <div className="tr-fields">
                              {g.keys.map((key) => {
                                const k = key as keyof TransferRequestData,
                                  required =
                                    k !== "tourNotes" || data.tours === "SI";
                                const choices =
                                  k === "destination"
                                    ? Object.keys(transferOperators)
                                    : k === "tours"
                                      ? ["SI", "NO"]
                                      : k.endsWith("Airline")
                                        ? [
                                            "Avianca",
                                            "Latam",
                                            "Wingo",
                                            "JetSmart",
                                            "Otra",
                                          ]
                                        : null;
                                const type = k.endsWith("Date")
                                  ? "date"
                                  : k.endsWith("Time")
                                    ? "time"
                                    : ["adults", "infants"].includes(k)
                                      ? "number"
                                      : k === "phone"
                                        ? "tel"
                                        : "text";
                                return (
                                  <label
                                    key={k}
                                    className={
                                      k === "tourNotes" ? "tr-wide" : ""
                                    }
                                  >
                                    {transferLabels[k]}
                                    {required ? " *" : ""}
                                    {choices ? (
                                      <Select
                                        required
                                        value={
                                          String(data[k] ?? "") || undefined
                                        }
                                        onValueChange={(value) =>
                                          setData({
                                            ...data,
                                            [k]: value,
                                          })
                                        }
                                      >
                                        <SelectTrigger className="w-full">
                                          <SelectValue placeholder="Selecciona" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          {choices.map((v) => (
                                            <SelectItem key={v} value={v}>
                                              {v}
                                            </SelectItem>
                                          ))}
                                        </SelectContent>
                                      </Select>
                                    ) : k === "tourNotes" ? (
                                      <Textarea
                                        required={required}
                                        placeholder="Ej.: Playa Blanca con almuerzo"
                                        rows={3}
                                        maxLength={1200}
                                        value={data[k]}
                                        onChange={(e) =>
                                          setData({
                                            ...data,
                                            [k]: e.target.value,
                                          })
                                        }
                                      />
                                    ) : (
                                      <Input
                                        required={required}
                                        type={type}
                                        min={
                                          k === "adults"
                                            ? 1
                                            : k === "infants"
                                              ? 0
                                              : k === "returnDate"
                                                ? data.arrivalDate || undefined
                                                : undefined
                                        }
                                        max={
                                          k === "adults"
                                            ? 500
                                            : k === "infants"
                                              ? 100
                                              : undefined
                                        }
                                        step={type === "number" ? 1 : undefined}
                                        maxLength={180}
                                        value={data[k]}
                                        onChange={(e) =>
                                          setData({
                                            ...data,
                                            [k]: e.target.value,
                                          })
                                        }
                                      />
                                    )}
                                  </label>
                                );
                              })}
                            </div>
                          </section>
                        ))}
                      </div>
                      <div className="tr-recipient">
                        <strong>
                          {op ? op.name : "Selecciona un destino"}
                        </strong>
                        <span>
                          {op?.whatsapp
                            ? "WhatsApp · +57 323 576 0342"
                            : op?.emails.length
                              ? op.emails.join(" · ")
                              : op
                                ? "Falta definir destinatario para este destino."
                                : ""}
                        </span>
                      </div>
                      <div className="tr-save">
                        <p>
                          Revisa fechas y horarios. Guardar prepara también el
                          voucher; todavía no envía la solicitud al operador.
                        </p>
                        <Button disabled={!requestId || busy}>
                          <Send size={16} />
                          {busy ? "Guardando…" : "Guardar solicitud y voucher"}
                        </Button>
                      </div>
                    </>
                  )}
                </fieldset>
              </form>
            )}
            {editingTours && canEdit && (
              <TransferRequestToursEditor
                key={editingTours.id}
                record={editingTours}
                busy={busy}
                onCancel={() => setEditingTours(null)}
                onSave={saveTours}
              />
            )}
            {active && !editingTours && (
              <div className="tr-review">
                <div className="aux-section-head">
                  <h3>
                    Solicitud {active.data.reservationCode} ·{" "}
                    {operatorFor(active.data).name}
                  </h3>
                  <span className="tr-status">
                    {requestStateLabel(active)}
                  </span>
                </div>
                <p className="aux-muted">
                  Creada por {active.createdBy} ·{" "}
                  {new Date(active.createdAt).toLocaleString("es-CO", {
                    timeZone: "America/Bogota",
                  })}
                </p>
                <pre>{transferMessage(active.data)}</pre>
                <div className="aux-download">
                  {active.voucherId ? (
                    <>
                      <a
                        className="aux-download-button"
                        href={
                          "/api/auxiliary-operational/transfers/" +
                          active.voucherId +
                          "/pdf"
                        }
                      >
                        Descargar voucher de traslados en PDF
                      </a>
                      <p>
                        También está en Voucher de traslados → Traslados
                        guardados, donde puedes editarlo y adjuntar imágenes. El
                        PDF no implica confirmación del operador.
                      </p>
                    </>
                  ) : (
                    canEdit && (
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={async () => {
                          if (
                            await action({ action: "voucher", id: active.id })
                          )
                            setNotice(
                              "Voucher preparado con los datos de esta solicitud.",
                            );
                        }}
                      >
                        Preparar voucher con estos datos
                      </Button>
                    )
                  )}
                </div>
                {canEdit && (
                  <div className="tr-actions">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={
                        busy || active.state === "sending" || !active.voucherId
                      }
                      onClick={() => editTours(active)}
                    >
                      <Pencil size={16} /> Editar tours
                    </Button>
                    {active.state === "pending" && (
                      <>
                        {operatorFor(active.data).whatsapp ? (
                          <>
                            {active.data.destination === "Palomino" && emailConfigured && (
                              <Button
                                type="button"
                                disabled={busy}
                                onClick={async () => {
                                  if (
                                    !window.confirm(
                                      "¿Enviar la solicitud de Palomino a Naio por WhatsApp? Si ya la enviaste manualmente, cancela y registra el envío manual.",
                                    )
                                  )
                                    return;
                                  if (await action({ action: "send", id: active.id }))
                                    setNotice(
                                      "n8n recibió la solicitud de Palomino. La entrega por WhatsApp está pendiente de verificación.",
                                    );
                                }}
                              >
                                <Send size={16} /> Enviar WhatsApp por n8n
                              </Button>
                            )}
                            {!busy && (
                              <a
                                className="tr-whatsapp"
                                href={transferWhatsApp(active.data)!}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                Abrir WhatsApp de Naio manualmente ↗
                              </a>
                            )}
                          </>
                        ) : operatorFor(active.data).emails.length > 0 ? (
                          emailConfigured ? (
                            <Button
                              disabled={busy}
                              onClick={async () => {
                                if (
                                  await action({
                                    action: "send",
                                    id: active.id,
                                  })
                                )
                                  setNotice(
                                    "El servicio de correo aceptó el envío. Falta la confirmación del operador.",
                                  );
                              }}
                            >
                              Enviar correo al operador
                            </Button>
                          ) : (
                            <a
                              className="tr-email"
                              href={
                                "mailto:" +
                                operatorFor(active.data).emails.join(",") +
                                "?subject=" +
                                encodeURIComponent(
                                  transferSubject(active.data),
                                ) +
                                "&body=" +
                                encodeURIComponent(transferMessage(active.data))
                              }
                            >
                              Abrir correo preparado ↗
                            </a>
                          )
                        ) : (
                          <p>
                            Falta definir el operador y su canal para este
                            destino.
                          </p>
                        )}
                        <Button
                          variant="outline"
                          disabled={
                            busy ||
                            (!operatorFor(active.data).emails.length &&
                              !operatorFor(active.data).whatsapp)
                          }
                          onClick={() => {
                            if (
                              window.confirm(
                                "¿Ya enviaste esta solicitud por correo o WhatsApp? Este botón solo registra tu confirmación de envío.",
                              )
                            )
                              void action({
                                action: "manual",
                                id: active.id,
                                confirmed: true,
                              });
                          }}
                        >
                          Ya lo envié manualmente
                        </Button>
                      </>
                    )}
                    {["sent", "manual", "correction"].includes(
                      active.state,
                    ) && (
                      <Button
                        variant="outline"
                        disabled={busy}
                        onClick={() => {
                          if (
                            window.confirm(
                              "¿El operador confirmó el servicio por correo o WhatsApp?",
                            )
                          )
                            void action({
                              action: "confirm",
                              id: active.id,
                              confirmed: true,
                            });
                        }}
                      >
                        <CheckCircle size={16} /> Registrar confirmación del
                        operador
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(
                            transferSubject(active.data) +
                              "\n\n" +
                              transferMessage(active.data),
                          );
                          setNotice("Mensaje copiado.");
                        } catch {
                          setError(
                            "No se pudo copiar. Selecciona el texto del resumen.",
                          );
                        }
                      }}
                    >
                      <Copy size={16} /> Copiar mensaje
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      className="tr-delete"
                      disabled={busy || active.state === "sending"}
                      onClick={() => void remove(active)}
                    >
                      <Trash2 size={16} /> Eliminar solicitud
                    </Button>
                  </div>
                )}
                <p className="aux-muted">
                  Las respuestas llegan al correo o WhatsApp utilizado. Su
                  lectura no se sincroniza automáticamente con este tablero.
                  Abrir un mensaje no significa que se haya enviado. El PDF
                  queda disponible para descargar; si deseas enviarlo como
                  adjunto, añádelo al correo o WhatsApp.
                </p>
              </div>
            )}
            {!editingTours && (
              <section className="tr-history">
                <div className="aux-section-head">
                  <h3>Solicitudes guardadas</h3>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void load()}
                  >
                    Actualizar
                  </Button>
                </div>
                <label>
                  Buscar reserva, pasajero o destino
                  <Input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <div className="aux-table">
                  <table>
                    <thead>
                      <tr>
                        <th>Reserva / pasajero</th>
                        <th>Destino</th>
                        <th>Llegada</th>
                        <th>Estado</th>
                        <th>Respuestas</th>
                        <th>Detalle</th>
                      </tr>
                    </thead>
                    <tbody>
                      {visible.map((r) => (
                        <tr key={r.id}>
                          <td>
                            {r.data.reservationCode}
                            <small>{r.data.holder}</small>
                          </td>
                          <td>
                            {r.data.destination}
                            <small>{operatorFor(r.data).name}</small>
                          </td>
                          <td>
                            {r.data.arrivalDate.split("-").reverse().join("/")}
                            <small>{r.data.arrivalTime}</small>
                          </td>
                          <td>{requestStateLabel(r)}</td>
                          <td>
                            {r.voucherId ? (
                              <Button
                                type="button"
                                size="icon"
                                variant="outline"
                                className="h-8 w-8"
                                disabled={busy}
                                onClick={() => setRepliesFor(r)}
                                title="Ver respuestas del operador"
                              >
                                <MessageSquare size={15} />
                              </Button>
                            ) : (
                              <small className="text-muted-foreground">-</small>
                            )}
                          </td>
                          <td>
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => {
                                if (
                                  !active &&
                                  data.holder &&
                                  !window.confirm(
                                    "¿Dejar los datos sin guardar y abrir esta solicitud?",
                                  )
                                )
                                  return;
                                setActive(r);
                                setError("");
                                setNotice("");
                              }}
                            >
                              Ver solicitud
                            </Button>
                            {r.voucherId && (
                              <a
                                href={
                                  "/api/auxiliary-operational/transfers/" +
                                  r.voucherId +
                                  "/pdf"
                                }
                              >
                                Descargar voucher
                              </a>
                            )}
                            {canEdit && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={
                                  busy || r.state === "sending" || !r.voucherId
                                }
                                aria-label={
                                  "Editar tours de la solicitud " +
                                  r.data.reservationCode
                                }
                                onClick={() => editTours(r)}
                              >
                                <Pencil size={15} /> Editar tours
                              </Button>
                            )}
                            {canEdit && (
                              <Button
                                type="button"
                                size="sm"
                                variant="destructive"
                                className="tr-delete"
                                disabled={busy || r.state === "sending"}
                                aria-label={
                                  "Eliminar solicitud " +
                                  r.data.reservationCode +
                                  " de " +
                                  r.data.holder
                                }
                                onClick={() => void remove(r)}
                              >
                                <Trash2 size={15} /> Eliminar
                              </Button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!visible.length && (
                  <p className="aux-muted">
                    No hay solicitudes para esta búsqueda.
                  </p>
                )}
                <small>
                  Últimas 100 solicitudes. Los registros anteriores se
                  conservan.
                </small>
              </section>
            )}
            {repliesFor && repliesFor.voucherId && (
              <TransferRepliesPanel
                voucherId={repliesFor.voucherId}
                reservationCode={repliesFor.data.reservationCode}
                holder={repliesFor.data.holder}
                onClose={() => setRepliesFor(null)}
              />
            )}
          </>
        )}
      </div>
    </Card>
  );
}

function TransferRepliesPanel({
  voucherId,
  reservationCode,
  holder,
  onClose,
}: {
  voucherId: string;
  reservationCode: string;
  holder: string;
  onClose: () => void;
}) {
  console.log(voucherId);
  type Reply = { id: string; from: string; body: string; receivedAt: string };
  const [replies, setReplies] = useState<Reply[]>([]);
  const [raw, setRaw] = useState<Record<string, string | "loading">>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const r = await api.get(`/auxiliary-operational/${voucherId}/replies`);
        const v = (await r.data) as { replies?: Reply[]; error?: string };
        // if (!r.ok) throw Error(v.error);
        if (!cancelled) setReplies(v.replies ?? []);
      } catch (e) {
        if (!cancelled) setError((e as Error).message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [voucherId]);

  async function loadRaw(replyId: string) {
    setRaw((p) => ({ ...p, [replyId]: "loading" }));
    try {
      const r = await api.get(
        `/auxiliary-operational/${voucherId}/replies/${replyId}/raw`,
      );
      const v = (await r.data) as { rawBody?: string; error?: string };
      //   if (!r.ok) throw Error(v.error);
      setRaw((p) => ({ ...p, [replyId]: v.rawBody ?? "" }));
    } catch (e) {
      setRaw((p) => ({ ...p, [replyId]: "" }));
      setError((e as Error).message);
    }
  }

  function trimQuoted(text: string): string {
    if (!text) return "";

    const patterns = [
      /\n\s*(?:>\s*)?El\s[\s\S]{0,400}?(?:escribió|escribio):\s*\n/i,
      /\n\s*(?:>\s*)?On\s[\s\S]{0,400}?wrote:\s*\n/i,
      /\n-{2,}\s*Mensaje original\s*-{2,}/i,
      /\n-{2,}\s*Original Message\s*-{2,}/i,
    ];

    for (const p of patterns) {
      const m = text.match(p);
      if (m && m.index !== undefined) return text.slice(0, m.index).trim();
    }

    return text.trim();
  }

  const MAX_PREVIEW = 320;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Respuestas de la reserva ${reservationCode}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden rounded-2xl bg-card text-card-foreground shadow-2xl ring-1 ring-slate-900/5"
      >
        <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-border bg-muted/60">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex-shrink-0 rounded-xl bg-blue-100 p-2.5 text-blue-600">
              <MessageSquare size={20} />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-semibold text-foreground leading-tight truncate">
                Conversación · {reservationCode}
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5 truncate">
                {holder}
                {!loading && (
                  <>
                    {" · "}
                    {replies.length}{" "}
                    {replies.length === 1 ? "respuesta" : "respuestas"}
                  </>
                )}
              </p>
            </div>
          </div>
          <Button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            size="icon"
            variant="ghost"
            className="flex-shrink-0 text-muted-foreground"
          >
            <X size={18} />
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {error && (
            <div
              role="alert"
              className="mb-4 rounded-lg bg-destructive/10 border border-destructive/30 px-3 py-2 text-sm text-foreground"
            >
              {error}
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12 gap-2 text-muted-foreground">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600" />
              <span className="text-sm">Cargando respuestas…</span>
            </div>
          ) : replies.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
              <div className="mb-3 rounded-full bg-muted p-3 text-muted-foreground">
                <Mail size={22} />
              </div>
              <p className="text-sm font-medium text-foreground">
                Aún no hay respuestas
              </p>
              <p className="mt-1 text-xs text-muted-foreground max-w-xs">
                Cuando el operador responda al correo, la respuesta aparecerá
                aquí.
              </p>
            </div>
          ) : (
            <ul className="space-y-5">
              {replies.map((r) => {
                const displayName = getDisplayName(r.from);
                const email = extractEmail(r.from);
                const initials = getInitials(r.from);
                const isOwn = email.toLowerCase().includes("@avioa.co");
                const cleanBody = trimQuoted(r.body);
                const isEmpty = !cleanBody || cleanBody.length < 3;
                const isLong = cleanBody.length > MAX_PREVIEW;
                const isExpanded = !!expanded[r.id];
                const shown =
                  isLong && !isExpanded
                    ? cleanBody.slice(0, MAX_PREVIEW).trimEnd() + "…"
                    : cleanBody;
                const value = raw[r.id];

                return (
                  <li key={r.id} className="flex gap-3">
                    <div
                      className={`flex-shrink-0 flex h-9 w-9 items-center justify-center rounded-full text-xs font-semibold ring-2 ring-white shadow-sm ${
                        isOwn
                          ? "bg-blue-600 text-white"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                      aria-hidden
                    >
                      {initials}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2 mb-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-semibold text-foreground truncate">
                            {displayName}
                          </span>
                          {isOwn && (
                            <span className="flex-shrink-0 rounded bg-primary/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                              Tú
                            </span>
                          )}
                        </div>
                        <span
                          className="flex-shrink-0 text-[11px] text-muted-foreground"
                          title={new Date(r.receivedAt).toLocaleString("es-CO")}
                        >
                          {formatReplyDate(r.receivedAt)}
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground mb-2 truncate">
                        {email}
                      </p>

                      <div className="rounded-xl rounded-tl-sm bg-muted/60 border border-border px-4 py-3 text-[14px] leading-relaxed text-foreground">
                        {isEmpty ? (
                          <em className="text-muted-foreground">
                            (Sin contenido reconocido. Abre el correo original
                            abajo.)
                          </em>
                        ) : (
                          <p className="whitespace-pre-wrap break-words m-0">
                            {shown}
                          </p>
                        )}
                        {isLong && (
                          <Button
                            type="button"
                            variant="link"
                            onClick={() =>
                              setExpanded((p) => ({
                                ...p,
                                [r.id]: !p[r.id],
                              }))
                            }
                            className="mt-2 h-auto p-0 text-xs"
                          >
                            {isExpanded ? "Mostrar menos" : "Mostrar más"}
                          </Button>
                        )}
                      </div>

                      <div className="mt-2">
                        {value === undefined && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => void loadRaw(r.id)}
                            className="h-auto px-1 py-0 text-[11px] font-medium text-muted-foreground"
                          >
                            <ChevronDown size={12} /> Ver correo original
                          </Button>
                        )}
                        {value === "loading" && (
                          <small className="text-[11px] text-muted-foreground">
                            Cargando original…
                          </small>
                        )}
                        {typeof value === "string" && value !== "loading" && (
                          <details
                            open
                            className="group mt-2"
                            onToggle={(e) =>
                              setRaw((p) => ({
                                ...p,
                                [`${r.id}__open`]: (
                                  e.target as HTMLDetailsElement
                                ).open
                                  ? "1"
                                  : "",
                              }))
                            }
                          >
                            <summary className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground list-none">
                              {raw[`${r.id}__open`] === "" ? (
                                <>
                                  <ChevronDown size={12} /> Ver correo original
                                </>
                              ) : (
                                <>
                                  <ChevronUp size={12} /> Ocultar original
                                </>
                              )}
                            </summary>
                            <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-900 px-3 py-2 text-[11px] leading-relaxed font-mono text-slate-100">
                              {value || "(sin contenido)"}
                            </pre>
                          </details>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-6 py-3 border-t border-border bg-muted/60">
          <p className="text-[11px] text-muted-foreground">
            Actualiza bajo demanda. Cierra y vuelve a abrir para refrescar.
          </p>
          <Button type="button" onClick={onClose} size="sm" variant="outline">
            Cerrar
          </Button>
        </div>
      </div>
    </div>
  );
}

function extractEmail(from: string): string {
  const m = from.match(/<([^>\s]+@[^>\s]+)>/);
  return (m ? m[1] : from).replace(/"/g, "").trim();
}

function getDisplayName(from: string): string {
  const m = from.match(/^\s*"?([^"<]+?)"?\s*</);
  if (m) return m[1].trim();
  return extractEmail(from);
}

function getInitials(from: string): string {
  const name = getDisplayName(from);
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  if (parts.length === 1 && parts[0].length >= 2) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return (extractEmail(from)[0] || "?").toUpperCase();
}

function formatReplyDate(iso: string): string {
  const d = new Date(iso);
  const now = new Date();

  const sameDay =
    d.toLocaleDateString("es-CO", { timeZone: "America/Bogota" }) ===
    now.toLocaleDateString("es-CO", { timeZone: "America/Bogota" });

  return sameDay
    ? d.toLocaleTimeString("es-CO", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "America/Bogota",
      })
    : d.toLocaleString("es-CO", {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "America/Bogota",
      });
}
