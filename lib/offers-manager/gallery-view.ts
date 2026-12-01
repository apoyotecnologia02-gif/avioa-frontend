import type { GalleryQuery, GalleryKind, GalleryPrice, GalleryOption, GallerySection } from './gallery-types';
import { datePretty, mealName } from './format';
export const galleryDefaults = ():GalleryQuery => ({search:'',destino:'',origen:'',regimen:'',tipo:'',orden:'actualizacion',page:1,limit:12});
export const kindLabel = (kind:GalleryKind) => ({vuelo_hotel:'Vuelo + hotel',crucero:'Crucero',circuito:'Circuito',otro:'Otro plan'})[kind] || 'Plan de viaje';
export const regimeLabel = (regime:string) => mealName(regime) || regime;
export function galleryPrice(p:GalleryPrice) {
  return new Intl.NumberFormat('es-CO',{maximumFractionDigits:2}).format(p.valor) + ' ' + p.moneda;
}
export function galleryPriceBasis(p:GalleryPrice) {
  const units:Record<string,string>={por_persona:'por persona',por_pareja:'por pareja',por_paquete:'por paquete'};
  return (units[p.unidad] || p.unidad) + (p.ocupacion_base ? ` · ${p.ocupacion_base} ${p.ocupacion_base===1?'adulto':'adultos'}` : '');
}
export function optionLabel(o:GalleryOption) {
  const when=o.departure && o.returnDate ? `${datePretty(o.departure)} – ${datePretty(o.returnDate)}` : o.dateText || 'Fecha por confirmar';
  return [when,o.hotel,o.room,o.regime ? regimeLabel(o.regime) : null,`${galleryPrice(o.price)} ${galleryPriceBasis(o.price)}`].filter(Boolean).join(' · ');
}
/** Bounded page controls, with no duplicate page keys or links outside the result set. */
export function galleryPageNumbers(page:number,total:number):(number|'gap')[] {
  if (total<=0) return [];
  const current=Math.max(1,Math.min(page,total));
  const numbers=[...new Set([1,total,...Array.from({length:5},(_,i)=>current+i-2).filter(i=>i>1&&i<total)])].sort((a,b)=>a-b);
  return numbers.flatMap((n,i): (number|'gap')[]=>i>0&&n-numbers[i-1]>1?['gap',n]:[n]);
}
export function copyableSection(section:GallerySection) { return section==='message'||section==='payment'; }
