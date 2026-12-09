const {test}=require('node:test');
const assert=require('node:assert/strict');
require('./register.cjs');
const {asOffer,duplicateOffer,filterOffers}=require('../../lib/offers-manager/offer-draft.ts');
const {OffersWorkspaceStore}=require('../../lib/offers-manager/workspace-store.ts');
const {offer,apiFixture}=require('./fixtures.cjs');

test('historical titles are duplicated in the draft without changing the shared source',()=>{
  const saved=offer('SMR',{title:'Bloqueos Santa Marta desde Medellín'}), before=structuredClone(saved);
  const draft=asOffer(saved);
  assert.equal(draft.commercialTitle,saved.title);assert.deepEqual(saved,before);
  draft.commercialTitle='Santa Marta desde Medellín';
  assert.equal(draft.title,saved.title);
  const reopened=asOffer(draft);reopened.title='Control interno Santa Marta';
  assert.equal(reopened.commercialTitle,'Santa Marta desde Medellín');
});
test('saving and reopening retains independent titles and all original dates, rates and opaque fields',async()=>{
  const api=apiFixture(),store=new OffersWorkspaceStore(api);await store.boot();
  const source=offer(),before=structuredClone(source);store.openDraft(source);
  store.updateDraft(o=>o.commercialTitle='Aruba promoción para clientes');
  await store.saveDraft();await store.reload();
  const saved=store.getSnapshot().confirmed.payload.offers.find(o=>o.id===source.id);
  store.openDraft(saved);assert.equal(store.getSnapshot().draft.commercialTitle,'Aruba promoción para clientes');
  assert.equal(saved.title,source.title);assert.deepEqual(saved.periods,before.periods);assert.deepEqual(saved.variants,before.variants);assert.deepEqual(saved.opaque,before.opaque);
  const other=store.getSnapshot().confirmed.payload.offers.find(o=>o.id==='ARCHIVED');
  assert.equal(other.commercialTitle,undefined);
});
test('duplicating a historical offer keeps the rehearsal suffix internal and preserves explicit commercial names',()=>{
  const legacy=offer(),copy=duplicateOffer(legacy);
  assert.equal(copy.commercialTitle,legacy.title);assert.match(copy.title,/copia de ensayo/);
  const named=duplicateOffer(asOffer(offer('NAMED',{commercialTitle:'Travel Sale 2x1'})));
  assert.equal(named.commercialTitle,'Travel Sale 2x1');
  assert.equal(asOffer(offer('EMPTY',{commercialTitle:''})).commercialTitle,'');
});
test('Producto can locate an offer by either independent title',()=>{
  const o=asOffer(offer('SMR',{title:'Bloqueos Santa Marta',commercialTitle:'Escapada al mar'}));
  for(const search of ['bloqueos','escapada'])assert.equal(filterOffers([o],search).length,1);
});
