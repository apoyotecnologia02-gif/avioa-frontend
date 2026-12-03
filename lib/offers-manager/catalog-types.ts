import type { OffersWorkspaceSnapshot } from '../offers-manager-native';
export type CatalogFilters = { search:string; destino:string; origen:string; regimen:string; captura:string; orden:string };
export type CatalogSelection = { hotelId:string; packageId:number; capture?:string; origin?:string; regime?:string };
export type CatalogRate = Record<string,any> & { id:number; fecha_consulta:string; ida:string; regreso:string; moneda:string; precio_paquete_persona:number; origen:string; regimen:string; _avioa_selection: {current:boolean; recommended:boolean; criterion:string; capture:string; recommended_source_id:number; difference:null|{valor:number; moneda:string; cancelacion_equivalente:boolean; registro_recomendado:number}} };
export type CatalogHotel = Record<string,any> & {hotel_id:string; nombre:string; destino:string; v2Paquetes:Record<string,any>[]; catalogRows:CatalogRate[]};
export type HunterStatus = {enabled:boolean; running:boolean; configurationError:string|null; lastSuccessAt:string|null; lastError:string|null; totalRates:number; captures:{date:string; rates:number; updatedAt:string}[]};
export type CatalogSnapshot = {serverEpoch:number; hotels:CatalogHotel[]; visibleHotels:CatalogHotel[]; rows:Record<string,any>[]; metadata:Record<string,any>; status:HunterStatus};
export type CatalogMessage = {text:string; eligible:boolean; issues:string[]};
export type DerivedResult = {existing:boolean; offerId:string; snapshot:OffersWorkspaceSnapshot};
export type SyncResult = {accepted:boolean; running?:boolean; disabled?:boolean; error?:string|null};
export interface CatalogApi { getCatalog(filters:CatalogFilters):Promise<CatalogSnapshot>; getStatus():Promise<HunterStatus>; sync():Promise<SyncResult>; message(selection:CatalogSelection):Promise<CatalogMessage>; }
