"use client";
import { useEffect,useState,useSyncExternalStore } from 'react';
import { CatalogStore } from '@/lib/offers-manager/catalog-store';
import { catalogApi } from '@/lib/offers-manager/catalog-api';
export function useHunterCatalog(active:boolean,authorized:boolean){const[store]=useState(()=>new CatalogStore(catalogApi));const view=useSyncExternalStore(store.subscribe,store.getSnapshot,store.getSnapshot);
 useEffect(()=>{if(authorized)void store.load();return()=>store.dispose();},[store,authorized]);
 useEffect(()=>{store.setActive(active&&authorized);if(!active||!authorized)return;void store.poll();const status=setInterval(()=>void store.poll(),5000),clock=setInterval(()=>store.tick(),1000);return()=>{store.setActive(false);clearInterval(status);clearInterval(clock);};},[store,active,authorized]);
 return{store,...view};}
