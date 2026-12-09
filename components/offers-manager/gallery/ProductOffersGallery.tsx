"use client";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, RefreshCw } from "lucide-react";
import { galleryApi } from "@/lib/offers-manager/gallery-api";
import { galleryLoadView, shouldRefreshGallery, type GalleryResult, type GalleryFailure } from "@/lib/offers-manager/gallery-refresh";
import {
  galleryDefaults,
  galleryPageNumbers,
  galleryPrice,
  galleryPriceBasis,
} from "@/lib/offers-manager/gallery-view";
import { errorText } from "@/lib/offers-manager/workspace-store";
import type {
  GalleryCategory,
  GalleryOffer,
  GalleryOrder,
  GalleryQuery,
  GallerySection,
} from "@/lib/offers-manager/gallery-types";
import { ProductOfferCard } from "./ProductOfferCard";
import { ProductOfferDetail } from "./ProductOfferDetail";
const categories = [
  "Todos",
  "Nacionales",
  "Punta Cana",
  "Caribe",
  "Panamá",
  "Suramérica",
  "Estados Unidos",
  "Europa",
  "Otros",
] as const;
const orders: { value: GalleryOrder; label: string }[] = [
  { value: "relevancia", label: "Más relevantes" },
  { value: "precio", label: "Menor precio primero" },
  { value: "nombre", label: "Nombre A–Z" },
  { value: "actualizacion", label: "Fecha de actualización: más reciente" },
  { value: "actualizacion_asc", label: "Fecha de actualización: más antigua" },
];
const fieldClass =
  "h-14 w-full min-w-0 rounded-[14px] border border-[#dce1e5] dark:border-border bg-white dark:bg-card px-4 text-base text-[#19293b] dark:text-foreground outline-none transition focus:border-[#c4a43b] focus:ring-2 focus:ring-[#c4a43b]/20";
const labelClass =
  "mb-2 block text-xs font-extrabold uppercase tracking-wide text-[#7b8490] dark:text-muted-foreground";
