"use client";
import { Fields, Panel, Check } from '../../shared/OfferFields';
import { AssemblyLinks } from '../../shared/AssemblyText';
import { formFields } from '@/lib/offers-manager/form-fields';
import type { OfferDocument } from '@/lib/offers-manager/types';
export function GeneralStep({offer, mutate, disabled}: {offer: OfferDocument; mutate: (fn: (o: OfferDocument) => void) => void; disabled: boolean}) {
  const update = (key: string, value: any) => mutate(o => {o[key] = value;});
  return <div className="space-y-5"><Panel title="Información principal de la oferta"><p className="text-sm text-muted-foreground">Estos datos se usan para buscar la oferta por origen, destino y tipo de producto.</p>
    <Fields definitions={formFields.general} value={offer} update={update} disabled={disabled} />
    <p className="text-sm text-muted-foreground">El título interno identifica la oferta en Producto y aparece en el tarifario PRODUCTO. El título comercial se usa en los mensajes de WhatsApp y las respuestas del bot para clientes. Al abrir una oferta anterior, ambos empiezan con el nombre actual y se editan por separado.</p>
    <Check label="⭐ Respuesta principal para este destino" checked={offer.defaultForDestination} onChange={v => update('defaultForDestination', v)} disabled={disabled} />
    <p className="text-sm text-muted-foreground">Al guardar se usará como respuesta principal para este destino y origen. No envía mensajes a Quantum.</p>
    {!!offer.itinerary?.length && <div><h3 className="font-medium">Destinos del circuito</h3><p>{offer.itinerary.join(' · ')}</p></div>}
    <p className="rounded-md bg-muted p-3 text-sm">Esta sección no publica nada. Guardar registra los cambios compartidos y su historial.</p>
  </Panel><Panel title="Información interna del plan"><p className="text-sm text-muted-foreground">Solo para Producto. Se guarda con la oferta y el historial; no se muestra en WhatsApp.</p><Fields definitions={formFields.internal} value={offer} update={update} disabled={disabled} /><AssemblyLinks text={String(offer.internalAssembly||'')} /></Panel></div>;
}
