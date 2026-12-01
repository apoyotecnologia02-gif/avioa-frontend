"use client";
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, LayoutGrid, RefreshCw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { galleryApi } from '@/lib/offers-manager/gallery-api';
import { galleryDefaults, galleryPageNumbers, kindLabel, regimeLabel } from '@/lib/offers-manager/gallery-view';
import { errorText } from '@/lib/offers-manager/workspace-store';
import type { GalleryKind, GalleryOffer, GalleryOrder, GalleryPage, GalleryQuery, GallerySection } from '@/lib/offers-manager/gallery-types';
import { ProductOfferCard } from './ProductOfferCard';
import { ProductOfferDetail } from './ProductOfferDetail';

const orders:{value:GalleryOrder;label:string}[]=[{value:'actualizacion',label:'Actualización más reciente'},{value:'nombre',label:'Nombre A–Z'},{value:'precio',label:'Precio ascendente (misma base)'},{value:'precio_desc',label:'Precio descendente (misma base)'},{value:'salida',label:'Próxima fecha de viaje'}];
function SelectFilter({id,label,value,choices,onChange}:{id:string;label:string;value:string;choices:{value:string;label:string}[];onChange:(v:string)=>void}) {
  const available=value&&!choices.some(c=>c.value===value)?[...choices,{value,label:value}]:choices;
  return <div className="min-w-0 space-y-1"><label className="text-sm font-medium" htmlFor={id}>{label}</label><select id={id} value={value} className="h-10 w-full min-w-0 rounded-md border bg-background px-2 text-sm" onChange={e=>onChange(e.target.value)}>{available.map(x=><option key={x.value} value={x.value}>{x.label}</option>)}</select></div>;
}
const all=(values:string[],format:(value:string)=>string=(v=>v))=>[{value:'',label:'Todos'},...values.map(v=>({value:v,label:format(v)}))];
export function ProductOffersGallery() {
  const [query,setQuery]=useState<GalleryQuery>(galleryDefaults);
  const [search,setSearch]=useState('');
  const [refresh,setRefresh]=useState(0);
  const [result,setResult]=useState<{key:string;data:GalleryPage}|null>(null);
  const [failure,setFailure]=useState<{key:string;message:string}|null>(null);
  const [selected,setSelected]=useState<{offer:GalleryOffer;section:GallerySection}|null>(null);
  const key=JSON.stringify(query), requestKey=JSON.stringify([key,refresh]);
  const data=result?.key===requestKey?result.data:null;
  const oldData=result?result.data:null;
  const error=failure?.key===requestKey?failure.message:'';
  const busy=!data&&!error;
  const facets=data?.facets||oldData?.facets;
  useEffect(()=>{
    const controller=new AbortController();
    galleryApi.list(query,controller.signal).then(value=>{if(!controller.signal.aborted)setResult({key:requestKey,data:value});}).catch(e=>{if(!controller.signal.aborted)setFailure({key:requestKey,message:errorText(e)});});
    return()=>controller.abort();
  },[query,requestKey]);
  // Always reload when returning to the page or when asked explicitly. No Hunter polling.
  useEffect(()=>{const onFocus=()=>setRefresh(v=>v+1);window.addEventListener('focus',onFocus);return()=>window.removeEventListener('focus',onFocus);},[]);
  const filter=(patch:Partial<GalleryQuery>)=>setQuery(q=>({...q,...patch,page:1}));
  const clear=()=>{setSearch('');setQuery(galleryDefaults());};
  const setPage=(page:number)=>setQuery(q=>({...q,page}));
  return <main data-testid="product-offers-gallery" className="mx-auto w-full min-w-0 max-w-[1600px] space-y-6 p-4 md:p-6 lg:p-8">
    <header className="relative overflow-hidden rounded-2xl border bg-gradient-to-br from-primary/10 via-background to-background p-5 md:p-7">
      <div className="flex flex-wrap items-center justify-between gap-5"><div className="min-w-0 space-y-2"><p className="flex items-center gap-2 text-sm font-medium text-primary"><LayoutGrid className="size-4"/>Producto · Consulta comercial</p><h1 className="text-2xl font-bold tracking-tight md:text-3xl">Vitrina de ofertas</h1><p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">Consulta las ofertas de Producto, copia el mensaje comercial del bot y el Plan Separa, y revisa cómo se arma cada plan.</p></div><Button type="button" variant="outline" onClick={()=>setRefresh(v=>v+1)} disabled={busy}><RefreshCw className={`size-4 ${busy?'animate-spin':''}`}/>Actualizar</Button></div>
    </header>
    <form className="space-y-4 rounded-xl border bg-card p-4" onSubmit={e=>{e.preventDefault();filter({search:search.trim()});}}>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        <div className="min-w-0 space-y-1 sm:col-span-2"><label htmlFor="gallery-search" className="text-sm font-medium">Buscar oferta, hotel, destino o código</label><div className="relative"><Search className="absolute left-3 top-3 size-4 text-muted-foreground" aria-hidden="true"/><Input id="gallery-search" maxLength={240} className="pl-9" placeholder="Ej. Aruba, Grand Sirenis, Medellín…" value={search} onChange={e=>setSearch(e.target.value)}/></div></div>
        <SelectFilter id="gallery-destination" label="Destino" value={query.destino} choices={all(facets?.destinations||[])} onChange={v=>filter({destino:v})}/>
        <SelectFilter id="gallery-origin" label="Origen" value={query.origen} choices={all(facets?.origins||[])} onChange={v=>filter({origen:v})}/>
        <SelectFilter id="gallery-regime" label="Régimen" value={query.regimen} choices={all(facets?.regimes||[],regimeLabel)} onChange={v=>filter({regimen:v})}/>
        <SelectFilter id="gallery-kind" label="Tipo de plan" value={query.tipo} choices={all(facets?.types||[],v=>kindLabel(v as GalleryKind))} onChange={v=>filter({tipo:v as GalleryQuery['tipo']})}/>
        <SelectFilter id="gallery-sort" label="Ordenar por" value={query.orden} choices={orders} onChange={v=>filter({orden:v as GalleryOrder})}/>
        <SelectFilter id="gallery-limit" label="Ofertas por página" value={String(query.limit)} choices={[12,24,48].map(v=>({value:String(v),label:String(v)}))} onChange={v=>filter({limit:Number(v) as GalleryQuery['limit']})}/>
      </div>
      <div className="flex flex-wrap gap-2"><Button type="submit">Buscar</Button><Button type="button" variant="outline" onClick={clear}>Limpiar filtros</Button></div>
    </form>
    <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Ofertas disponibles</h2><p role="status" aria-live="polite" className="text-sm text-muted-foreground">{busy?'Consultando ofertas…':data?`${data.total} ${data.total===1?'oferta encontrada':'ofertas encontradas'}`:'No se pudo consultar'}</p></div>
    {error&&<div role="alert" className="space-y-3 rounded-xl border p-5"><p>{error}</p><Button variant="outline" onClick={()=>setRefresh(v=>v+1)}>Reintentar</Button></div>}
    {busy&&<div aria-hidden="true" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({length:6},(_,i)=><div key={i} className="h-72 animate-pulse rounded-xl border bg-muted/40"/>)}</div>}
    {data&&!data.items.length&&<div className="space-y-3 rounded-xl border p-8 text-center"><Search className="mx-auto size-8 text-muted-foreground"/><h3 className="font-semibold">No hay ofertas para estos filtros</h3><p className="text-sm text-muted-foreground">Solo se muestran ofertas disponibles del Gestor de Producto. Los borradores, pilotos y tarifas automáticas del Cazador no aparecen aquí.</p><Button variant="outline" onClick={clear}>Limpiar filtros</Button></div>}
    {!!data?.items.length&&<>
      <div className="grid min-w-0 items-stretch gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">{data.items.map(offer=><ProductOfferCard key={offer.id} offer={offer} onOpen={section=>setSelected({offer,section})}/>)}</div>
      <nav aria-label="Paginación de ofertas" className="flex flex-wrap items-center justify-center gap-2 rounded-xl border p-3 sm:justify-between"><p className="text-sm text-muted-foreground">Mostrando {(data.page-1)*data.limit+1}–{Math.min(data.page*data.limit,data.total)} de {data.total}</p><div className="flex flex-wrap items-center justify-center gap-1"><Button variant="outline" size="sm" disabled={data.page<=1} onClick={()=>setPage(data.page-1)} aria-label="Página anterior"><ChevronLeft className="size-4"/><span className="hidden sm:inline">Anterior</span></Button>{galleryPageNumbers(data.page,data.pageCount).map((n,i)=>n==='gap'?<span key={`gap-${i}`} className="px-1 text-muted-foreground">…</span>:<Button size="sm" variant={n===data.page?'default':'outline'} aria-label={`Página ${n}`} aria-current={n===data.page?'page':undefined} key={n} onClick={()=>setPage(n)} className="min-w-8 px-2">{n}</Button>)}<Button variant="outline" size="sm" disabled={data.page>=data.pageCount} onClick={()=>setPage(data.page+1)} aria-label="Página siguiente"><span className="hidden sm:inline">Siguiente</span><ChevronRight className="size-4"/></Button></div></nav>
    </>}
    {selected&&<ProductOfferDetail key={selected.offer.id} id={selected.offer.id} title={selected.offer.title} initialSection={selected.section} revision={oldData?.revision??null} onClose={()=>setSelected(null)}/>}
  </main>;
}
