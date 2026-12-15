"use client";
import {
  auxiliaryFetch,
  isRequestCanceled,
} from "@/lib/auxiliary-operational/client";
import { useRefreshableEffect } from "@/hooks/useAuxiliaryOperational";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Bus, Save, Plus, Download, Trash2, Copy } from "lucide-react";
import {
  newTransferVoucher,
  newTourVoucher,
  isTourVoucher,
  transferDestinations,
  type TransferDestination,
  type TransferVoucher,
  type SavedTransferVoucher,
} from "@/lib/auxiliary-operational/domain/aux-transfer";
import {
  transferProfiles,
  isTransferTemplate,
} from "@/lib/auxiliary-operational/domain/aux-transfer-profiles";
import {
  transferVoucherSections,
  transferVoucherServiceTitle,
} from "@/lib/auxiliary-operational/domain/transfer-voucher-content";
import {
  TRANSFER_IMAGE_LIMIT,
  TRANSFER_IMAGE_BYTES,
} from "@/lib/auxiliary-operational/domain/transfer-images";
import { transferFlightDetails } from "@/lib/auxiliary-operational/domain/transfer-flight-details";
import TransferFlightPreview from "./transfer-flight-preview";
import { voucherSupportContact } from "@/lib/auxiliary-operational/domain/aux-voucher";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
async function api<T>(url: string, init?: RequestInit) {
  const r = await auxiliaryFetch("/api/auxiliary-operational/transfers" + url, {
      cache: "no-store",
      ...init,
    }),
    d = (await r.json()) as T & { error?: string };
  if (!r.ok) throw Error(d.error || "No se pudo completar la solicitud.");
  return d;
}
const date = (s: string) =>
  s ? s.slice(8, 10) + "/" + s.slice(5, 7) + "/" + s.slice(0, 4) : "";
