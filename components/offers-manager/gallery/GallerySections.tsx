"use client";
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Copy } from 'lucide-react';
import { copyText } from '@/lib/offers-manager/clipboard';
import type { GalleryDetail } from '@/lib/offers-manager/gallery-types';

export function formatUpdated(value:string|null) {
  return value && Number.isFinite(Date.parse(value)) ? new Intl.DateTimeFormat('es-CO',{dateStyle:'long',timeZone:'America/Bogota'}).format(new Date(value)) : 'No registrada';
}
export { datesText, monthsText } from '@/lib/offers-manager/gallery-dates';
import { detailDates } from '@/lib/offers-manager/gallery-dates';
export function DatesTable({data}:{data:GalleryDetail}) {
  const groups=detailDates(data);
  return groups.length?<div className="overflow-hidden rounded-xl border border-[#e1e5e8] dark:border-border bg-white dark:bg-card"><table className="w-full text-left text-sm"><tbody>{groups.map(g=><tr key={g.month} className="border-b border-[#e1e5e8] dark:border-border last:border-b-0"><th scope="row" className="w-[33%] bg-[#f0f7fa] dark:bg-[#1c303b] px-3 py-3 align-top font-semibold text-[#153c50] dark:text-[#c7e5f7]">{g.month}</th><td className="px-3 py-3 text-[#455766] dark:text-[#d1d5db]">{g.ranges.join(' • ')}</td></tr>)}</tbody></table></div>:<p className="text-sm text-[#65737e] dark:text-muted-foreground">Consultar fechas con Producto.</p>;
}
export function PlainText({text,empty='Información no registrada.'}:{text:string;empty?:string}) {return <div className="whitespace-pre-wrap break-words text-sm leading-[1.8] text-[#455766] dark:text-[#d1d5db] [overflow-wrap:anywhere]">{text.trim()||empty}</div>}
export function CopyButton({text,label='Copiar'}:{text:string;label?:string}) {
  const [status,setStatus]=useState(''); const [busy,setBusy]=useState(false);
  if(!text.trim())return null;
  return <div className="flex flex-wrap items-center justify-end gap-2"><button type="button" className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-[#dfe3e7] dark:border-border bg-white dark:bg-card px-3 py-2 text-xs text-[#536472] dark:text-muted-foreground hover:border-[#0878bb] focus-visible:outline-2 focus-visible:outline-[#0878bb] disabled:opacity-50" disabled={busy} onClick={async()=>{setBusy(true);setStatus('');try{setStatus(await copyText(text)?'Copiado':'No se pudo copiar');}catch{setStatus('No se pudo copiar');}finally{setBusy(false);}}}><Copy className="size-3.5" aria-hidden="true"/>{label}</button><span role="status" className="text-xs text-[#0878bb] dark:text-[#72c6ff]">{status}</span></div>;
}
export function ModalSection({title,children,copy,highlight=false,id}:{title:string;children:ReactNode;copy?:string;highlight?:boolean;id?:string}) {
 return <section id={id} className={highlight?'space-y-4 rounded-2xl border border-[#c6aa44] dark:border-[#a98a3b] bg-[#fffdf3] dark:bg-[#302819] p-4 sm:p-5':'space-y-4 border-t border-[#e7e9eb] dark:border-border py-5'}><div className="flex flex-wrap items-center justify-between gap-2"><h3 className={`text-base font-bold ${highlight?'text-[#846b12] dark:text-[#f0d47c]':'text-[#19293b] dark:text-foreground'}`}>{title}</h3>{copy&&<CopyButton text={copy}/>}</div>{children}</section>;
}
