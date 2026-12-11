"use client";
import { Button } from '@/components/ui/button';
import { Panel, Fields, Check } from '../../shared/OfferFields';
import { ConfirmButton } from '../../shared/ConfirmButton';
import { formFields } from '@/lib/offers-manager/form-fields';
import { newPromo } from '@/lib/offers-manager/offer-draft';
import { money } from '@/lib/offers-manager/format';
import { promotionUsesChildFields } from '@/lib/offers-manager/promotion-conditions';
import type { OfferDocument } from '@/lib/offers-manager/types';
export function PromotionsStep({offer, mutate, selected, select, disabled}: {offer: OfferDocument; mutate: (fn: (o: OfferDocument) => void) => void; selected: string; select: (id: string) => void; disabled: boolean}) {
  const promo = offer.promos.find(p => p.id === selected) || offer.promos[0];
  const definitions = formFields.promo.filter(f =>
    !['maxChildren', 'maxAge', 'childFlightFrom'].includes(f.key)
    || (promo && promotionUsesChildFields({ kind: promo.kind, title: promo.title })));
  return <div className="grid gap-5 lg:grid-cols-2"><Panel title="Promociones comerciales"><Button disabled={disabled} onClick={() => {const p = newPromo();mutate(o => o.promos.push(p));select(p.id);}}>＋ Promoción</Button>{offer.promos.map(p => <Button className="h-auto w-full justify-start whitespace-normal" variant={p.id===promo?.id?'secondary':'outline'} key={p.id} onClick={() => select(p.id)}>{p.title} · {p.variantIds.length} opciones vinculadas</Button>)}{!promo && <p>Esta oferta no tiene promociones especiales.</p>}<p className="text-sm text-muted-foreground">La composición del grupo se resuelve en el flujo de cotización, no mediante filtros de ofertas.</p></Panel>
    <Panel title="Configurar promoción">{promo ? <><ConfirmButton label="Eliminar promoción" question="¿Eliminar esta promoción?" disabled={disabled} onConfirm={() => mutate(o => {o.promos=o.promos.filter(p=>p.id!==promo.id);})} /><Fields definitions={definitions} value={promo} disabled={disabled} update={(k,v) => mutate(o => {o.promos.find(p=>p.id===promo.id)![k]=v;})} /><h3 className="font-medium">Aplica a estas variantes</h3>{offer.variants.map(v => <Check key={v.id} label={v.name+' · '+money(v.price,v.currency)} checked={promo.variantIds.includes(v.id)} disabled={disabled} onChange={checked => mutate(o => {const p=o.promos.find(p=>p.id===promo.id)!;if(checked&&!p.variantIds.includes(v.id))p.variantIds.push(v.id);if(!checked)p.variantIds=p.variantIds.filter((id:string)=>id!==v.id);})} />)}</> : <p>Crea una promoción para vincularla a las variantes que correspondan.</p>}</Panel></div>;
}
