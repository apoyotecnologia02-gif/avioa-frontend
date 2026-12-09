import type { CatalogFilters, CatalogHotel, CatalogRate } from './catalog-types';
import { scopedCatalog } from './catalog-view';

/** Price and dates must always come from this same eligible recommended row. */
export function catalogPreviewRate(hotel: CatalogHotel, filters: CatalogFilters, now: number) {
  return scopedCatalog(hotel, filters, now)
    .filter((rate) => rate._avioa_selection.recommended)
    .reduce<CatalogRate | null>((best, rate) =>
      !best || rate.precio_paquete_persona < best.precio_paquete_persona ? rate : best, null);
}

function validDay(value: unknown): boolean {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0, 10) === value;
}
const dateLabel = (value: string) => new Intl.DateTimeFormat('es-CO', {
  day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
}).format(new Date(value + 'T00:00:00Z'));

/** Naive capture timestamps retain their stated date; zoned timestamps use Bogotá. */
export function catalogCaptureDate(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const text = value.trim();
  if (validDay(text)) return dateLabel(text);
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(text) && validDay(text.slice(0, 10)))
    return dateLabel(text.slice(0, 10));
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*(?:Z|[+-]\d{2}:?\d{2})$/.test(text) && validDay(text.slice(0, 10)) && Number.isFinite(Date.parse(text)))
    return new Intl.DateTimeFormat('es-CO', {
      day: 'numeric', month: 'short', year: 'numeric', timeZone: 'America/Bogota',
    }).format(new Date(text));
  return null;
}

export function catalogPreviewDates(rate: CatalogRate) {
  const departure = validDay(rate.ida) ? dateLabel(rate.ida) : 'Salida por confirmar';
  const returnDate = validDay(rate.regreso) ? dateLabel(rate.regreso) : 'Regreso por confirmar';
  const capture = catalogCaptureDate(rate.fecha_consulta) || catalogCaptureDate(rate.fecha_captura) ||
    catalogCaptureDate(rate._avioa_selection.capture) || 'Fecha no informada';
  return { travel: `${departure} al ${returnDate}`, capture };
}