const defaultQuery = (): GalleryQuery => ({
  ...galleryDefaults(),
  orden: "relevancia",
});
export function ProductOffersGallery({ embedded = false }: { embedded?: boolean } = {}) {
  const [query, setQuery] = useState<GalleryQuery>(defaultQuery);
  const [search, setSearch] = useState("");
  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState<GalleryResult | null>(null);
  const [failure, setFailure] = useState<GalleryFailure | null>(null);
  const [selected, setSelected] = useState<{
    offer: GalleryOffer;
    section: GallerySection;
  } | null>(null);
  const queryKey = JSON.stringify(query);
  const requestKey = JSON.stringify([query, refresh]);
  const { data, error, busy, pending, refreshing } = galleryLoadView(queryKey, requestKey, result, failure);
  const oldData = result?.data;
  const request = useRef({ pending: false, at: 0 });
  const facets = data?.facets || oldData?.facets;
  useEffect(() => {
    const controller = new AbortController();
    request.current = { pending: true, at: Date.now() };
    galleryApi
      .list(query, controller.signal)
      .then((value) => {
        if (!controller.signal.aborted)
          setResult({ key: requestKey, queryKey, data: value });
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setFailure({ key: requestKey, message: errorText(e) });
      })
      .finally(() => {
        if (!controller.signal.aborted) request.current.pending = false;
      });
    return () => { controller.abort(); request.current.pending = false; };
  }, [query, queryKey, requestKey]);
  useEffect(() => {
    const t = window.setTimeout(
      () =>
        setQuery((q) =>
          q.search === search.trim()
            ? q
            : { ...q, search: search.trim(), page: 1 },
        ),
      300,
    );
    return () => window.clearTimeout(t);
  }, [search]);
  useEffect(() => {
    const onFocus = () => {
      if (shouldRefreshGallery(document.visibilityState === "visible", request.current.pending, request.current.at, Date.now())) {
        request.current = { pending: true, at: Date.now() };
        setRefresh((v) => v + 1);
      }
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, []);
  const filter = (patch: Partial<GalleryQuery>) =>
    setQuery((q) => ({ ...q, ...patch, page: 1 }));
  const clear = () => {
    setSearch("");
    setQuery(defaultQuery());
  };
  const setPage = (page: number) => setQuery((q) => ({ ...q, page }));
  const originList = [
    ...new Set([
      ...(facets?.origins || []),
      ...(query.origen ? [query.origen] : []),
    ]),
  ];
  const Container = embedded ? "section" : "main";
  const inputClass = embedded ? fieldClass.replace("h-14", "h-10").replace("text-base", "text-sm").replace("rounded-[14px]", "rounded-lg") : fieldClass;
  const fieldLabelClass = embedded ? labelClass.replace("mb-2", "mb-1") : labelClass;
  return (
    <Container
      data-testid="product-offers-gallery"
      aria-busy={pending}
      aria-label={embedded ? "Tarifario PRODUCTO" : undefined}
      className={embedded ? "w-full min-w-0 text-[#19293b] dark:text-foreground" : "min-h-screen w-full min-w-0 bg-[#f4f5f7] dark:bg-background text-[#19293b] dark:text-foreground"}
    >
      <div className={embedded ? "space-y-3" : "mx-auto max-w-[1640px] space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"}>
        {!embedded && <header className="flex flex-wrap items-end justify-between gap-4 pb-2">
          <div>
            <h1 className="max-w-[800px] text-[clamp(2rem,3.5vw,3.5rem)] font-extrabold leading-[1.12] tracking-[-0.035em]">
              Encuentra la oferta ideal
              <br className="hidden md:block" /> para cada viajero.
            </h1>
            <p className="mt-3 max-w-[850px] text-base leading-relaxed text-[#77818b] dark:text-muted-foreground">
              Filtra por ciudad de salida o busca cualquier dato del plan:
              destino, hotel, mes, fechas, aerolínea, precio o qué incluye.
            </p>
          </div>
          <div className="rounded-2xl border border-[#e9ecef] dark:border-border bg-white dark:bg-card px-4 py-3 text-sm text-[#77818b] dark:text-muted-foreground">
            📋 Fuente: ofertas de Producto
          </div>
        </header>}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            filter({ search: search.trim() });
          }}
          className={embedded ? "grid gap-3 rounded-xl border border-[#eceef0] dark:border-border bg-white dark:bg-card p-3 md:grid-cols-[minmax(150px,1fr)_minmax(200px,3fr)_minmax(160px,1fr)]" : "grid gap-4 rounded-[24px] border border-[#eceef0] dark:border-border bg-white dark:bg-card p-5 shadow-[0_3px_12px_rgba(15,36,52,0.025)] md:grid-cols-[minmax(150px,1fr)_minmax(200px,3fr)_minmax(160px,1fr)]"}
        >
          <div>
            <label htmlFor="gallery-origin" className={fieldLabelClass}>
              Ciudad de salida
            </label>
            <select
              id="gallery-origin"
              className={inputClass}
              value={query.origen}
              onChange={(e) => filter({ origen: e.target.value })}
            >
              <option value="">Todas las salidas</option>
              {originList.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
          <div className="min-w-0">
            <label htmlFor="gallery-search" className={fieldLabelClass}>
              Destino, hotel o plan
            </label>
            <input
              id="gallery-search"
              className={inputClass}
              value={search}
              maxLength={240}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ej. Punta Cana, septiembre, Riu, equipaje..."
            />
          </div>
          <div>
            <label htmlFor="gallery-sort" className={fieldLabelClass}>
              Ordenar
            </label>
            <select
              id="gallery-sort"
              className={inputClass}
              value={query.orden}
              onChange={(e) =>
                filter({ orden: e.target.value as GalleryOrder })
              }
            >
              {orders.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
        </form>
        <p className="-mt-3 text-sm text-[#77818b] dark:text-muted-foreground">
          La búsqueda revisa el contenido comercial de cada plan, incluidas
          fechas, hoteles e inclusiones, y aerolíneas cuando están registradas.
        </p>
        <nav
          aria-label="Categorías de ofertas"
          className="flex flex-wrap gap-2.5"
        >
          {categories.map((c) => {
            const active = (query.categoria || "Todos") === c;
            return (
              <button
                key={c}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  filter({
                    categoria:
                      c === "Todos" ? undefined : (c as GalleryCategory),
                    grupo: undefined,
                  })
                }
                className={`rounded-full border px-5 py-3 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-[#0878bb] ${active ? "border-[#0878bb] bg-[#0878bb] text-white" : "border-[#eceef0] dark:border-border bg-white dark:bg-card text-[#52616e] dark:text-[#d1d5db] hover:border-[#0878bb]"}`}
              >
                {c}
              </button>
            );
          })}
        </nav>
        {query.categoria && (busy || data?.destinationSummaries) && <section
          aria-label="Destinos y tarifa más económica"
          data-testid="gallery-destination-summary"
          className="space-y-3"
        >
          <h2 className="text-xs font-extrabold uppercase tracking-wide text-[#7b8490] dark:text-muted-foreground">
            Destinos y tarifa más económica
          </h2>
          {busy ? <p role="status" className="text-sm text-muted-foreground">Calculando tarifas por destino…</p> : (
            <nav aria-label="Filtrar por destino o plan" className="flex flex-wrap gap-2">
              {data?.destinationSummaries?.map((destination) => {
                const active = query.grupo === destination.value;
                return <button
                  key={destination.value}
                  type="button"
                  aria-label={`Filtrar por ${destination.label}`}
                  aria-pressed={active}
                  onClick={() => filter({ grupo: active ? undefined : destination.value })}
                  title={`${destination.offerCount} ofertas · ${destination.prices.map((p) => `${galleryPrice(p)} ${galleryPriceBasis(p)}`).join(' / ')}`}
                  className={`flex max-w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border px-3 py-2.5 text-left text-sm transition focus-visible:outline-2 focus-visible:outline-[#0878bb] ${active ? "border-[#0878bb] bg-[#0878bb]/10 text-[#0878bb] dark:text-[#72c6ff]" : "border-[#e2e5e8] bg-white text-[#52616e] hover:border-[#0878bb] dark:border-border dark:bg-card dark:text-[#d1d5db]"}`}
                >
                  <span className="break-words">{destination.label}</span>
                  {destination.prices.map((price) => <span
                    key={[price.moneda, price.unidad, price.ocupacion_base].join('|')}
                    className="font-bold text-[#0878bb] dark:text-[#72c6ff]"
                  >
                    {price.moneda === 'COP' ? '$' + new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 }).format(price.valor) : galleryPrice(price)}
                    {(destination.prices.length > 1 || price.unidad !== 'por_persona') && <span className="ml-1 text-xs font-normal">{galleryPriceBasis(price)}</span>}
                  </span>)}
                </button>;
              })}
              {!data?.destinationSummaries?.length && <p className="text-sm text-muted-foreground">No hay destinos disponibles con estos filtros.</p>}
            </nav>
          )}
        </section>}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p
            role="status"
            className="text-sm text-[#77818b] dark:text-muted-foreground"
          >
            {refreshing ? (
              "Actualizando ofertas…"
            ) : busy ? (
              "Consultando ofertas…"
            ) : data ? (
              <>
                <strong className="text-[#19293b] dark:text-foreground">
                  {data.total}
                </strong>{" "}
                disponibles
              </>
            ) : (
              "No se pudo consultar"
            )}
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            {(query.categoria || query.grupo) && <p className="text-xs text-muted-foreground">
              {query.categoria && <span>Categoría: {query.categoria}</span>}
              {query.grupo && <span>{query.categoria ? ' · ' : ''}{query.grupo}</span>}
            </p>}
            {query.grupo && <button
              type="button"
              onClick={() => filter({ grupo: undefined })}
              className="text-xs font-semibold text-[#0878bb] dark:text-[#72c6ff]"
            >Todos los destinos</button>}
            <button
              type="button"
              onClick={clear}
              className="text-xs font-semibold text-[#0878bb] dark:text-[#72c6ff]"
            >
              Limpiar filtros
            </button>
            <button
              type="button"
              onClick={() => setRefresh((v) => v + 1)}
              disabled={pending}
              className="flex items-center gap-1.5 text-xs font-semibold text-[#0878bb] dark:text-[#72c6ff] disabled:opacity-50"
            >
              <RefreshCw className={`size-3.5 ${pending ? "animate-spin" : ""}`} />
              Actualizar
            </button>
          </div>
        </div>
        {error && (
          <div
            role="alert"
            className="rounded-2xl border bg-white dark:bg-card p-5"
          >
            <p>{data ? "No se pudo actualizar. Se conservan los últimos resultados de estos filtros. " : ""}{error}</p>
            <button
              type="button"
              className="mt-2 font-semibold text-[#0878bb] dark:text-[#72c6ff]"
              onClick={() => setRefresh((v) => v + 1)}
            >
              Reintentar
            </button>
          </div>
        )}
        {busy && (
          <div
            aria-hidden="true"
            className="grid gap-5 md:grid-cols-2 xl:grid-cols-3"
          >
            {Array.from({ length: 6 }, (_, i) => (
              <div
                key={i}
                className="h-[460px] animate-pulse rounded-[22px] border border-[#e9ecef] dark:border-border bg-white/60 dark:bg-card/60"
              />
            ))}
          </div>
        )}
        {data && !data.items.length && (
          <div className="rounded-2xl border border-[#e9ecef] dark:border-border bg-white dark:bg-card p-8 text-center">
            <h2 className="font-bold">No hay ofertas para estos filtros</h2>
            <p className="mt-2 text-sm text-[#77818b] dark:text-muted-foreground">
              Consulta las ofertas disponibles de Producto.
            </p>
            <button
              type="button"
              className="mt-4 text-sm font-semibold text-[#0878bb] dark:text-[#72c6ff]"
              onClick={clear}
            >
              Limpiar filtros
            </button>
          </div>
        )}
        {!!data?.items.length && (
          <>
            <div className="grid min-w-0 items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
              {data.items.map((offer) => (
                <ProductOfferCard
                  key={offer.id}
                  offer={offer}
                  revision={data.revision}
                  onOpen={(section) => setSelected({ offer, section })}
                />
              ))}
            </div>
            <nav
              aria-label="Paginación de ofertas"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e9ecef] dark:border-border bg-white dark:bg-card p-4 text-sm"
            >
              <span className="text-[#77818b] dark:text-muted-foreground">
                Mostrando {(data.page - 1) * data.limit + 1}–
                {Math.min(data.page * data.limit, data.total)} de {data.total}
              </span>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  aria-label="Página anterior"
                  disabled={data.page <= 1}
                  onClick={() => setPage(data.page - 1)}
                  className="rounded-lg border p-2 disabled:opacity-40"
                >
                  <ChevronLeft className="size-4" />
                </button>
                {galleryPageNumbers(data.page, data.pageCount).map((n, i) =>
                  n === "gap" ? (
                    <span key={`gap-${i}`} className="px-1">
                      …
                    </span>
                  ) : (
                    <button
                      type="button"
                      key={n}
                      aria-label={`Página ${n}`}
                      aria-current={n === data.page ? "page" : undefined}
                      onClick={() => setPage(n)}
                      className={`min-w-9 rounded-lg border px-2 py-2 ${n === data.page ? "border-[#0878bb] bg-[#0878bb] text-white" : "border-[#e2e5e8] dark:border-border"}`}
                    >
                      {n}
                    </button>
                  ),
                )}
                <button
                  aria-label="Página siguiente"
                  disabled={data.page >= data.pageCount}
                  onClick={() => setPage(data.page + 1)}
                  className="rounded-lg border p-2 disabled:opacity-40"
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#65737e] dark:text-muted-foreground">
                Por página
                <select
                  className="rounded-lg border border-[#dfe3e7] dark:border-border bg-white dark:bg-card p-2"
                  value={query.limit}
                  onChange={(e) =>
                    filter({
                      limit: Number(e.target.value) as GalleryQuery["limit"],
                    })
                  }
                >
                  {[12, 24, 48].map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </label>
            </nav>
          </>
        )}
        {selected && (
          <ProductOfferDetail
            key={selected.offer.id}
            id={selected.offer.id}
            title={selected.offer.title}
            offer={selected.offer}
            initialSection={selected.section}
            revision={oldData?.revision ?? null}
            onClose={() => setSelected(null)}
          />
        )}
      </div>
    </Container>
  );
}
