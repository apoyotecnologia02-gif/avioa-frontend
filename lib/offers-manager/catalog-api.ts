import { api } from '@/lib/axios';
import type { CatalogApi,CatalogSnapshot,CatalogFilters,CatalogSelection,CatalogMessage,HunterStatus,DerivedResult,SyncResult } from './catalog-types';
export const catalogApi:CatalogApi & {derive(input:CatalogSelection&{expectedRevision:number}):Promise<DerivedResult>}={
 async getCatalog(params:CatalogFilters){return(await api.get<CatalogSnapshot>('/offers-manager/native/catalog',{params})).data;},
 async getStatus(){return(await api.get<HunterStatus>('/offers-manager/hunter/status')).data;},
 async sync(){return(await api.post<SyncResult>('/offers-manager/hunter/sync',{})).data;},
 async message(input:CatalogSelection){return(await api.post<CatalogMessage>('/offers-manager/native/catalog/message',input)).data;},
 async derive(input:CatalogSelection&{expectedRevision:number}){return(await api.post<DerivedResult>('/offers-manager/native/catalog/derived-offer',input)).data;},
};
