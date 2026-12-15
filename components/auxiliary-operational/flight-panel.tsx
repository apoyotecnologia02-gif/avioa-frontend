"use client";
import {
  auxiliaryFetch,
  isRequestCanceled,
} from "@/lib/auxiliary-operational/client";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Plane, Plus, Save, Download, Trash2, Copy } from "lucide-react";
import { useRefreshableEffect } from "@/hooks/useAuxiliaryOperational";
import {
  newFlightItinerary,
  type FlightItinerary,
  type SavedFlightItinerary,
} from "@/lib/auxiliary-operational/domain/flight-itinerary";
import {
  TRANSFER_IMAGE_LIMIT,
  TRANSFER_IMAGE_BYTES,
} from "@/lib/auxiliary-operational/domain/transfer-images";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
async function api<T>(path: string, init?: RequestInit) {
  const response = await auxiliaryFetch(
      "/api/auxiliary-operational/flights" + path,
      { cache: "no-store", ...init },
    ),
    result = (await response.json()) as T & { error?: string };
  if (!response.ok)
    throw Error(result.error || "No se pudo completar la solicitud.");
  return result;
}
export default function FlightPanel({
  canEdit,
  passengerText,
}: {
  canEdit: boolean;
  passengerText: string;
}) {
  const [data, setData] = useState<FlightItinerary>(newFlightItinerary),
    [saved, setSaved] = useState<SavedFlightItinerary | null>(null),
    [files, setFiles] = useState<File[]>([]),
    [previews, setPreviews] = useState<string[]>([]),
    [rows, setRows] = useState<SavedFlightItinerary[]>([]),
    [query, setQuery] = useState(""),
    [page, setPage] = useState(1),
    [pages, setPages] = useState(1),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [view, setView] = useState<"edit" | "history">("edit");
  const operation = useRef<string | null>(null);
  const dirty =
    files.length > 0 ||
    JSON.stringify(data) !==
      JSON.stringify(saved?.data || newFlightItinerary());
  useEffect(() => {
    const urls = files.map((f) => URL.createObjectURL(f));
    setPreviews(urls);
    return () => urls.forEach((u) => URL.revokeObjectURL(u));
  }, [files]);
  const load = useCallback(
    async (signal?: AbortSignal) => {
      const result = await api<{
        itineraries: SavedFlightItinerary[];
        pages: number;
      }>("?q=" + encodeURIComponent(query) + "&page=" + page, { signal });
      setRows(result.itineraries);
      setPages(result.pages);
      if (page > result.pages) setPage(result.pages);
    },
    [query, page],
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
      clearTimeout(timer);
      c.abort();
    };
  }, [load]);
  function update<K extends keyof FlightItinerary>(
    key: K,
    value: FlightItinerary[K],
  ) {
    setData((current) => ({
      ...current,
      [key]: value,
      confirmed: key === "confirmed" ? (value as boolean) : false,
    }));
    operation.current = null;
    setNotice("");
  }
  function reset() {
    if (dirty && !confirm("¿Descartar los cambios de este itinerario?")) return;
    setData(newFlightItinerary());
    setSaved(null);
    setFiles([]);
    operation.current = null;
    setError("");
    setNotice("");
    setView("edit");
  }
  function open(row: SavedFlightItinerary) {
    if (dirty && !confirm("¿Descartar los cambios y abrir este itinerario?"))
      return;
    setSaved(row);
    setData({ ...row.data });
    setFiles([]);
    operation.current = null;
    setView("edit");
    setError("");
    setNotice("");
  }
  function attach(input: HTMLInputElement) {
    const incoming = Array.from(input.files || []);
    input.value = "";
    if (!incoming.length) return;
    if (
      (data.images?.length || 0) + files.length + incoming.length >
      TRANSFER_IMAGE_LIMIT
    ) {
      setError("Puedes adjuntar hasta 3 imágenes.");
      return;
    }
    if (
      incoming.some(
        (f) =>
          !["image/jpeg", "image/png"].includes(f.type) ||
          f.size < 1 ||
          f.size > TRANSFER_IMAGE_BYTES,
      )
    ) {
      setError("Usa imágenes JPG o PNG de hasta 5 MB cada una.");
      return;
    }
    setFiles((current) => [...current, ...incoming]);
    update("confirmed", false);
    setError("");
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy || !canEdit) return;
    if (!(data.images?.length || files.length)) {
      setError("Adjunta al menos una imagen del itinerario de vuelo.");
      return;
    }
    setBusy(true);
    setError("");
    setNotice("");
    try {
      operation.current ??= crypto.randomUUID();
      const payload = JSON.stringify({
          id: saved?.id || null,
          revision: saved?.revision || 0,
          requestId: operation.current,
          data,
        }),
        form = new FormData();
      form.set("payload", payload);
      files.forEach((f) => form.append("images", f));
      const result = await api<{ itinerary: SavedFlightItinerary }>(
        "",
        files.length
          ? { method: "POST", body: form }
          : {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: payload,
            },
      );
      setSaved(result.itinerary);
      setData({ ...result.itinerary.data });
      setFiles([]);
      operation.current = null;
      setNotice("Itinerario guardado. Ya puedes descargar el PDF membreteado.");
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function remove(row: SavedFlightItinerary) {
    if (
      busy ||
      !canEdit ||
      !confirm(
        "¿Eliminar el itinerario " +
          row.data.reservationCode +
          " y sus imágenes?",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      await api("/" + row.id, { method: "DELETE" });
      if (saved?.id === row.id) {
        setSaved(null);
        setData(newFlightItinerary());
        setFiles([]);
      }
      await load();
      setNotice("Itinerario eliminado.");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const imageUrl = (id: string) =>
    "/api/auxiliary-operational/flights/" +
    saved?.id +
    "/image?imageId=" +
    encodeURIComponent(id);
  return (
    <>
      <Card className="mb-5">
        <CardHeader className="flex flex-row items-center justify-between gap-4 space-y-0">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Plane size={21} /> Itinerarios de vuelos
            </CardTitle>
            <CardDescription className="mt-2">
              Hoja membreteada de aVioa para enviar al pasajero. Completa la
              aerolínea, el código de reserva, los datos de los pasajeros y la
              imagen del vuelo de regreso o del itinerario completo.
            </CardDescription>
          </div>
          {canEdit && (
            <Button
              variant="outline"
              type="button"
              disabled={busy}
              onClick={reset}
            >
              <Plus size={17} /> Nuevo itinerario
            </Button>
          )}
        </CardHeader>
        <CardContent className="pt-0">
          <Tabs
            value={view}
            onValueChange={(value) => setView(value as typeof view)}
          >
            <TabsList aria-label="Secciones de itinerarios de vuelos">
              <TabsTrigger value="edit">Crear o editar</TabsTrigger>
              <TabsTrigger value="history">Itinerarios guardados</TabsTrigger>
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
        <div className="aux-transfer-layout">
          <Card className="mb-5">
            <CardContent>
              <form onSubmit={save}>
                <fieldset className="aux-form" disabled={busy || !canEdit}>
                  <label>
                    Aerolínea
                    <Input
                      maxLength={120}
                      value={data.airline || ""}
                      onChange={(e) => update("airline", e.target.value)}
                      placeholder="Ej.: Avianca, LATAM, JetSMART"
                    />
                  </label>
                  <label>
                    Código de reserva
                    <Input
                      required
                      maxLength={120}
                      value={data.reservationCode}
                      onChange={(e) =>
                        update("reservationCode", e.target.value)
                      }
                      placeholder="Código de la aerolínea · puedes incluir varios"
                    />
                  </label>
                  <label className="aux-wide">
                    Datos de los pasajeros
                    <Textarea
                      required
                      rows={8}
                      maxLength={6000}
                      value={data.passengers}
                      onChange={(e) => update("passengers", e.target.value)}
                      placeholder="Nombre completo · Documento · Fecha de nacimiento. Un pasajero por línea."
                    />
                  </label>
                  {passengerText && (
                    <Button
                      className="aux-wide"
                      type="button"
                      variant="outline"
                      onClick={() => update("passengers", passengerText)}
                    >
                      <Copy size={16} /> Usar pasajeros transcritos
                    </Button>
                  )}
                  <section className="aux-wide aux-voucher-images">
                    <label>
                      Imagen del vuelo o itinerario
                      <input
                        type="file"
                        className="w-full text-sm file:mr-3 file:rounded-md file:border file:border-input file:bg-background file:px-3 file:py-2 file:text-foreground dark:file:bg-muted"
                        multiple
                        accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                        onChange={(e) => attach(e.currentTarget)}
                      />
                    </label>
                    <p className="aux-muted">
                      Al menos 1 imagen · hasta 3 JPG o PNG de 5 MB cada una. Se
                      imprimen completas, sin recortar.
                    </p>
                    <div className="aux-voucher-image-grid">
                      {data.images?.map((image) => (
                        <figure key={image.id}>
                          <img
                            alt={"Itinerario: " + image.name}
                            src={imageUrl(image.id)}
                          />
                          <figcaption>{image.name}</figcaption>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              update(
                                "images",
                                data.images?.filter((i) => i.id !== image.id),
                              )
                            }
                          >
                            Quitar imagen
                          </Button>
                        </figure>
                      ))}
                      {files.map((file, i) => (
                        <figure key={i}>
                          <img
                            alt={"Vista previa: " + file.name}
                            src={previews[i]}
                          />
                          <figcaption>{file.name} · sin guardar</figcaption>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setFiles((current) =>
                                current.filter((_, index) => index !== i),
                              );
                              update("confirmed", false);
                            }}
                          >
                            Quitar imagen
                          </Button>
                        </figure>
                      ))}
                    </div>
                  </section>
                  <label className="aux-check aux-wide">
                    <input
                      required
                      type="checkbox"
                      checked={data.confirmed}
                      onChange={(e) => update("confirmed", e.target.checked)}
                    />{" "}
                    Revisé la aerolínea, el código de reserva, los pasajeros y
                    la imagen del vuelo.
                  </label>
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
              {saved && (
                <div className="aux-download">
                  <span>
                    Reserva {saved.data.reservationCode} ·{" "}
                    {dirty
                      ? "Cambios sin guardar"
                      : "Versión " + saved.revision}
                  </span>
                  {!dirty ? (
                    <a
                      className="aux-download-button"
                      href={
                        "/api/auxiliary-operational/flights/" +
                        saved.id +
                        "/pdf"
                      }
                    >
                      <Download size={17} /> Descargar itinerario en PDF
                    </a>
                  ) : (
                    <p>
                      Guarda los cambios para descargar el documento
                      actualizado.
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
          <aside className="aux-card aux-flight-preview">
            <div className="aux-flight-letterhead">
              <img
                src="/avioa-logo.png"
                alt="aVioa Agencia de Viajes"
                width={500}
                height={260}
              />
              <span>DOCUMENTOS DE VIAJE</span>
            </div>
            <h2 className="aux-flight-title">Itinerario de vuelos</h2>
            <dl className="aux-flight-summary">
              <div>
                <dt>Aerolínea</dt>
                <dd>{data.airline || "Por completar"}</dd>
              </div>
              <div>
                <dt>Código de reserva</dt>
                <dd>{data.reservationCode || "Por completar"}</dd>
              </div>
            </dl>
            <h3>Pasajeros</h3>
            <div className="aux-flight-passengers">
              {data.passengers || "Aquí aparecerán los datos de los pasajeros."}
            </div>
            <h3>Itinerario de vuelos</h3>
            {data.images?.map((image) => (
              <img
                className="aux-flight-image"
                key={image.id}
                alt={image.name}
                src={imageUrl(image.id)}
              />
            ))}
            {previews.map((url, i) => (
              <img
                className="aux-flight-image"
                key={url}
                src={url}
                alt={"Imagen del itinerario " + (i + 1)}
              />
            ))}
            {!data.images?.length && !files.length && (
              <p className="aux-muted">
                La imagen que adjuntes aparecerá aquí.
              </p>
            )}
            <footer>
              INVERSIONES AVIOA S. A. S.
              <br />
              NIT 900971740-2 · RNT 95300
            </footer>
          </aside>
        </div>
      )}
      {view === "history" && (
        <Card className="mb-5">
          <CardHeader>
            <CardTitle className="text-lg">Itinerarios guardados</CardTitle>
            <CardDescription>
              Busca, consulta y descarga los itinerarios guardados.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <label className="flex flex-col gap-2 sm:max-w-sm">
              Buscar por código de reserva
              <Input
                type="search"
                value={query}
                maxLength={200}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
            </label>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reserva</TableHead>
                  <TableHead>Creado por</TableHead>
                  <TableHead>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      <strong>{row.data.reservationCode}</strong>
                      <small>
                        {row.data.airline || "Aerolínea sin registrar"}
                      </small>
                      <small>
                        {row.data.images?.length || 0} imágenes · versión{" "}
                        {row.revision}
                      </small>
                    </TableCell>
                    <TableCell>
                      {row.createdBy}
                      <small>
                        {new Date(row.updatedAt).toLocaleString("es-CO", {
                          timeZone: "America/Bogota",
                        })}
                      </small>
                    </TableCell>
                    <TableCell>
                      <div className="aux-actions">
                        <Button
                          size="sm"
                          variant="outline"
                          type="button"
                          disabled={busy}
                          onClick={() => open(row)}
                        >
                          {canEdit ? "Abrir / editar" : "Consultar"}
                        </Button>
                        <Button size="sm" variant="outline" asChild>
                          <a
                            href={
                              "/api/auxiliary-operational/flights/" +
                              row.id +
                              "/pdf"
                            }
                          >
                            <Download size={15} /> PDF
                          </a>
                        </Button>
                        {canEdit && (
                          <Button
                            size="sm"
                            variant="destructive"
                            type="button"
                            disabled={busy}
                            onClick={() => void remove(row)}
                          >
                            <Trash2 size={15} /> Eliminar
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            {!rows.length && (
              <div
                className="aux-notice flex flex-wrap items-center justify-between gap-3"
                role="status"
              >
                <p className="m-0">
                  {query.trim()
                    ? "No hay itinerarios que coincidan con esta búsqueda."
                    : "Todavía no hay itinerarios guardados."}
                </p>
                {!!query.trim() && (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setQuery("")}
                  >
                    Limpiar búsqueda
                  </Button>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={busy || page <= 1}
                onClick={() => setPage((n) => n - 1)}
              >
                Anterior
              </Button>
              <span className="text-sm text-muted-foreground">
                Página {page} de {pages}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={busy || page >= pages}
                onClick={() => setPage((n) => n + 1)}
              >
                Siguiente
              </Button>
              <Button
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
