require('./register.cjs');
const {test}=require('node:test'),assert=require('node:assert/strict');
const {galleryDefaults,galleryPageNumbers,galleryPriceBasis,galleryPrice,optionLabel,copyableSection}=require('../../lib/offers-manager/gallery-view.ts');
const {offersProxyRouteAllowed}=require('../../lib/offers-manager/proxy-policy.ts');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..');
test('G-F01 gallery proxy only allows listing and individual GET; no write or traversal',()=>{
  for(const route of ['native/gallery','native/gallery/p_QUJD'])assert(offersProxyRouteAllowed('GET',route));
  for(const route of ['native/gallery','native/gallery/p_QUJD'])for(const method of ['POST','PUT','DELETE','PATCH'])assert(!offersProxyRouteAllowed(method,route));
  for(const route of ['native/gallery/','native/gallery/h_QUJD','native/gallery/p_QUJD/assembly','native/gallery/../state','native/gallery/p_','native/gallery/p_'+('a'.repeat(2047))])assert(!offersProxyRouteAllowed('GET',route));
});
test('G-F02 default pagination and bounded numbered controls',()=>{
  assert.deepEqual(galleryDefaults(),{search:'',destino:'',origen:'',regimen:'',tipo:'',orden:'actualizacion',page:1,limit:12});
  assert.deepEqual(galleryPageNumbers(1,0),[]);assert.deepEqual(galleryPageNumbers(1,3),[1,2,3]);assert.deepEqual(galleryPageNumbers(5,20),[1,'gap',3,4,5,6,7,'gap',20]);
  for(let total=1;total<=100;total++)for(let page=1;page<=total;page++){const all=galleryPageNumbers(page,total),n=all.filter(x=>typeof x==='number');assert.equal(n.length,new Set(n).size);assert(n.includes(page));assert(n.every(x=>x>=1&&x<=total));}
});
test('G-F03 prices and option labels preserve original currency, unit, adult count and date text',()=>{
  const p={valor:1234.5,moneda:'USD',unidad:'por_pareja',ocupacion_base:2};assert(galleryPrice(p).endsWith(' USD'));assert.equal(galleryPriceBasis(p),'por pareja · 2 adultos');
  const o={hotel:'Hotel fixture',room:'Suite',regime:'DESAYUNO',departure:null,returnDate:null,dateText:'10/02 al 13/02',price:p};const label=optionLabel(o);for(const t of ['10/02 al 13/02','Hotel fixture','Suite','Desayuno','USD','por pareja'])assert(label.includes(t));
});
test('G-F04 only bot message and payment plan are copyable',()=>{assert(copyableSection('message'));assert(copyableSection('payment'));assert(!copyableSection('assembly'));});
test('G-F05 gallery route is standalone and never renders Hunter or workspace provider',()=>{
  const route=fs.readFileSync(path.join(root,'app/(portal)/portal-offers/vitrina/page.tsx'),'utf8');assert(route.includes('<ProductOffersGallery />'));assert(!/HunterCatalog|OffersPortalPage|OffersWorkspaceProvider/.test(route));
  const gallery=fs.readFileSync(path.join(root,'components/offers-manager/gallery/ProductOffersGallery.tsx'),'utf8');assert(!/HunterCatalog|OffersWorkspaceProvider|offersManagerNativeApi/.test(gallery));
});
