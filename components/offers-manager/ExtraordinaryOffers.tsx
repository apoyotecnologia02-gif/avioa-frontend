"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/axios";
import { safeCatalogLink } from "@/lib/offers-manager/catalog-view";
import { useOffersWorkspace } from "./OffersWorkspaceProvider";

type Deal = {
  transfer?: "with" | "without";
  state?: string;
  actor?: string;
  version?: number;
  alertId?: string;
  detectedDay?: string;
  events?: { at: string; actor: string; state: string }[];
  checks?: {
    hours: number;
    due: string;
    result?: { status: string; room?: string; price?: number; at?: string };
  }[];
  confidence?: string;
  level?: string;
  warnings?: string[];
  alternatives?: Deal[];
  key: string;
  hotel: string;
  origin: string;
  destination: string;
  room: string;
  board: string;
  nights: number;
  departure: string;
  returnDate: string;
  price: number;
  previous: number;
  savings: number;
  drop: number;
  samples: number;
  referenceDay: string;
  referenceDeparture: string;
  hotelUrl: string;
  flightUrl: string;
};
type Feed = {
  managed?: boolean;
  canUpdate?: boolean;
  day: string;
  latest: string | null;
  items: Deal[];
  checkedAt: number;
};
const cop = (p: number) => "$" + p.toLocaleString("es-CO");
const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
function read(key: string): string[] {
  try {
    const a = JSON.parse(localStorage.getItem(key) || "[]");
    return Array.isArray(a) ? a : [];
  } catch {
    return [];
  }
}
export function useExtraordinary() {
  const { session, phase } = useOffersWorkspace();
  const user = phase === "ready" && session?.canRead ? session.userId : "";
  const [state, setState] = useState<{
    owner: string;
    archive: boolean;
    feed?: Feed;
    error?: boolean;
  }>();
  const [seen, setSeen] = useState<string[]>([]);
  const [tick, reload] = useState(0);
  const [history, setHistory] = useState(false);
  const [busy, setBusy] = useState(false);
  const storage = "avioa:extra:v6:" + user;
  useEffect(() => {
    if (!user) return;
    const controller = new AbortController();
    let active = false;
    const sync = () => setSeen(read(storage));
    sync();
    async function refresh() {
      if (active || document.hidden) return;
      active = true;
      setBusy(true);
      try {
        const { data } = await api.get<Feed>(
          "/offers-manager/native/catalog/extraordinary",
          {
            params: history ? { history: 1 } : {},
            signal: controller.signal,
            timeout: 45000,
          },
        );
        if (!Array.isArray(data?.items) || data.day !== today()) throw Error();
        if (!controller.signal.aborted)
          setState({ owner: user, archive: history, feed: data });
      } catch {
        if (!controller.signal.aborted)
          setState({ owner: user, archive: history, error: true });
      } finally {
        active = false;
        if (!controller.signal.aborted) setBusy(false);
      }
    }
    void refresh();
    const timer = setInterval(refresh, 180000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("storage", sync);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("storage", sync);
    };
  }, [user, storage, tick, history]);
  const view =
    user && state?.owner === user && state.archive === history
      ? state
      : undefined;
  const feed = view?.feed?.day === today() ? view.feed : undefined;
  function mark(key: string) {
    const keys = Array.from(new Set([...read(storage), ...seen, key])).filter(
      (k) => k.startsWith(today() + "|"),
    );
    setSeen(keys);
    try {
      localStorage.setItem(storage, JSON.stringify(keys));
      window.dispatchEvent(new Event("avioa:extra"));
    } catch {
      /* Session only */
    }
  }
  return {
    feed,
    history,
    toggle: () => {
      setState(undefined);
      setHistory((x) => !x);
    },
    seen,
    mark,
    busy,
    count: history
      ? 0
      : (feed?.items.filter(
          (r) =>
            !seen.includes(r.key) &&
            !["Descartada", "Oferta comercial creada"].includes(r.state || ""),
        ).length ?? 0),
    error: view?.error,
    refresh: () => reload((x) => x + 1),
    user,
    phase,
  };
}

