"use client";
import { useState } from 'react';
import { safeCatalogImage } from '@/lib/offers-manager/catalog-view';
export function CatalogPhoto({src,alt,compact=false}:{src:unknown;alt:string;compact?:boolean}){const[failed,setFailed]=useState('');const url=safeCatalogImage(src);return <div className={'relative overflow-hidden rounded-lg bg-muted '+(compact?'h-32 sm:h-36':'aspect-[4/3]')}>{url&&failed!==url?<img src={url} alt={alt} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover" onError={()=>setFailed(url)}/>:<div className="flex h-full items-center justify-center text-sm text-muted-foreground" role="img" aria-label={alt+' · imagen no disponible'}>🏨 Imagen no disponible</div>}</div>;}
