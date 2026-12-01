"use client";
import { CalendarDays, ClipboardList, MapPin, MessageCircle, Plane, Ship, Utensils, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CatalogPhoto } from '../catalog/CatalogPhoto';
import { datePretty } from '@/lib/offers-manager/format';
import { galleryPrice, galleryPriceBasis, kindLabel, regimeLabel } from '@/lib/offers-manager/gallery-view';
import type { GalleryOffer, GallerySection } from '@/lib/offers-manager/gallery-types';

export function ProductOfferCard({offer,onOpen}:{offer:GalleryOffer;onOpen:(section:GallerySection)=>void}) {
  const destination=offer.destination.nombre || offer.destination.codigo || 'Destino por confirmar';
  const origin=offer.origin.nombre || offer.origin.codigo || 'Origen por confirmar';
  const Icon=offer.type==='crucero'?Ship:Plane;
  return <article data-testid={`gallery-offer-${offer.code}`} className="flex min-w-0 flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-sm transition-shadow hover:shadow-md">
    <div className="relative">
      {offer.photoUrl ? <CatalogPhoto src={offer.photoUrl} alt={offer.hotels[0] || destination}/> : <div className="relative flex aspect-[4/3] flex-col justify-end overflow-hidden bg-gradient-to-br from-primary/20 via-primary/5 to-muted p-5">
        <Icon aria-hidden="true" className="pointer-events-none absolute -right-2 -top-5 size-36 rotate-[-12deg] text-primary/10"/>
        <MapPin className="mb-2 size-5 text-primary" aria-hidden="true"/>
        <p className="break-words text-2xl font-semibold tracking-tight">{destination}</p>
        <p className="text-sm text-muted-foreground">Desde {origin}</p>
      </div>}
      <span className="absolute right-3 top-3 rounded-full border bg-background/95 px-2.5 py-1 text-xs font-medium shadow-sm">{kindLabel(offer.type)}</span>
    </div>
    <div className="flex flex-1 flex-col gap-3 p-4">
      <p className="break-words text-xs font-medium text-muted-foreground">{destination} · Desde {origin}</p>
      <h2 className="break-words text-lg font-semibold leading-tight">{offer.title}</h2>
      {offer.description ? <p className="line-clamp-3 break-words text-sm leading-relaxed text-muted-foreground">{offer.description}</p> : <p className="text-sm text-muted-foreground">Descripción no registrada.</p>}
      {!!offer.hotels.length && <p className="line-clamp-2 break-words text-sm">{offer.hotels.join(' · ')}{offer.hotelCount>offer.hotels.length?` · +${offer.hotelCount-offer.hotels.length} hoteles`:''}</p>}
      <div className="space-y-1.5 border-t pt-3 text-sm">
        {!!offer.durations.length && <div className="flex gap-2"><CalendarDays className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true"/><span>{offer.durations.join(' · ')}</span></div>}
        {!!offer.regimes.length && <div className="flex gap-2"><Utensils className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true"/><span>{offer.regimes.map(regimeLabel).join(' · ')}</span></div>}
        <p className="text-xs text-muted-foreground">{offer.nextDeparture?`Próxima salida: ${datePretty(offer.nextDeparture)}`:'Consultar fechas disponibles'} · {offer.optionCount} {offer.optionCount===1?'opción':'opciones'}{offer.optionCount!==offer.totalOptions?` de ${offer.totalOptions}`:''}</p>
      </div>
      <div className="mt-auto space-y-1 rounded-lg bg-muted/50 p-3">
        <p className="text-xs text-muted-foreground">Desde · sujeto a recotización</p>
        {offer.prices.slice(0,3).map((price,i)=><div key={`${price.moneda}|${price.unidad}|${price.ocupacion_base}`} className="break-words"><p className={i===0?'text-xl font-bold tracking-tight text-primary':'text-sm font-semibold'}>{galleryPrice(price)}</p><p className="text-xs text-muted-foreground">{galleryPriceBasis(price)}</p></div>)}
        {offer.prices.length>3&&<p className="text-xs text-muted-foreground">+{offer.prices.length-3} bases de precio en el detalle</p>}
      </div>
      <Button className="h-auto min-h-10 w-full whitespace-normal" onClick={()=>onOpen('message')}><MessageCircle className="size-4 shrink-0"/>Ver mensaje de oferta</Button>
      <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
        <Button type="button" variant="outline" className="h-auto min-h-10 whitespace-normal px-2 text-xs" onClick={()=>onOpen('payment')}><Wallet className="size-4 shrink-0"/>Plan Separa</Button>
        <Button type="button" variant="outline" className="h-auto min-h-10 whitespace-normal px-2 text-xs" onClick={()=>onOpen('assembly')}><ClipboardList className="size-4 shrink-0"/>Cómo se arma el plan</Button>
      </div>
      <p className="break-all text-xs text-muted-foreground">Código: {offer.code}{offer.updatedAt&&Number.isFinite(Date.parse(offer.updatedAt))?` · Actualizada ${new Intl.DateTimeFormat('es-CO',{timeZone:'America/Bogota',dateStyle:'short'}).format(new Date(offer.updatedAt))}`:''}</p>
    </div>
  </article>;
}
