"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/axios";
import { safeCatalogLink } from "@/lib/offers-manager/catalog-view";
import { useOffersWorkspace } from "./OffersWorkspaceProvider";

type Deal = {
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
    feed?: Feed;
    error?: boolean;
  }>();
  const [seen, setSeen] = useState<string[]>([]);
  const [tick, reload] = useState(0);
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
          { signal: controller.signal, timeout: 45000 },
        );
        if (!Array.isArray(data?.items) || data.day !== today()) throw Error();
        if (!controller.signal.aborted) setState({ owner: user, feed: data });
      } catch {
        if (!controller.signal.aborted) setState({ owner: user, error: true });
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
  }, [user, storage, tick]);
  const view = user && state?.owner === user ? state : undefined;
  const feed = view?.feed?.day === today() ? view.feed : undefined;
  function mark(key: string) {
    const keys = Array.from(new Set([...read(storage), ...seen, key])).filter(
      (k) => k.startsWith(today() + "|"),
    );
    setSeen(keys);
    try {
      localStorage.setItem(storage, JSON.stringify(keys));
    } catch {
      /* Session only */
    }
  }
  return {
    feed,
    seen,
    mark,
    busy,
    count: feed?.items.filter((r) => !seen.includes(r.key)).length ?? 0,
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
          Ofertas extraordinarias · {a.count} sin ver
        </h2>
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
        Paquetes de hoy al menos 15 % por debajo del mínimo de los 60 días
        anteriores. Comparamos la misma ruta, hotel, habitación, régimen y
        noches en al menos 3 días de captura. Pueden cambiar las fechas, los
        vuelos y las condiciones. Verifica disponibilidad y precio antes de
        cotizar.
      </p>
      {a.error ? (
        <p role="alert">
          No se pudo consultar el histórico. Intenta actualizar.
        </p>
      ) : !feed ? (
        <p>Consultando capturas…</p>
      ) : feed.latest !== feed.day ? (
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
          {!feed.items.length && (
            <p>Sin coincidencias con suficiente historial por ahora.</p>
          )}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {feed.items.map((r) => (
              <article
                key={r.key}
                className="space-y-3 rounded-2xl border border-amber-500/60 p-5 shadow-sm"
              >
                <div className="flex justify-between gap-2 text-sm font-semibold">
                  <span>
                    {r.origin} → {r.destination}
                  </span>
                  <span className="rounded-full bg-amber-100 px-2 text-amber-950">
                    {a.seen.includes(r.key) ? "Vista" : "Nueva"} · −
                    {r.drop.toLocaleString("es-CO")}%
                  </span>
                </div>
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
                    Por persona · 2 adultos · Por verificar
                  </span>
                </p>
                <p className="text-sm">
                  <strong>Ahorro de {cop(r.savings)}</strong> frente al mínimo
                  de {cop(r.previous)} en {r.samples} días de captura.
                </p>
                <p className="text-xs text-muted-foreground">
                  Referencia del {r.referenceDay} para viajar el{" "}
                  {r.referenceDeparture}.
                </p>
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
                  {!a.seen.includes(r.key) && (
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
