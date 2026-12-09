"use client";
import { Button } from '@/components/ui/button';
import { CatalogPhoto } from './CatalogPhoto';
import { money } from '@/lib/offers-manager/format';
import { catalogPreviewDates, catalogPreviewRate } from '@/lib/offers-manager/catalog-preview';
import type { CatalogHotel, CatalogFilters } from '@/lib/offers-manager/catalog-types';

export function CatalogHotelCard({ hotel: h, filters, now, onOpen }: {
  hotel: CatalogHotel; filters: CatalogFilters; now: number; onOpen: () => void;
}) {
  const cheapest = catalogPreviewRate(h, filters, now);
  const dates = cheapest ? catalogPreviewDates(cheapest) : null;
  return <article className="flex h-full flex-col overflow-hidden rounded-xl border" data-testid={'catalog-hotel-' + h.hotel_id}>
    <CatalogPhoto src={h.fotos?.[0]} alt={h.nombre} compact />
    <div className="flex flex-1 flex-col gap-2 p-3">
      <p className="text-xs text-muted-foreground">{h.destino}</p>
      <h3 className="line-clamp-2 text-base font-semibold leading-snug" title={h.nombre}>{h.nombre}</h3>
      <div className="mt-auto flex flex-wrap items-end justify-between gap-2 pt-1">
        <div>
          <p className="font-semibold">{cheapest ? money(cheapest.precio_paquete_persona, cheapest.moneda) : 'Sin precio'}</p>
          {cheapest?.serviceBreakdown?.transferStatus === 'PENDIENTE' && <p className="text-xs">Parcial · traslado pendiente</p>}
          <p className="text-xs text-muted-foreground">Desde · por persona · recotizar</p>
          {dates && <div className="mt-2 space-y-1 text-xs leading-relaxed text-muted-foreground">
            <p data-testid="catalog-card-travel"><span className="font-medium text-foreground">Viaje:</span> {dates.travel}</p>
            <p data-testid="catalog-card-capture"><span className="font-medium text-foreground">Captura:</span> {dates.capture}</p>
          </div>}
        </div>
        <Button size="sm" onClick={onOpen}>Ver ficha →</Button>
      </div>
    </div>
  </article>;
}
