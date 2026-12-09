"use client";
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Panel, Fields } from '../../shared/OfferFields';
import { formFields } from '@/lib/offers-manager/form-fields';
import { offersManagerActions } from '@/lib/offers-manager-native';
import { copyText } from '@/lib/offers-manager/clipboard';
import { errorText } from '@/lib/offers-manager/workspace-store';
import type { OfferDocument, MessageRequest } from '@/lib/offers-manager/types';
export function MessagePreviewStep({offer, mutate, variantId, disabled}: {offer: OfferDocument; mutate: (fn: (o: OfferDocument) => void) => void; variantId?: string; disabled: boolean}) {
  const [scope,setScope] = useState<'all'|'selectedVariant'>('all'), [text,setText] = useState(''), [error,setError] = useState(''), [busy,setBusy] = useState(false), [copied,setCopied] = useState('');
  const body = JSON.stringify({offer, scope, ...(scope==='selectedVariant'&&variantId?{variantId}:{})});
  useEffect(() => {let active=true;setBusy(true);setError('');setText('');setCopied('');const timer=setTimeout(() => {offersManagerActions.message(JSON.parse(body) as MessageRequest).then(r=>{if(active)setText(r.text);}).catch(e=>{if(active)setError(errorText(e));}).finally(()=>{if(active)setBusy(false);});},200);return()=>{active=false;clearTimeout(timer);};},[body]);
  return <div className="grid gap-5 lg:grid-cols-2"><Panel title="Redacción comercial"><p className="text-sm">Elige el texto íntegro del Excel o construye el mensaje con los planes y tarifas del editor.</p><Fields definitions={formFields.message} value={{...offer,messageMode:offer.messageMode||'ESTRUCTURADO'}} disabled={disabled} update={(k,v)=>mutate(o=>{o[k]=v;})} /><h3 className="font-medium">Texto original de BOT (solo referencia)</h3><pre className="max-h-60 overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 text-xs">{String(offer.workbookSourceText||offer.sourceText||'Oferta creada directamente en el portal. No hay texto fuente previo.')}</pre></Panel>
  <Panel title="Vista previa WhatsApp"><div className="flex flex-wrap gap-2" role="group" aria-label="Formato de vista previa"><Button aria-pressed={scope==='all'} variant={scope==='all'?'default':'outline'} onClick={()=>setScope('all')}>Oferta completa</Button><Button aria-pressed={scope==='selectedVariant'} variant={scope==='selectedVariant'?'default':'outline'} onClick={()=>setScope('selectedVariant')}>Variante seleccionada</Button></div>
    <p className="text-sm text-muted-foreground">{scope==='all'?'Todos los planes, hoteles y precios agrupados por duración.':'Solamente la variante elegida en Fechas y precios.'}</p>{busy&&<p role="status">Generando vista previa…</p>}{error&&<p role="alert">{error}</p>}
    <pre data-testid="offer-message" className="max-h-[650px] overflow-auto whitespace-pre-wrap break-words rounded-xl border bg-emerald-50 p-4 text-sm leading-6 text-slate-900 dark:bg-emerald-950 dark:text-slate-100">{text}</pre><Button variant="outline" disabled={busy||!!error||!text} onClick={async()=>setCopied(await copyText(text).catch(()=>false)?'Texto copiado al portapapeles.':'No se pudo copiar automáticamente. Puedes seleccionar el texto manualmente.')}>Copiar texto</Button><p role="status" className="text-sm">{copied}</p><p className="text-sm text-muted-foreground">El título comercial encabeza los mensajes generados. El modo Texto comercial del Excel conserva su redacción original. La vista previa no envía mensajes ni valida inventario.</p>
  </Panel></div>;
}
