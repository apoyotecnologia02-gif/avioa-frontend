"use client";
import { useEffect, useState } from 'react';
import { Check, Copy, LockKeyhole, RefreshCw } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { galleryApi } from '@/lib/offers-manager/gallery-api';
import { optionLabel, copyableSection } from '@/lib/offers-manager/gallery-view';
import { copyText } from '@/lib/offers-manager/clipboard';
import { errorText } from '@/lib/offers-manager/workspace-store';
import type { GalleryDetail, GallerySection } from '@/lib/offers-manager/gallery-types';

type Props={id:string;title:string;initialSection:GallerySection;revision:number|null;onClose:()=>void};
function TextPanel({text,empty,testId}:{text:string;empty:string;testId:string}) {
  return <div data-testid={testId} className="min-w-0 max-h-[42vh] overflow-auto rounded-lg border bg-muted/30 p-4 text-sm leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere]">{text.trim()?text:empty}</div>;
}
export function ProductOfferDetail({id,title,initialSection,revision,onClose}:Props) {
  const [section,setSection]=useState<GallerySection>(initialSection);
  const [option,setOption]=useState('');
  const [page,setPage]=useState(1);
  const [refresh,setRefresh]=useState(0);
  const [loaded,setLoaded]=useState<{key:string;value:GalleryDetail}|null>(null);
  const [error,setError]=useState<{key:string;message:string}|null>(null);
  const [copied,setCopied]=useState('');
  const [copying,setCopying]=useState(false);
  const requestKey=JSON.stringify([id,option,page,revision,refresh]);
  const data=loaded?.key===requestKey?loaded.value:null;
  const requestError=error?.key===requestKey?error.message:'';
  const loading=!data&&!requestError;
  useEffect(()=>{
    const controller=new AbortController();
    setCopied('');
    galleryApi.detail(id,option,page,controller.signal).then(value=>{
      if(!controller.signal.aborted)setLoaded({key:requestKey,value});
    }).catch(e=>{if(!controller.signal.aborted)setError({key:requestKey,message:errorText(e)});});
    return()=>controller.abort();
  },[id,option,page,requestKey]);
  const chooseSection=(value:string)=>{
    if(value==='message'||value==='payment'||value==='assembly'){setSection(value);setCopied('');}
  };
  const refreshDetail=()=>{setCopied('');setRefresh(v=>v+1);};
  const copy=async()=>{
    if(!data||!copyableSection(section)||copying)return;
    const current=section==='message'?data.message:data.paymentPlan;
    if(!current.trim())return;
    setCopying(true);setCopied('');
    try{setCopied(await copyText(current)?'Copiado al portapapeles.':'No se pudo copiar. Selecciona manualmente el mensaje.');}
    catch{setCopied('No se pudo copiar. Selecciona manualmente el mensaje.');}
    finally{setCopying(false);}
  };
  const options=data?.selectedOption&&!data.options.some(o=>o.id===data.selectedOption?.id)?[data.selectedOption,...data.options]:data?.options||[];
  return <Dialog open onOpenChange={open=>{if(!open)onClose();}}>
    <DialogContent className="max-h-[90dvh] w-full max-w-[calc(100%-1.5rem)] overflow-y-auto sm:max-w-3xl">
      <DialogHeader className="pr-5 text-left"><DialogTitle className="break-words">{data?.title||title}</DialogTitle><DialogDescription>Consulta comercial de Producto. El mensaje proviene del mismo motor que utiliza el bot.</DialogDescription></DialogHeader>
      {loading&&<p role="status" className="rounded-lg bg-muted p-4 text-sm">Cargando información actualizada de la oferta…</p>}
      {!!requestError&&<div role="alert" className="space-y-3 rounded-lg border p-4"><p>{requestError}</p><div className="flex flex-wrap gap-2"><Button variant="outline" onClick={refreshDetail}>Reintentar</Button>{option&&<Button variant="outline" onClick={()=>{setOption('');setPage(1);refreshDetail();}}>Volver al mensaje completo</Button>}</div></div>}
      {data&&<>
        {!!data.description.trim()&&<details className="rounded-md border p-3 text-sm"><summary className="cursor-pointer font-medium">Descripción de la oferta</summary><p className="mt-2 whitespace-pre-wrap break-words">{data.description}</p></details>}
        <Tabs value={section} onValueChange={chooseSection} className="min-w-0">
          <TabsList className="grid h-auto w-full grid-cols-3 gap-1 p-1">
            <TabsTrigger value="message" className="min-h-10 whitespace-normal px-1 text-xs sm:text-sm">Mensaje del bot</TabsTrigger>
            <TabsTrigger value="payment" className="min-h-10 whitespace-normal px-1 text-xs sm:text-sm">Plan Separa</TabsTrigger>
            <TabsTrigger value="assembly" className="min-h-10 whitespace-normal px-1 text-xs sm:text-sm">Cómo se arma el plan</TabsTrigger>
          </TabsList>
          <TabsContent value="message" className="mt-4 min-w-0 space-y-3">
            <div><label htmlFor="gallery-option" className="text-sm font-medium">Fechas y opciones de viaje</label><select id="gallery-option" value={option} onChange={e=>{setOption(e.target.value);setCopied('');}} className="mt-1 h-10 w-full min-w-0 rounded-md border bg-background px-2 text-sm"><option value="">Mensaje completo de la oferta</option>{options.map(o=><option key={o.id} value={o.id}>{optionLabel(o)}</option>)}</select></div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"><span>{data.totalOptions} opciones · página {data.optionsPage} de {data.optionsPageCount}</span>{data.optionsPageCount>1&&<div className="flex gap-2"><Button size="sm" variant="outline" disabled={data.optionsPage<=1} onClick={()=>{setPage(data.optionsPage-1);setOption('');}}>Anterior</Button><Button size="sm" variant="outline" disabled={data.optionsPage>=data.optionsPageCount} onClick={()=>{setPage(data.optionsPage+1);setOption('');}}>Siguiente</Button></div>}</div>
            <TextPanel text={data.message} empty="No hay mensaje comercial disponible." testId="gallery-bot-message"/>
            <Button className="w-full sm:w-auto" onClick={copy} disabled={copying||!data.message.trim()}><Copy className="size-4"/>Copiar mensaje</Button>
          </TabsContent>
          <TabsContent value="payment" className="mt-4 min-w-0 space-y-3">
            <p className="text-sm text-muted-foreground">Condiciones de abonos y pagos registradas por Producto.</p>
            <TextPanel text={data.paymentPlan} empty="Producto no ha registrado Plan Separa para esta oferta." testId="gallery-payment-plan"/>
            <Button className="w-full sm:w-auto" onClick={copy} disabled={copying||!data.paymentPlan.trim()}><Copy className="size-4"/>Copiar Plan Separa</Button>
          </TabsContent>
          <TabsContent value="assembly" className="mt-4 min-w-0 space-y-3">
            <div className="flex items-center gap-2 text-sm font-medium"><LockKeyhole className="size-4 text-muted-foreground"/>Información interna · solo consulta</div>
            <TextPanel text={data.assembly} empty="Producto no ha registrado cómo se arma este plan." testId="gallery-assembly"/>
            <p className="text-xs text-muted-foreground">Este contenido no forma parte del mensaje comercial del bot.</p>
          </TabsContent>
        </Tabs>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3"><p role="status" aria-live="polite" className="flex items-center gap-1 text-sm">{copied.startsWith('Copiado')&&<Check className="size-4 text-primary"/>}{copyableSection(section)?copied:''}</p><Button type="button" variant="ghost" size="sm" onClick={refreshDetail}><RefreshCw className="size-4"/>Actualizar información</Button></div>
      </>}
    </DialogContent>
  </Dialog>;
}
