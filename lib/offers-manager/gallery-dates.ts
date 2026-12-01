import type { GalleryDate, GalleryDetail } from './gallery-types';
export const capitalize=(s:string)=>s.charAt(0).toUpperCase()+s.slice(1);
export function groupDates(dates:GalleryDate[]) {
  const groups=new Map<string,Set<string>>();
  const month=(date:string)=>new Intl.DateTimeFormat('es-CO',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));
  const valid=(s:string|null):s is string=>!!s && /^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s));
  for(const d of dates) {
    const key=valid(d.departure)?capitalize(month(d.departure)):'Fecha por confirmar';
    const range=valid(d.departure)&&valid(d.returnDate)? `${Number(d.departure.slice(8))}-${Number(d.returnDate.slice(8))}${d.departure.slice(0,7)!==d.returnDate.slice(0,7)?' '+month(d.returnDate):''}`:d.text||'Consultar disponibilidad';
    if(!groups.has(key))groups.set(key,new Set());
    groups.get(key)!.add(range);
  }
  return [...groups].map(([month,ranges])=>({month,ranges:[...ranges]}));
}
export function detailDates(data:GalleryDetail) {
  // All distinct eligible dates are provided by the backend, independently of option pagination.
  return groupDates(data.dates || data.options.map(o=>({departure:o.departure,returnDate:o.returnDate,text:o.dateText})));
}
export function datesText(data:GalleryDetail) { return detailDates(data).map(g=>`${g.month}: ${g.ranges.join(' • ')}`).join('\n'); }
export function monthsText(data:GalleryDetail) { return detailDates(data).filter(g=>g.month!=='Fecha por confirmar').map(g=>g.month).join(', '); }
