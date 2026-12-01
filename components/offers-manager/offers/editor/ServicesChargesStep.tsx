"use client";
import { useId } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Panel, Fields, Check } from '../../shared/OfferFields';
import { ConfirmButton } from '../../shared/ConfirmButton';
import { formFields } from '@/lib/offers-manager/form-fields';
import { newCharge, updateList } from '@/lib/offers-manager/offer-draft';
import { money } from '@/lib/offers-manager/format';
import type { OfferDocument } from '@/lib/offers-manager/types';
export function ServicesChargesStep({offer, mutate, selected, select, disabled}: {offer: OfferDocument; mutate: (fn: (o: OfferDocument) => void) => void; selected: string; select: (id: string) => void; disabled: boolean}) {
  const prefix = useId();
  const charge = offer.charges.find(c => c.id === selected) || offer.charges[0];
  return <div className="grid gap-5 lg:grid-cols-2"><Panel title="Servicios incluidos y no incluidos"><p className="text-sm">Un servicio por línea. Conserva vuelos y horarios, traslados, asistencia y condiciones tal como los entrega Producto.</p>
    {([['includes','Incluye · una línea por servicio'],['excludes','No incluye · una línea por servicio'],['conditions','Condiciones y advertencias · una por línea (tipo | texto)']] as const).map(([key,label]) => <div key={key} className="block space-y-2"><label htmlFor={prefix+key} className="text-sm font-medium">{label}</label><Textarea id={prefix+key} disabled={disabled} rows={7} defaultValue={key === 'conditions' ? offer.conditions.map(c => c.type+' | '+c.text).join('\n') : offer[key].join('\n')} onChange={e => mutate(o => updateList(o,key,e.target.value))} /></div>)}
    <p className="text-sm text-muted-foreground">Ejemplo: EQUIPAJE | Solo incluye bolso pequeño. Los otros tipos de equipaje tienen costo adicional.</p>
  </Panel><Panel title="Cargos adicionales"><Button disabled={disabled} onClick={() => {const c = newCharge();mutate(o => o.charges.push(c));select(c.id);}}>＋ Cargo</Button>
    {offer.charges.map(c => <Button key={c.id} className="h-auto w-full justify-start whitespace-normal text-left" variant={c.id === charge?.id ? 'secondary' : 'outline'} onClick={() => select(c.id)}>{c.name} · {c.amount === null ? 'Importe pendiente' : money(c.amount,c.currency)} · {c.included ? 'incluido' : 'no incluido'}</Button>)}
    {charge && <><ConfirmButton label="Eliminar cargo" question="¿Eliminar este cargo?" disabled={disabled} onConfirm={() => mutate(o => {o.charges=o.charges.filter(c => c.id!==charge.id);})} /><Fields definitions={formFields.charge} value={charge} disabled={disabled} update={(k,v) => mutate(o => {o.charges.find(c => c.id===charge.id)![k]=v;})} />{(['mandatory','included'] as const).map(k => <Check key={k} label={k==='mandatory'?'Cargo obligatorio':'Ya incluido en precio'} checked={charge[k]} disabled={disabled} onChange={v => mutate(o => {o.charges.find(c => c.id===charge.id)![k]=v;})} />)}</>}
    {!charge && <p>No hay cargos adicionales registrados.</p>}<p className="rounded-md bg-muted p-3 text-sm">Los cargos obligatorios conocidos deben aparecer en la respuesta al cliente. Si su monto se desconoce, el mensaje debe decirlo explícitamente.</p>
  </Panel></div>;
}
