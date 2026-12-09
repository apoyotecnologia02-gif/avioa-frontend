export type GalleryPrice = { valor:number; moneda:string; unidad:string; ocupacion_base:number|null };
export type GalleryCity = { codigo:string|null; nombre:string|null };
export type GalleryKind = 'vuelo_hotel'|'crucero'|'circuito'|'otro';
export type GalleryOrder = 'actualizacion'|'nombre'|'precio'|'precio_desc'|'salida'|'relevancia'|'actualizacion_asc';
export type GallerySection = 'message'|'payment'|'assembly';
export type GalleryCategory = 'Nacionales'|'Punta Cana'|'Caribe'|'Panamá'|'Suramérica'|'Estados Unidos'|'Europa'|'Otros';
export type GalleryQuery = { categoria?:GalleryCategory; grupo?:string; search:string; destino:string; origen:string; regimen:string; tipo:''|GalleryKind; orden:GalleryOrder; page:number; limit:12|24|48 };
export type GalleryOffer = {
  id:string; code:string; title:string; description:string; origin:GalleryCity; destination:GalleryCity;
  type:GalleryKind; photoUrl:string|null; hotels:string[]; hotelCount:number; durations:string[]; regimes:string[];
  prices:GalleryPrice[]; optionCount:number; totalOptions:number; nextDeparture:string|null; updatedAt:string|null;
  category?:GalleryCategory; highlighted?:boolean; includesPreview?:string;
  hasPaymentPlan:boolean; hasAssembly:boolean;
};
export type GalleryDestinationSummary = { value:string; label:string; offerCount:number; prices:GalleryPrice[] };
export type GalleryPage = { revision:number; total:number; page:number; limit:number; pageCount:number; items:GalleryOffer[]; destinationSummaries?:GalleryDestinationSummary[]; facets:{destinations:string[];origins:string[];regimes:string[];types:GalleryKind[]} };
export type GalleryOption = { id:string; hotel:string|null; room:string|null; regime:string|null; days:number|null; nights:number|null; departure:string|null; returnDate:string|null; dateText:string|null; price:GalleryPrice };
export type GalleryDate = {departure:string|null;returnDate:string|null;text:string|null};
export type GalleryDetail = { dates?:GalleryDate[]; id:string; code:string; title:string; description:string; revision:number; message:string; paymentPlan:string; assembly:string; selectedOption:GalleryOption|null; options:GalleryOption[]; totalOptions:number; optionsPage:number; optionsPageCount:number };
