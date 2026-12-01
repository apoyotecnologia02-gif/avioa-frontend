"use client";
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Panel } from '../../shared/OfferFields';
import { offersManagerActions } from '@/lib/offers-manager-native';
import { offerFromLabel } from '@/lib/offers-manager/format';
import { errorText } from '@/lib/offers-manager/workspace-store';
import type { Diagnostics, OfferDocument } from '@/lib/offers-manager/types';
export function ReviewStep({offer, save, duplicate, canSave, canCreate, pending}: {offer: OfferDocument; save:()=>void; duplicate:()=>void; canSave:boolean; canCreate:boolean; pending:boolean}) {
  const [data,setData]=useState<Diagnostics|null>(null),[error,setError]=useState('');const body=JSON.stringify({...offer,priceConfirmed:true,availabilityConfirmed:true});
  useEffect(()=>{let active=true;setData(null);setError('');offersManagerActions.diagnostics(JSON.parse(body)).then(d=>{if(active)setData(d);}).catch(e=>{if(active)setError(errorText(e));});return()=>{active=false;};},[body]);
  return <div className="grid gap-5 lg:grid-cols-2"><Panel title="Revisar información del plan"><p className="text-sm">Puedes guardar una oferta comercialmente incompleta. Los diagnósticos no crean un flujo de aprobación.</p>{error&&<p role="alert">{error}</p>}{!data&&!error&&<p role="status">Revisando datos…</p>}{data&&[...data.blockers,...data.warnings].map((s,i)=><p className="rounded-md border p-3 text-sm" key={i}>{s}</p>)}{data&&!data.blockers.length&&!data.warnings.length&&<p>La estructura del plan está completa.</p>}<Button disabled={!canSave||pending} onClick={save}>Guardar cambios</Button></Panel><Panel title="Resumen de la oferta"><h3>{String(offer.title)}</h3><p>{offer.periods.length} planes · {offer.variants.length} tarifas</p><p className="text-xl font-semibold">{offerFromLabel(offer)}</p><p>{String(offer.sourceFile||'')}</p><Button variant="outline" disabled={!canCreate||pending} onClick={duplicate}>Duplicar oferta</Button></Panel></div>;
}
