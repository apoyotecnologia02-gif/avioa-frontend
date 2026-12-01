"use client";
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Panel } from '../shared/OfferFields';
import { applyBulk, previewBulk } from '@/lib/offers-manager/matrix-import';
import { money } from '@/lib/offers-manager/format';
import type { OfferDocument } from '@/lib/offers-manager/types';
export function MatrixImportDialog({offer, mutate, disabled}: {offer: OfferDocument; mutate: (fn: (o: OfferDocument) => void) => void; disabled: boolean}) {
  const [text, setText] = useState(''), [model, setModel] = useState(offer.periods[0]?.id || ''), [preview, setPreview] = useState<any>(null);
  useEffect(() => {if (!offer.periods.some(p => p.id === model)) setModel(offer.periods[0]?.id || '');}, [offer.periods, model]);
  const invalidate = () => setPreview(null);
  const example = () => {
    const p = offer.periods.find(p => p.id === model) || offer.periods[0]; if (!p) return;
    const v = offer.variants.find(v => v.periodId === p.id), hotel = v?.hotel || 'Hotel de ejemplo';
    const end = (d: number) => {const a = new Date(Date.UTC(2027, 1, d + Number(p.nights))); return String(a.getUTCDate()).padStart(2,'0')+'/'+String(a.getUTCMonth()+1).padStart(2,'0')+'/'+a.getUTCFullYear();};
    setText(`Salida\tRegreso\tHotel\tPrecio\n18/02/2027\t${end(18)}\t${hotel}\t2199000\n25/02/2027\t${end(25)}\t${hotel}\t2299000`);invalidate();
  };
  return <Panel title="📋 Pegar fechas y precios desde Excel"><p className="text-sm text-muted-foreground">Salida · Regreso · Hotel · Precio. Una fila por hotel y fecha; acepta tabulaciones o punto y coma.</p>
    <Button variant="outline" disabled={disabled || !offer.periods.length} onClick={example}>Cargar ejemplo</Button>
    <p className="text-xs text-muted-foreground">El ejemplo contiene fechas y precios ficticios: ajústalos antes de aplicar.</p>
    <label className="block space-y-2"><span className="text-sm">Pega 4 columnas separadas por tabulaciones</span><Textarea rows={6} disabled={disabled} value={text} onChange={e => {setText(e.target.value);invalidate();}} /></label>
    <label className="block space-y-2"><span className="text-sm">Usar detalles de hoteles del plan</span><select className="h-9 w-full rounded-md border bg-background px-3" value={model} disabled={disabled} onChange={e => {setModel(e.target.value);invalidate();}}><option value="">Selecciona un plan modelo</option>{offer.periods.map(p => <option key={p.id} value={p.id}>{p.label} ({p.nights} noches)</option>)}</select></label>
    <Button disabled={disabled} onClick={() => setPreview(previewBulk(offer, text, model))}>Revisar antes de aplicar</Button>
    {preview && <div className="space-y-3 rounded-md border p-4"><div className="flex flex-wrap items-center justify-between gap-2"><strong>Resultado de la revisión (sin guardar)</strong><Button variant="ghost" onClick={() => setPreview(null)}>Cerrar</Button></div>
      <p>{preview.updates} tarifas por actualizar · {preview.creates} nuevas · {preview.newPeriods} fechas nuevas</p>
      {preview.errors.map((s: string, i: number) => <p role="alert" key={i}>{s}</p>)}{preview.warnings?.map((s: string, i: number) => <p key={i} className="text-sm">ℹ {s}</p>)}
      <div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr>{['Fila','Fechas','Hotel','Precio','Acción'].map(h => <th className="p-2" key={h}>{h}</th>)}</tr></thead><tbody>{preview.rows.slice(0,80).map((r: any) => <tr key={r.line}><td className="p-2">{r.line}</td><td>{r.start} → {r.end}</td><td>{r.hotel}</td><td>{money(r.price,r.currency)}</td><td>{r.action}</td></tr>)}</tbody></table></div>
      {preview.rows.length > 80 && <p>Se muestran solo las primeras 80 filas de la vista previa.</p>}
      <Button disabled={disabled || preview.errors.length > 0 || !preview.rows.length} onClick={() => {const checked = previewBulk(offer,text,model); if (checked.errors.length) {setPreview(checked); return;} mutate(o => applyBulk(o, checked)); setText('');setPreview(null);}}>Aplicar cambios a la oferta</Button><p className="text-sm">Después pulsa Guardar cambios para conservarlos.</p>
    </div>}
  </Panel>;
}