export default function TransferPanel({
  canEdit,
  passengerText,
}: {
  canEdit: boolean;
  passengerText: string;
}) {
  const [voucher, setVoucher] = useState<TransferVoucher>(() =>
      newTourVoucher(),
    ),
    [saved, setSaved] = useState<SavedTransferVoucher | null>(null),
    [entries, setEntries] = useState<SavedTransferVoucher[]>([]),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState(""),
    [page, setPage] = useState(1),
    [pages, setPages] = useState(1),
    [total, setTotal] = useState(0),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [view, setView] = useState<"edit" | "history">("edit");
  const operation = useRef<string | null>(null);
  const flightImageInput = useRef<HTMLInputElement>(null);
  const [imageFiles, setImageFiles] = useState<File[]>([]),
    [imagePreviews, setImagePreviews] = useState<string[]>([]);
  useEffect(() => {
    const urls = imageFiles.map((file) => URL.createObjectURL(file));
    setImagePreviews(urls);
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, [imageFiles]);
  const formDirty = saved
    ? JSON.stringify(voucher) !== JSON.stringify(saved.data)
    : JSON.stringify(voucher) !==
      JSON.stringify(
        isTransferTemplate(voucher.template)
          ? newTourVoucher(voucher.template)
          : newTransferVoucher(voucher.destination),
      );
  const dirty = formDirty || imageFiles.length > 0;
  const load = useCallback(
    async (signal?: AbortSignal) => {
      const d = await api<{
        vouchers: SavedTransferVoucher[];
        pages: number;
        total: number;
      }>(
        "?q=" +
          encodeURIComponent(query) +
          "&destination=" +
          encodeURIComponent(filter) +
          "&page=" +
          page,
        { signal },
      );
      setEntries(d.vouchers);
      setPages(d.pages);
      setTotal(d.total);
      if (page > d.pages) setPage(d.pages);
    },
    [query, filter, page],
  );
  useRefreshableEffect(() => {
    const c = new AbortController(),
      timer = setTimeout(
        () =>
          void load(c.signal).catch((e) => {
            if (!isRequestCanceled(e)) setError(e.message);
          }),
        200,
      );
    return () => {
      c.abort();
      clearTimeout(timer);
    };
  }, [load]);
  function update<K extends keyof TransferVoucher>(
    key: K,
    value: TransferVoucher[K],
  ) {
    operation.current = null;
    setVoucher((v) => ({
      ...v,
      [key]: value,
      ...(key === "service" && value === "oneway"
        ? {
            returnDate: "",
            returnTime: "",
            returnFlight: "",
            returnAirline: "",
            returnFlightNumber: "",
          }
        : {}),
      confirmed: key === "confirmed" ? (value as boolean) : false,
    }));
    setNotice("");
  }
  function updateFlight(
    returning: boolean,
    field: "airline" | "number",
    value: string,
  ) {
    operation.current = null;
    setVoucher((v) => {
      const details = {
          ...transferFlightDetails(v, returning),
          [field]: value,
        },
        flight = [details.airline, details.number].filter(Boolean).join(" ");
      return returning
        ? {
            ...v,
            returnAirline: details.airline,
            returnFlightNumber: details.number,
            returnFlight: flight,
            confirmed: false,
          }
        : {
            ...v,
            airline: details.airline,
            flightNumber: details.number,
            flight,
            confirmed: false,
          };
    });
    setNotice("");
  }
  function changeTours(included: boolean) {
    operation.current = null;
    setVoucher((v) => ({
      ...v,
      tours: included,
      tourNotes:
        included &&
        !v.tourNotes?.trim() &&
        v.template !== "naio" &&
        v.template !== "decameronbaru" &&
        isTransferTemplate(v.template)
          ? transferProfiles[v.template].title
          : v.tourNotes || "",
      confirmed: false,
    }));
    setNotice("");
  }
  function fresh() {
    if (dirty && !window.confirm("¿Descartar los cambios de este voucher?"))
      return;
    setVoucher(
      isTransferTemplate(voucher.template)
        ? newTourVoucher(voucher.template)
        : newTransferVoucher(voucher.destination),
    );
    setSaved(null);
    setImageFiles([]);
    operation.current = null;
    setView("edit");
    setError("");
    setNotice("");
  }
  function open(v: SavedTransferVoucher) {
    if (
      dirty &&
      !window.confirm("¿Descartar los cambios y abrir este voucher?")
    )
      return;
    setSaved(v);
    setImageFiles([]);
    setVoucher({ ...v.data });
    operation.current = null;
    setView("edit");
    setError("");
    setNotice("");
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy || !canEdit) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (!operation.current) operation.current = crypto.randomUUID();
      const payload = JSON.stringify({
        id: saved?.id || null,
        data: isTourVoucher(voucher)
          ? { ...voucher, confirmed: true }
          : voucher,
        revision: saved?.revision || 0,
        requestId: operation.current,
      });
      const form = new FormData();
      form.set("payload", payload);
      imageFiles.forEach((file) => form.append("images", file));
      const d = await api<{ voucher: SavedTransferVoucher }>(
        "",
        imageFiles.length
          ? { method: "POST", body: form }
          : {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: payload,
            },
      );
      setSaved(d.voucher);
      setImageFiles([]);
      setVoucher({ ...d.voucher.data });
      operation.current = null;
      setNotice("Voucher de traslado guardado. Ya puedes descargar el PDF.");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function remove(v: SavedTransferVoucher) {
    if (
      busy ||
      !canEdit ||
      !window.confirm(
        "¿Eliminar el voucher de traslado " +
          v.data.reservationCode +
          "? Ya no estará disponible para descargar.",
      )
    )
      return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api("/" + v.id, { method: "DELETE" });
      if (saved?.id === v.id) {
        setSaved(null);
        setImageFiles([]);
        setVoucher(
          isTransferTemplate(voucher.template)
            ? newTourVoucher(voucher.template)
            : newTransferVoucher(voucher.destination),
        );
        operation.current = null;
      }
      await load();
      setNotice("Voucher de traslado eliminado.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function attachImages(input: HTMLInputElement) {
    const files = Array.from(input.files || []);
    input.value = "";
    if (!files.length) return;
    if (
      (voucher.images?.length || 0) + imageFiles.length + files.length >
      TRANSFER_IMAGE_LIMIT
    ) {
      setError("Puedes adjuntar hasta 3 imágenes por voucher.");
      return;
    }
    if (
      files.some(
        (file) =>
          !["image/jpeg", "image/png"].includes(file.type) ||
          file.size < 1 ||
          file.size > TRANSFER_IMAGE_BYTES,
      )
    ) {
      setError("Usa imágenes JPG o PNG de hasta 5 MB cada una.");
      return;
    }
    operation.current = null;
    setImageFiles((current) => [...current, ...files]);
    setVoucher((v) => ({ ...v, confirmed: false }));
    setError("");
    setNotice("");
  }
  const simple = isTourVoucher(voucher),
    profile = isTransferTemplate(voucher.template)
      ? transferProfiles[voucher.template]
      : null;
  function changeTemplate(value: string) {
    if (saved || dirty) {
      if (!window.confirm("¿Crear un voucher nuevo con este formato?")) return;
    }
    setVoucher(
      isTransferTemplate(value) ? newTourVoucher(value) : newTransferVoucher(),
    );
    setSaved(null);
    setImageFiles([]);
    operation.current = null;
    setError("");
    setNotice("");
  }
  return (
    <>
      <Card className="mb-5">
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Bus size={21} /> Vouchers de tours y traslados
            </CardTitle>
            <CardDescription className="mt-2">
              Elige un formato de operador y completa los datos del viaje, la
              ida y el regreso. Las instrucciones y contactos se cargan
              automáticamente. También puedes usar el traslado general.
            </CardDescription>
          </div>
          {canEdit && (
            <Button
              variant="outline"
              type="button"
              disabled={busy}
              onClick={fresh}
            >
              <Plus size={17} /> Nuevo voucher
            </Button>
          )}
        </CardHeader>
        <CardContent className="pt-0">
          <Tabs
            value={view}
            onValueChange={(value) => setView(value as typeof view)}
          >
            <TabsList aria-label="Secciones de vouchers de traslados">
              <TabsTrigger value="edit">Crear o editar voucher</TabsTrigger>
              <TabsTrigger value="history">Traslados guardados</TabsTrigger>
            </TabsList>
          </Tabs>
        </CardContent>
      </Card>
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
      {view === "edit" && (
        <div className={simple ? "aux-transfer-layout" : ""}>
          <Card className="mb-5">
            <CardContent>
              <form onSubmit={save}>
                <fieldset className="aux-form" disabled={busy || !canEdit}>
                  <label className="aux-wide">
                    Formato del voucher
                    <Select
                      value={voucher.template || "general"}
                      onValueChange={changeTemplate}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Formatos de operador</SelectLabel>
                          {Object.entries(transferProfiles).map(([key, p]) => (
                            <SelectItem key={key} value={key}>
                              {p.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                        <SelectItem value="general">
                          Traslado general · otros servicios y destinos
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </label>
                  {simple ? (
                    <>
                      <label>
                        Nombre del titular
                        <Input
                          required
                          maxLength={6000}
                          value={voucher.passengers}
                          onChange={(e) => update("passengers", e.target.value)}
                          placeholder="Nombre y apellido del titular"
                        />
                      </label>
                      <label>
                        Cantidad de pasajeros
                        <Input
                          required
                          type="number"
                          min={1}
                          max={600}
                          step={1}
                          value={voucher.passengerCount || ""}
                          onChange={(e) =>
                            update("passengerCount", Number(e.target.value))
                          }
                        />
                      </label>
                      <label>
                        Hotel
                        <Input
                          required
                          maxLength={400}
                          value={voucher.dropoff}
                          onChange={(e) => update("dropoff", e.target.value)}
                          placeholder="Nombre del hotel"
                        />
                      </label>
                      <label>
                        Servicio
                        <Select
                          value={voucher.service}
                          onValueChange={(value) =>
                            update(
                              "service",
                              value as TransferVoucher["service"],
                            )
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="roundtrip">
                              Ida y regreso
                            </SelectItem>
                            <SelectItem value="oneway">Solo ida</SelectItem>
                          </SelectContent>
                        </Select>
                      </label>
                      {(voucher.template === "naio" ||
                        voucher.template === "decameronbaru") && (
                        <label className="aux-wide">
                          {voucher.template === "naio"
                            ? "Taxista asignado · nombre y contacto (opcional)"
                            : "Operador del traslado"}
                          <Input
                            maxLength={400}
                            value={voucher.operator}
                            onChange={(e) => update("operator", e.target.value)}
                            placeholder="Nombre y teléfono del conductor"
                          />
                        </label>
                      )}
                      <h3 className="aux-wide">Datos de ida</h3>
                      <label>
                        Fecha de ida
                        <Input
                          required
                          type="date"
                          value={voucher.date}
                          onChange={(e) => update("date", e.target.value)}
                        />
                      </label>
                      <label>
                        Hora del vuelo de ida
                        <Input
                          type="time"
                          value={voucher.time}
                          onChange={(e) => update("time", e.target.value)}
                        />
                      </label>
                      <label>
                        Aerolínea de ida
                        <Input
                          maxLength={180}
                          value={transferFlightDetails(voucher).airline}
                          onChange={(e) =>
                            updateFlight(false, "airline", e.target.value)
                          }
                          placeholder="Ej.: Avianca"
                        />
                      </label>
                      <label>
                        Número de vuelo de ida
                        <Input
                          maxLength={180}
                          value={transferFlightDetails(voucher).number}
                          onChange={(e) =>
                            updateFlight(false, "number", e.target.value)
                          }
                          placeholder="Ej.: AV 123"
                        />
                      </label>
                      {voucher.service === "roundtrip" && (
                        <>
                          <h3 className="aux-wide">Datos de regreso</h3>
                          <label>
                            Fecha de regreso
                            <Input
                              required
                              type="date"
                              min={voucher.date || undefined}
                              value={voucher.returnDate}
                              onChange={(e) =>
                                update("returnDate", e.target.value)
                              }
                            />
                          </label>
                          <label>
                            Hora del vuelo de regreso
                            <Input
                              type="time"
                              value={voucher.returnTime}
                              onChange={(e) =>
                                update("returnTime", e.target.value)
                              }
                            />
                          </label>
                          <label>
                            Aerolínea de regreso
                            <Input
                              maxLength={180}
                              value={
                                transferFlightDetails(voucher, true).airline
                              }
                              onChange={(e) =>
                                updateFlight(true, "airline", e.target.value)
                              }
                            />
                          </label>
                          <label>
                            Número de vuelo de regreso
                            <Input
                              maxLength={180}
                              value={
                                transferFlightDetails(voucher, true).number
                              }
                              onChange={(e) =>
                                updateFlight(true, "number", e.target.value)
                              }
                            />
                          </label>
                          <p className="aux-muted aux-wide">
                            Regreso: {voucher.dropoff || "Hotel"} → Aeropuerto.
                            Confirma la hora de recogida con el operador.
                          </p>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      <label>
                        Destino
                        <Select
                          value={voucher.destination}
                          onValueChange={(value) =>
                            update("destination", value as TransferDestination)
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(transferDestinations).map(
                              ([key, label]) => (
                                <SelectItem key={key} value={key}>
                                  {label}
                                </SelectItem>
                              ),
                            )}
                          </SelectContent>
                        </Select>
                      </label>
                      <label>
                        Servicio
                        <Select
                          value={voucher.service}
                          onValueChange={(value) =>
                            update(
                              "service",
                              value as TransferVoucher["service"],
                            )
                          }
                        >
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="roundtrip">
                              Ida y regreso
                            </SelectItem>
                            <SelectItem value="oneway">Solo ida</SelectItem>
                          </SelectContent>
                        </Select>
                      </label>
                      <label>
                        Número de reserva · será el número de voucher
                        <Input
                          required
                          maxLength={400}
                          value={voucher.reservationCode}
                          onChange={(e) =>
                            update("reservationCode", e.target.value)
                          }
                        />
                      </label>
                      <label>
                        Cantidad de pasajeros
                        <Input
                          required
                          type="number"
                          min={1}
                          max={600}
                          step={1}
                          value={voucher.passengerCount || ""}
                          onChange={(e) =>
                            update("passengerCount", Number(e.target.value))
                          }
                        />
                      </label>
                      <label>
                        Origen · punto de recogida
                        <Input
                          required
                          maxLength={400}
                          value={voucher.origin}
                          onChange={(e) => update("origin", e.target.value)}
                          placeholder="Aeropuerto, hotel o dirección"
                        />
                      </label>
                      <label>
                        Destino · hotel o punto de llegada
                        <Input
                          required
                          maxLength={400}
                          value={voucher.dropoff}
                          onChange={(e) => update("dropoff", e.target.value)}
                          placeholder="Nombre del hotel o dirección"
                        />
                      </label>
                      <label>
                        Fecha de{" "}
                        {voucher.service === "roundtrip" ? "ida" : "traslado"}
                        <Input
                          required
                          type="date"
                          value={voucher.date}
                          onChange={(e) => update("date", e.target.value)}
                        />
                      </label>
                      <label>
                        {voucher.sourceRequestId
                          ? "Hora del vuelo de llegada"
                          : "Hora de recogida · ida"}
                        <Input
                          required
                          type="time"
                          value={voucher.time}
                          onChange={(e) => update("time", e.target.value)}
                        />
                      </label>
                      {voucher.service === "roundtrip" && (
                        <>
                          <label>
                            Fecha de regreso
                            <Input
                              required
                              type="date"
                              min={voucher.date || undefined}
                              value={voucher.returnDate}
                              onChange={(e) =>
                                update("returnDate", e.target.value)
                              }
                            />
                          </label>
                          <label>
                            {voucher.sourceRequestId
                              ? "Hora del vuelo de regreso"
                              : "Hora de recogida · regreso"}
                            <Input
                              required
                              type="time"
                              value={voucher.returnTime}
                              onChange={(e) =>
                                update("returnTime", e.target.value)
                              }
                            />
                          </label>
                          <p className="aux-muted aux-wide">
                            Regreso:{" "}
                            {voucher.dropoff || "Hotel / punto de llegada"} →{" "}
                            {voucher.origin || "Punto de origen"}.
                          </p>
                        </>
                      )}
                      <label className="aux-wide">
                        Datos de pasajeros · un pasajero por renglón
                        <Textarea
                          required
                          rows={5}
                          maxLength={6000}
                          value={voucher.passengers}
                          onChange={(e) => update("passengers", e.target.value)}
                          placeholder="Nombre, apellido, documento y fecha de nacimiento"
                        />
                      </label>
                      {passengerText && (
                        <Button
                          type="button"
                          variant="outline"
                          className="aux-wide"
                          onClick={() => update("passengers", passengerText)}
                        >
                          <Copy size={16} /> Usar los datos transcritos
                        </Button>
                      )}
                      <details className="aux-wide">
                        <summary>
                          Vuelos, operador y observaciones · opcionales
                        </summary>
                        <div className="aux-form">
                          <label>
                            Vuelo de ida
                            <Input
                              maxLength={400}
                              value={voucher.flight}
                              onChange={(e) => update("flight", e.target.value)}
                              placeholder="Aerolínea y número de vuelo"
                            />
                          </label>
                          {voucher.service === "roundtrip" && (
                            <label>
                              Vuelo de regreso
                              <Input
                                maxLength={400}
                                value={voucher.returnFlight}
                                onChange={(e) =>
                                  update("returnFlight", e.target.value)
                                }
                              />
                            </label>
                          )}
                          <label>
                            Operador del traslado
                            <Input
                              maxLength={400}
                              value={voucher.operator}
                              onChange={(e) =>
                                update("operator", e.target.value)
                              }
                            />
                          </label>
                          <label>
                            Confirmación del operador
                            <Input
                              maxLength={400}
                              value={voucher.operatorReference}
                              onChange={(e) =>
                                update("operatorReference", e.target.value)
                              }
                            />
                          </label>
                          <label className="aux-wide">
                            Observaciones
                            <Textarea
                              maxLength={6000}
                              rows={3}
                              value={voucher.notes}
                              onChange={(e) => update("notes", e.target.value)}
                            />
                          </label>
                        </div>
                      </details>
                    </>
                  )}
                  <label>
                    ¿Incluye tours?
                    <Select
                      value={voucher.tours ? "SI" : "NO"}
                      onValueChange={(value) => changeTours(value === "SI")}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NO">No</SelectItem>
                        <SelectItem value="SI">Sí</SelectItem>
                      </SelectContent>
                    </Select>
                  </label>
                  {voucher.tours && (
                    <label className="aux-wide">
                      Tours incluidos · observaciones
                      <Textarea
                        required
                        maxLength={1200}
                        rows={3}
                        value={voucher.tourNotes || ""}
                        onChange={(e) => update("tourNotes", e.target.value)}
                        placeholder="Ej.: Playa Blanca con almuerzo"
                      />
                    </label>
                  )}
                  {simple && (
                    <label className="aux-wide">
                      Otras observaciones · opcional
                      <Textarea
                        maxLength={6000}
                        rows={3}
                        value={voucher.notes}
                        onChange={(e) => update("notes", e.target.value)}
                      />
                    </label>
                  )}
                  <section
                    className="aux-wide aux-voucher-images"
                    aria-label="Imágenes del itinerario"
                  >
                    <input
                      ref={flightImageInput}
                      type="file"
                      hidden
                      aria-label="Imagen de los vuelos"
                      multiple
                      accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                      onChange={(e) => attachImages(e.currentTarget)}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => flightImageInput.current?.click()}
                    >
                      Adjuntar imagen de los vuelos · opcional
                    </Button>
                    <p className="aux-muted">
                      Hasta 3 imágenes JPG o PNG · 5 MB por imagen. La primera
                      imagen se ubicará en la segunda hoja del voucher. Las
                      imágenes adicionales se conservan en páginas siguientes,
                      completas y sin recortes.
                    </p>
                    <div className="aux-voucher-image-grid">
                      {(voucher.images || []).map((image) => (
                        <figure key={image.id}>
                          <img
                            src={
                              "/api/auxiliary-operational/transfers/" +
                              saved?.id +
                              "/image?imageId=" +
                              encodeURIComponent(image.id)
                            }
                            alt={"Itinerario adjunto: " + image.name}
                          />
                          <figcaption>{image.name}</figcaption>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              update(
                                "images",
                                voucher.images?.filter(
                                  (item) => item.id !== image.id,
                                ),
                              )
                            }
                          >
                            Quitar imagen
                          </Button>
                        </figure>
                      ))}
                      {imageFiles.map((file, index) => (
                        <figure key={index}>
                          <img
                            src={imagePreviews[index]}
                            alt={"Vista previa: " + file.name}
                          />
                          <figcaption>{file.name} · sin guardar</figcaption>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setImageFiles((files) =>
                                files.filter((_, i) => i !== index),
                              );
                              operation.current = null;
                              setVoucher((v) => ({ ...v, confirmed: false }));
                            }}
                          >
                            Quitar imagen
                          </Button>
                        </figure>
                      ))}
                    </div>
                  </section>
                  {!simple && (
                    <label className="aux-check aux-wide">
                      <input
                        type="checkbox"
                        className="accent-primary"
                        required
                        checked={voucher.confirmed}
                        onChange={(e) => update("confirmed", e.target.checked)}
                      />{" "}
                      Revisé pasajeros, ruta, fechas y horas de recogida.
                    </label>
                  )}
                  <Button type="submit" className="aux-wide">
                    <Save size={17} />
                    {busy
                      ? "Guardando…"
                      : saved
                        ? "Guardar cambios"
                        : "Guardar y preparar PDF"}
                  </Button>
                </fieldset>
              </form>
              <p className="aux-muted">{voucherSupportContact}</p>
              {saved && (
                <div className="aux-download">
                  <span>
                    Voucher {saved.data.reservationCode} ·{" "}
                    {dirty
                      ? "Cambios sin guardar"
                      : `Versión ${saved.revision}`}
                  </span>
                  {dirty ? (
                    <p>Guarda los cambios para descargar el PDF actualizado.</p>
                  ) : (
                    <a
                      className="aux-download-button"
                      href={
                        "/api/auxiliary-operational/transfers/" +
                        saved.id +
                        "/pdf"
                      }
                    >
                      <Download size={18} /> Descargar voucher en PDF
                    </a>
                  )}
                  {canEdit && (
                    <Button
                      type="button"
                      variant="destructive"
                      disabled={busy}
                      onClick={() => void remove(saved)}
                    >
                      <Trash2 size={16} /> Eliminar voucher
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
          {simple && profile && (
            <aside
              className="aux-card aux-transfer-preview"
              aria-label="Vista previa del contenido del voucher"
            >
              <p className="aux-transfer-kicker">
                VOUCHER DE SERVICIOS ·{" "}
                {transferDestinations[voucher.destination]}
              </p>
              <h2>{voucher.operator || profile.name}</h2>
              <dl className="aux-transfer-facts">
                <div>
                  <dt>Titular</dt>
                  <dd>{voucher.passengers || "Nombre del titular"}</dd>
                </div>
                <div>
                  <dt>Fecha</dt>
                  <dd>
                    {date(voucher.date) +
                      (voucher.returnDate
                        ? " al " + date(voucher.returnDate)
                        : "") || "Fecha de viaje"}
                  </dd>
                </div>
                <div>
                  <dt>Hotel</dt>
                  <dd>{voucher.dropoff || "Hotel de alojamiento"}</dd>
                </div>
                <div>
                  <dt>Personas</dt>
                  <dd>{voucher.passengerCount || "—"}</dd>
                </div>
              </dl>
              {voucher.phone && (
                <p>
                  <strong>Celular:</strong> {voucher.phone}
                </p>
              )}
              <h3>{transferVoucherServiceTitle(voucher)}</h3>
              {voucher.tours && (
                <p>
                  <strong>Tours incluidos:</strong> {voucher.tourNotes}
                </p>
              )}
              {voucher.notes && (
                <p>
                  <strong>
                    {voucher.template === "taximarino"
                      ? "Detalle del servicio y observaciones"
                      : "Observaciones"}
                    :
                  </strong>{" "}
                  {voucher.notes}
                </p>
              )}
              <TransferFlightPreview
                voucher={voucher}
                hasImages={imageFiles.length > 0}
              />
              {voucher.operatorReference && (
                <p>
                  <strong>Confirmación:</strong> {voucher.operatorReference}
                </p>
              )}
              {transferVoucherSections(
                voucher,
                voucher.template as keyof typeof transferProfiles,
              ).map((s) => (
                <div key={s.title}>
                  <h4>{s.title}</h4>
                  <p>{s.text}</p>
                </div>
              ))}
              {voucher.tours && profile.excluded && (
                <p>
                  <strong>No incluye:</strong> {profile.excluded}
                </p>
              )}
              <div className="aux-transfer-operator">
                <strong>Contacto del operador</strong>
                {profile.contacts.map((c) => (
                  <span key={c}>{c}</span>
                ))}
              </div>
            </aside>
          )}
        </div>
      )}
      {view === "history" && (
        <Card className="mb-5">
          <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
            <CardTitle className="text-lg">Traslados guardados</CardTitle>
            <span className="aux-badge">{total}</span>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="aux-form">
              <label>
                Buscar por número de reserva
                <Input
                  type="search"
                  maxLength={200}
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                />
              </label>
              <label>
                Filtrar destino
                <Select
                  value={filter || "all"}
                  onValueChange={(value) => {
                    setFilter(value === "all" ? "" : value);
                    setPage(1);
                  }}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Todos los destinos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los destinos</SelectItem>
                    {Object.entries(transferDestinations).map(
                      ([key, label]) => (
                        <SelectItem key={key} value={key}>
                          {label}
                        </SelectItem>
                      ),
                    )}
                  </SelectContent>
                </Select>
              </label>
            </div>
            <div className="aux-table">
              <table>
                <thead>
                  <tr>
                    <th>Voucher / destino</th>
                    <th>Servicio y fechas</th>
                    <th>Pasajeros</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {entries.map((v) => (
                    <tr key={v.id}>
                      <td>
                        <strong>{v.data.reservationCode}</strong>
                        <small>
                          {transferDestinations[v.data.destination]}
                        </small>
                      </td>
                      <td>
                        {transferVoucherServiceTitle(v.data)}
                        <small>
                          {date(v.data.date)}
                          {v.data.time ? " · " + v.data.time : ""}
                          {v.data.service === "roundtrip"
                            ? ` / ${date(v.data.returnDate)} · ${v.data.returnTime}`
                            : ""}
                        </small>
                      </td>
                      <td>{v.data.passengerCount}</td>
                      <td>
                        <div className="aux-actions">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => open(v)}
                          >
                            {canEdit ? "Abrir / editar" : "Consultar"}
                          </Button>
                          <a
                            href={
                              "/api/auxiliary-operational/transfers/" +
                              v.id +
                              "/pdf"
                            }
                          >
                            <Download size={15} /> PDF
                          </a>
                          {canEdit && (
                            <Button
                              type="button"
                              size="sm"
                              variant="destructive"
                              disabled={busy}
                              onClick={() => void remove(v)}
                            >
                              <Trash2 size={15} /> Eliminar
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {!entries.length && (
              <div
                className="aux-notice flex flex-wrap items-center justify-between gap-3"
                role="status"
              >
                <p className="m-0">
                  {query.trim() || filter
                    ? "No hay vouchers que coincidan con estos filtros."
                    : "Todavía no hay traslados guardados."}
                </p>
                {(query.trim() || filter) && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setQuery("");
                      setFilter("");
                      setPage(1);
                    }}
                  >
                    Limpiar filtros
                  </Button>
                )}
              </div>
            )}
            <div className="aux-actions">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy || page <= 1}
                onClick={() => setPage((v) => v - 1)}
              >
                Anterior
              </Button>
              <small>
                {page} / {pages}
              </small>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy || page >= pages}
                onClick={() => setPage((v) => v + 1)}
              >
                Siguiente
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={() => void load().catch((e) => setError(e.message))}
              >
                Actualizar
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}