export function ExtraordinaryOffers({
  alerts: a,
}: {
  alerts: ReturnType<typeof useExtraordinary>;
}) {
  const { feed } = a;
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  async function change(r: Deal, state: string) {
    if (saving || state === r.state) return;
    setSaving(true);
    try {
      await api.post("/offers-manager/native/catalog/extraordinary/status", {
        alertId: r.alertId,
        version: r.version,
        state,
      });
      setNotice("Estado actualizado.");
      window.dispatchEvent(new Event("avioa:extra"));
    } catch {
      setNotice("No se guardó. Revisa el estado actualizado y tus permisos.");
    } finally {
      setSaving(false);
      a.refresh();
    }
  }
  const [filter, setFilter] = useState("Todas");
  const [ai, setAi] = useState(false);
  const groups = (feed?.items ?? []).filter(
    (r) =>
      !ai ||
      /^(TODO INCLUIDO|ALL INCLUSIVE|AI)\b/i.test(r.board.replace(/-/g, " ")),
  );
  const matches = (r: Deal, label: string) =>
    label === "Todas" ||
    (label === "Sin traslados" && r.transfer === "without") ||
    (label === "Por validar"
      ? [r, ...(r.alternatives ?? [])].some((x) => x.warnings?.length)
      : [r, ...(r.alternatives ?? [])].some((x) => x.level === label));
  const visible = groups.filter((r) => matches(r, filter));
  if (!a.user)
    return (
      <p>
        {a.phase === "loading"
          ? "Cargando permisos…"
          : "No se pudo habilitar la lectura de ofertas."}
      </p>
    );
  return (
    <section className="space-y-4 rounded-xl border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">
          Ofertas extraordinarias ·{" "}
          {a.history ? "Histórico de 30 días" : a.count + " sin ver"}
        </h2>
        {(feed?.managed || a.history) && (
          <button
            type="button"
            className="text-sm font-semibold text-primary"
            onClick={() => {
              setFilter("Todas");
              setAi(false);
              a.toggle();
            }}
          >
            {a.history ? "Volver a hoy" : "Histórico"}
          </button>
        )}
        <button
          type="button"
          className="text-sm font-semibold text-primary"
          disabled={a.busy}
          onClick={a.refresh}
        >
          {a.busy ? "Consultando…" : "Actualizar"}
        </button>
      </div>
      <p className="text-sm text-muted-foreground">
        Paquetes desde 10 % por debajo del mínimo de los 60 días anteriores.
        Comparamos la misma ruta, hotel, habitación, régimen y noches en al
        menos 3 días de captura. Pueden cambiar las fechas, los vuelos y las
        condiciones. Verifica disponibilidad y precio antes de cotizar.
        Excepcional desde 25 %, extraordinaria desde 15 % y oportunidad desde 10
        %. La confianza refleja los días comparables (baja 3–6, media 7–19, alta
        20 o más).
      </p>
      <p role="status">{notice}</p>
      {a.error ? (
        <p role="alert">
          No se pudo consultar el histórico. Intenta actualizar.
        </p>
      ) : !feed ? (
        <p>Consultando capturas…</p>
      ) : !a.history && feed.latest !== feed.day ? (
        <p>
          Aún no hay captura sincronizada de hoy. Última disponible ·{" "}
          {feed.latest || "ninguna"}
        </p>
      ) : (
        <>
          <p className="text-xs text-muted-foreground">
            Consulta del histórico ·{" "}
            {new Date(feed.checkedAt).toLocaleString("es-CO", {
              timeZone: "America/Bogota",
            })}{" "}
            Bogotá · Las vistas son personales en este navegador.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            {[
              "Todas",
              "Excepcional",
              "Extraordinaria",
              "Oportunidad",
              "Por validar",
              "Sin traslados",
            ].map((label) => (
              <button
                key={label}
                type="button"
                aria-pressed={filter === label}
                onClick={() => setFilter(label)}
                className="rounded-full border px-3 py-2 text-xs font-semibold aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              >
                {label} · {groups.filter((r) => matches(r, label)).length}
              </button>
            ))}
            <label className="ml-auto flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={ai}
                onChange={(e) => setAi(e.target.checked)}
              />
              Solo todo incluido
            </label>
          </div>
          <p className="text-xs text-muted-foreground">
            Cada tarjeta cuenta una vez en el aviso. Sus habitaciones pueden
            aparecer en varias categorías.
          </p>
          {feed.items.length > 0 && !visible.length && (
            <p>Sin resultados con estos filtros.</p>
          )}
          {!feed.items.length && (
            <p>Sin coincidencias con suficiente historial por ahora.</p>
          )}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {visible.map((r) => (
              <article
                key={r.key}
                className="space-y-3 rounded-2xl border border-amber-500/60 p-5 shadow-sm"
              >
                <div className="flex justify-between gap-2 text-sm font-semibold">
                  <span>
                    {r.origin} → {r.destination}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2 text-amber-950">
                    {a.history
                      ? r.detectedDay
                      : a.seen.includes(r.key)
                        ? "Vista"
                        : "Nueva"}{" "}
                    · −{r.drop.toLocaleString("es-CO")}%
                  </span>
                </div>
                <p className="text-sm font-semibold">
                  {r.level ?? "Extraordinaria"} · Confianza{" "}
                  {r.confidence ?? "sin calcular"}
                </p>
                {[
                  ...new Set(
                    [r, ...(r.alternatives ?? [])].flatMap(
                      (x) => x.warnings ?? [],
                    ),
                  ),
                ].map((w) => (
                  <p
                    className="rounded-md bg-amber-50 p-2 text-xs text-amber-950"
                    key={w}
                  >
                    Por validar · {w}
                  </p>
                ))}
                <h3 className="text-lg font-bold">{r.hotel}</h3>
                <p className="text-sm">
                  {r.board} · {r.room}
                  <br />
                  {r.departure} al {r.returnDate} · {r.nights} noches
                </p>
                <p>
                  <strong className="text-2xl">{cop(r.price)}</strong> COP{" "}
                  <br />
                  <span className="text-xs">
                    Por persona · 2 adultos ·{" "}
                    {r.state === "Tarifa verificada"
                      ? "Tarifa verificada"
                      : "Precio de captura"}
                  </span>
                </p>
                {r.transfer && (
                  <p className="text-sm font-semibold">
                    {r.transfer === "with"
                      ? "Incluye traslados."
                      : "No incluye traslados."}
                  </p>
                )}
                {r.transfer &&
                  !a.history &&
                  !["Descartada", "Precio actualizado"].includes(
                    r.state || "",
                  ) && (
                    <details className="rounded-md border p-2 text-sm">
                      <summary className="cursor-pointer font-semibold">
                        Texto comercial
                      </summary>
                      <p className="mt-2">
                        {r.destination} desde {r.origin} · {r.departure} al{" "}
                        {r.returnDate} · {r.nights} noches
                      </p>
                      <p>
                        Vuelos y alojamiento en {r.hotel}, {r.room} · {r.board}.
                      </p>
                      <p>
                        Precio final por persona en ocupación doble ·{" "}
                        {cop(r.price)} COP.{" "}
                        {r.transfer === "with"
                          ? "Incluye traslados."
                          : "No incluye traslados."}{" "}
                        Sujeto a disponibilidad y confirmación de tarifa.
                      </p>
                    </details>
                  )}
                {r.state && (
                  <div className="space-y-2 border-y py-2 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong>{r.state}</strong>
                      {feed.canUpdate && (
                        <select
                          aria-label={"Estado comercial de " + r.hotel}
                          className="rounded border bg-background p-1"
                          disabled={saving}
                          value={r.state}
                          onChange={(e) => change(r, e.target.value)}
                        >
                          {[
                            "Nueva",
                            "En revisión",
                            "Tarifa verificada",
                            "Oferta comercial creada",
                            "Descartada",
                            "Precio actualizado",
                          ].map((name) => (
                            <option key={name}>{name}</option>
                          ))}
                        </select>
                      )}
                    </div>
                    {r.actor && <p>Último cambio · {r.actor}</p>}
                    {!!r.events?.length && (
                      <details>
                        <summary>Actividad comercial</summary>
                        {r.events.map((e, i) => (
                          <p key={i}>
                            {new Date(e.at).toLocaleString("es-CO", {
                              timeZone: "America/Bogota",
                            })}{" "}
                            · {e.actor} · {e.state}
                          </p>
                        ))}
                      </details>
                    )}
                    {!!r.checks?.length && (
                      <details>
                        <summary>
                          Revalidaciones ·{" "}
                          {r.checks.filter((t) => t.result).length}/
                          {r.checks.length}
                        </summary>
                        {r.checks.map((t) => (
                          <p key={t.hours}>
                            +{t.hours} h · {t.result?.status ?? "Sin resultado"}{" "}
                            {t.result?.room}{" "}
                            {t.result?.price
                              ? cop(t.result.price) + " COP"
                              : ""}{" "}
                            {t.result?.at &&
                              new Date(t.result.at).toLocaleString("es-CO", {
                                timeZone: "America/Bogota",
                              })}
                          </p>
                        ))}
                      </details>
                    )}
                  </div>
                )}
                <p className="text-sm">
                  <strong>Ahorro de {cop(r.savings)}</strong> frente al mínimo
                  de {cop(r.previous)} en {r.samples} días de captura.
                </p>
                <p className="text-xs text-muted-foreground">
                  Referencia del {r.referenceDay} para viajar el{" "}
                  {r.referenceDeparture}.
                </p>
                {!!r.alternatives?.length && (
                  <details className="rounded-md bg-muted/40 p-3 text-sm">
                    <summary className="cursor-pointer font-semibold">
                      Otras habitaciones ({r.alternatives.length})
                    </summary>
                    {r.alternatives.map((x) => (
                      <div key={x.key} className="mt-2 space-y-1 border-t pt-2">
                        <strong>
                          {x.room} · {cop(x.price)} COP
                        </strong>
                        <p>
                          {x.level} · −{x.drop.toLocaleString("es-CO")}% ·
                          Confianza {x.confidence} ({x.samples} días)
                        </p>
                        <p>
                          Mínimo {cop(x.previous)} · Ahorro {cop(x.savings)}
                        </p>
                        <p>
                          Referencia del {x.referenceDay} para viajar el{" "}
                          {x.referenceDeparture}
                        </p>
                        {x.warnings?.map((w) => (
                          <p key={w}>Por validar · {w}</p>
                        ))}
                        {[
                          ["Ver hotel", x.hotelUrl],
                          ["Ver vuelo", x.flightUrl],
                        ].map(([text, url]) =>
                          safeCatalogLink(url) ? (
                            <a
                              key={text}
                              className="mr-3 text-primary"
                              href={safeCatalogLink(url)}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              {text} ↗
                            </a>
                          ) : null,
                        )}
                      </div>
                    ))}
                  </details>
                )}
                <div className="flex flex-wrap gap-4 border-t pt-3 text-sm font-semibold text-primary">
                  {[
                    ["Ver hotel", r.hotelUrl],
                    ["Ver vuelo", r.flightUrl],
                  ].map(([label, url]) =>
                    safeCatalogLink(url) ? (
                      <a
                        key={label}
                        href={safeCatalogLink(url)}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {label} ↗
                      </a>
                    ) : null,
                  )}
                  {!a.history && !a.seen.includes(r.key) && (
                    <button
                      type="button"
                      className="ml-auto"
                      onClick={() => a.mark(r.key)}
                    >
                      Marcar vista
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
    </section>
  );
}
