require('./register.cjs');
const {test}=require('node:test'),assert=require('node:assert/strict');
const {offer,session,snapshot}=require('./fixtures.cjs');
const {OffersWorkspaceStore}=require('../../lib/offers-manager/workspace-store.ts');
const copy=v=>structuredClone(v);
function setup(){
  let current=snapshot(),holdRead=null,holdSave=null;
  const calls=[];
  const api={getSession:async()=>session(),getState:()=>holdRead?holdRead():Promise.resolve(copy(current)),
    saveState:async r=>{calls.push(copy(r));return holdSave?holdSave(r):copy(current);}};
  return {store:new OffersWorkspaceStore(api),calls,set:v=>{current=copy(v);},read:f=>{holdRead=f;},save:f=>{holdSave=f;}};
}
test('idle view refreshes to a newer shared snapshot',async()=>{
  const f=setup();await f.store.boot();const next=snapshot(2);next.payload.offers[0].title='teammate';f.set(next);
  await f.store.pollRevision();const v=f.store.getSnapshot();
  assert.equal(v.confirmed.revision,2);assert.equal(v.confirmed.payload.offers[0].title,'teammate');assert.equal(v.teamChange,false);assert.equal(v.reloadKey,1);
});
test('open unchanged draft retains its baseline rather than overwriting a teammate later',async()=>{
  const f=setup();await f.store.boot();f.store.openDraft(offer());const next=snapshot(2);next.payload.offers[0].title='teammate';f.set(next);
  await f.store.pollRevision();const v=f.store.getSnapshot();
  assert.equal(v.confirmed.revision,1);assert.equal(v.draft.title,offer().title);assert.equal(v.teamChange,true);
});
test('dirty draft survives team notification and saves its original baseline',async()=>{
  const f=setup();await f.store.boot();f.store.openDraft(offer());f.store.updateDraft(o=>o.title='my edit');f.set(snapshot(2));
  await f.store.pollRevision();await f.store.saveDraft();
  assert.equal(f.calls[0].expectedRevision,1);assert.equal(f.calls[0].payload.offers[0].title,'my edit');
});
test('stale poll finishing after a save cannot roll back the saved revision',async()=>{
  const f=setup();await f.store.boot();let finish;f.read(()=>new Promise(r=>{finish=r;}));
  const polling=f.store.pollRevision();f.store.openDraft(offer());f.store.updateDraft(o=>o.title='saved');
  f.save(async r=>snapshot(3,r.payload));await f.store.saveDraft();finish(snapshot(2));await polling;
  const v=f.store.getSnapshot();assert.equal(v.confirmed.revision,3);assert.equal(v.draft.title,'saved');assert.equal(v.teamChange,false);
});
test('poll finishing during a pending save cannot replace its snapshot',async()=>{
  const f=setup();await f.store.boot();let finishRead,finishSave;f.read(()=>new Promise(r=>{finishRead=r;}));
  const polling=f.store.pollRevision();f.store.openDraft(offer());f.save(()=>new Promise(r=>{finishSave=r;}));
  const saving=f.store.saveDraft();await Promise.resolve();finishRead(snapshot(2));await polling;
  assert.equal(f.store.getSnapshot().confirmed.revision,1);finishSave(snapshot(3));await saving;
  assert.equal(f.store.getSnapshot().confirmed.revision,3);
});
test('poll after disposal leaves view unchanged',async()=>{
  const f=setup();await f.store.boot();let finish;f.read(()=>new Promise(r=>{finish=r;}));const polling=f.store.pollRevision();f.store.dispose();finish(snapshot(2));await polling;
  assert.equal(f.store.getSnapshot().confirmed.revision,1);
});
test('409 retains a downloadable local recovery payload, no automatic overwrite retry',async()=>{
  const f=setup();await f.store.boot();f.store.openDraft(offer());f.store.updateDraft(o=>o.title='my recovery');
  f.save(async()=>{throw{response:{status:409,data:{message:'same offer changed'}}};});
  await assert.rejects(()=>f.store.saveDraft());const v=f.store.getSnapshot();
  assert.equal(v.conflict,true);assert.equal(v.draft.title,'my recovery');assert.equal(f.calls.length,1);
  assert.equal(f.store.recoveryPayload().offers[0].title,'my recovery');assert.equal(v.confirmed.revision,1);
});
test('failed background read is non-destructive',async()=>{
  const f=setup();await f.store.boot();f.store.openDraft(offer());f.store.updateDraft(o=>o.description='keep');
  f.read(async()=>{throw Error('offline');});await f.store.pollRevision();
  assert.equal(f.store.getSnapshot().draft.description,'keep');assert.equal(f.store.getSnapshot().error,'');
});
