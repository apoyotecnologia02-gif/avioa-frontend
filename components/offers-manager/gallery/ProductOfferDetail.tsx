"use client";
import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AssemblyText } from '../shared/AssemblyText';
import { galleryApi } from '@/lib/offers-manager/gallery-api';
import { galleryPrice, galleryPriceBasis, optionLabel } from '@/lib/offers-manager/gallery-view';
import { errorText } from '@/lib/offers-manager/workspace-store';
import type { GalleryDetail, GalleryOffer, GallerySection } from '@/lib/offers-manager/gallery-types';
import { DatesTable, ModalSection, PlainText, datesText, formatUpdated, monthsText } from './GallerySections';

type Props={id:string;title:string;initialSection:GallerySection;revision:number|null;offer:GalleryOffer;onClose:()=>void};
export function ProductOfferDetail({id,title,revision,offer,onClose}:Props) {
 const [option,setOption]=useState(''); const [page,setPage]=useState(1); const [refresh,setRefresh]=useState(0);
 const [loaded,setLoaded]=useState<{key:string;value:GalleryDetail}|null>(null);const [error,setError]=useState<{key:string;message:string}|null>(null);
 const key=JSON.stringify([id,option,page,revision,refresh]);const data=loaded?.key===key?loaded.value:null;const failure=error?.key===key?error.message:'';
 useEffect(()=>{const controller=new AbortController();galleryApi.detail(id,option,page,controller.signal).then(value=>{if(!controller.signal.aborted)setLoaded({key,value});}).catch(e=>{if(!controller.signal.aborted)setError({key,message:errorText(e)});});return()=>controller.abort();},[id,option,page,key]);
 const bulletin=offer.format==='boletin';
 const origin=offer.origin.nombre||offer.origin.codigo||'Por confirmar';
 const options=data?.selectedOption&&!data.options.some(o=>o.id===data.selectedOption?.id)?[data.selectedOption,...data.options]:data?.options||[];
 return <Dialog open onOpenChange={open=>{if(!open)onClose();}}><DialogContent showCloseButton={false} className="!block !max-h-[92dvh] !w-[calc(100%-1rem)] !max-w-[960px] !gap-0 !overflow-y-auto !rounded-[24px] !border-0 !bg-white dark:!bg-card !p-0 !text-[#19293b] dark:!text-foreground">
 <DialogHeader className="sticky top-0 z-10 !space-y-1 bg-[#0878bb] px-6 py-7 pr-20 text-left sm:pl-8 sm:pr-20"><p className="text-sm font-extrabold uppercase tracking-[0.13em] text-[#f4d45c]">Salida desde {origin}</p><DialogTitle className="break-words text-2xl font-extrabold uppercase text-white sm:text-3xl">{data?.title||title}</DialogTitle><DialogDescription className="sr-only">Detalles comerciales y operativos de la oferta de Producto.</DialogDescription><DialogClose aria-label="Cerrar plan" className="absolute right-5 top-5 flex size-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 focus-visible:outline-2 focus-visible:outline-white"><X className="size-5" aria-hidden="true"/></DialogClose></DialogHeader>
 <div className="space-y-4 p-5 sm:p-8"><div className="grid gap-3 sm:grid-cols-2">{[{label:bulletin?'Formato':'Precio de referencia',value:bulletin?'Boletín de varios destinos':offer.prices.map(p=>`${galleryPrice(p)} · ${galleryPriceBasis(p)}`).join('\n')},{label:'Actualizado',value:formatUpdated(offer.updatedAt)},{label:'Ciudad de salida',value:origin},{label:'Plan',value:title}].map(x=><div key={x.label} className="rounded-2xl bg-[#f3f5f8] dark:bg-muted p-4"><p className="text-xs font-extrabold uppercase tracking-wide text-[#7d8994] dark:text-muted-foreground">{x.label}</p><p className="mt-2 whitespace-pre-wrap break-words text-base font-bold">{x.value||'Por confirmar'}</p></div>)}</div>
 {!data&&!failure&&<p role="status" className="rounded-xl bg-[#f3f5f8] dark:bg-muted p-4 text-sm">Cargando información actualizada…</p>}
 {failure&&<div role="alert" className="space-y-3 rounded-xl border p-4"><p>{failure}</p><button type="button" className="font-semibold text-[#0878bb] dark:text-[#72c6ff]" onClick={()=>setRefresh(v=>v+1)}>Reintentar</button>{option&&<button type="button" className="ml-3 text-[#0878bb] dark:text-[#72c6ff]" onClick={()=>{setOption('');setPage(1);}}>Volver al mensaje completo</button>}</div>}
 {data&&<>
 <ModalSection title={bulletin?"Boletín completo para WhatsApp":"Oferta y lo que incluye"} copy={data.message} id="gallery-bot-message">{!bulletin&&<div className="space-y-2"><label htmlFor="gallery-option" className="text-xs font-bold text-[#65737e] dark:text-muted-foreground">Mensaje por fecha u opción</label><select id="gallery-option" value={option} onChange={e=>setOption(e.target.value)} className="w-full rounded-xl border border-[#dfe3e7] dark:border-border bg-white dark:bg-card p-3 text-sm"><option value="">Mensaje completo de la oferta</option>{options.map(o=><option key={o.id} value={o.id}>{optionLabel(o)}</option>)}</select>{data.optionsPageCount>1&&<div className="flex items-center justify-between gap-3 text-xs text-[#65737e] dark:text-muted-foreground"><span>Opciones · {data.optionsPage}/{data.optionsPageCount}</span><div className="flex gap-3"><button type="button" disabled={page<=1} className="text-[#0878bb] dark:text-[#72c6ff] disabled:opacity-40" onClick={()=>{setOption('');setPage(page-1);}}>Anterior</button><button type="button" disabled={page>=data.optionsPageCount} className="text-[#0878bb] dark:text-[#72c6ff] disabled:opacity-40" onClick={()=>{setOption('');setPage(page+1);}}>Siguiente</button></div></div>}</div>}{data.description&&<PlainText text={data.description}/>}<PlainText text={data.message}/></ModalSection>
 {!bulletin&&<><ModalSection title="Fechas disponibles" highlight copy={datesText(data)}><p className="text-sm text-[#455766] dark:text-[#d1d5db]">Te comparto las fechas disponibles de esta oferta.</p><DatesTable data={data}/></ModalSection>
 <ModalSection title="Meses disponibles" copy={monthsText(data)}><PlainText text={monthsText(data)} empty="Consultar meses disponibles con Producto."/></ModalSection></>}
 <ModalSection title="Cómo se arma el plan" id="gallery-assembly"><AssemblyText text={data.assembly}/><p className="text-xs text-[#77818b] dark:text-muted-foreground">Información interna · solo consulta</p></ModalSection>
 <ModalSection title="Plan separe" copy={data.paymentPlan} id="gallery-payment-plan"><PlainText text={data.paymentPlan}/></ModalSection>
 </>}
 <div className="flex justify-end border-t border-[#e8eaed] dark:border-border pt-4"><button type="button" className="rounded-xl bg-[#0878bb] px-4 py-3 text-sm font-bold text-white" onClick={onClose}>Cerrar</button></div></div>
 </DialogContent></Dialog>;
}
