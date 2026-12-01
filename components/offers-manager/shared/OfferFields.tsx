"use client";
import { useId, type ReactNode } from 'react';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { FieldDefinition } from '@/lib/offers-manager/form-fields';
export function Panel({title, children}: {title: string; children: ReactNode}) {
 return <Card><CardHeader><CardTitle className="text-lg">{title}</CardTitle></CardHeader><CardContent className="space-y-4">{children}</CardContent></Card>;
}
export function Fields({definitions, value, update, disabled = false}: {definitions: FieldDefinition[]; value: Record<string, any>; update: (key: string, value: any) => void; disabled?: boolean}) {
 const prefix=useId();
 return <div className="grid gap-4 sm:grid-cols-2">{definitions.map(f=>{const id=prefix+'-'+f.key;return <div className={f.kind==='textarea'?'space-y-2 sm:col-span-2':'space-y-2'} key={f.key}><label className="block text-sm font-medium" htmlFor={id}>{f.label}</label>
 {f.kind==='textarea'?<Textarea id={id} disabled={disabled} value={String(value[f.key]??'')} rows={5} onChange={e=>update(f.key,e.target.value)}/>:f.kind==='select'?<select id={id} className="h-9 w-full rounded-md border bg-background px-3 text-sm" disabled={disabled} value={String(value[f.key]??'')} onChange={e=>update(f.key,e.target.value)}>{value[f.key]&&!f.options?.some(o=>o[0]===value[f.key])&&<option value={String(value[f.key])}>{String(value[f.key])}</option>}{f.options?.map(([v,label])=><option key={v} value={v}>{label}</option>)}</select>:<Input id={id} disabled={disabled} type={f.kind==='number'?'number':'text'} step={f.kind==='number'?'any':undefined} value={String(value[f.key]??'')} onChange={e=>update(f.key,f.kind==='number'?e.target.value===''?null:Number(e.target.value):e.target.value)}/>}</div>;})}</div>;
}
export function Check({label, checked, onChange, disabled = false}: {label: string; checked: unknown; onChange: (value: boolean) => void; disabled?: boolean}) {
 return <label className="flex items-center gap-2 text-sm"><input className="size-4 accent-primary" type="checkbox" disabled={disabled} checked={Boolean(checked)} onChange={e=>onChange(e.target.checked)}/>{label}</label>;
}
