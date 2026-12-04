import type { OffersPayload, OffersSession, OffersWorkspaceSnapshot, OfferRecord } from '../offers-manager-native';
import type { OfferDocument, ProductRecord, WorkspaceApi } from './types';
import { clone, asOffer } from './offer-draft';
export type WorkspaceView = {
  phase: 'loading' | 'error' | 'ready'; session: OffersSession | null; confirmed: OffersWorkspaceSnapshot | null;
  draft: OfferDocument | null; editorOpen: boolean; editorKey: number; reloadKey: number; dirty: boolean; pending: boolean; conflict: boolean;
  error: string; teamChange: boolean;
};
export function httpStatus(error: unknown): number | undefined { return (error as any)?.response?.status ?? (error as any)?.status; }
export function errorText(error: unknown): string {
  const e = error as any, m = e?.response?.data?.message ?? e?.response?.data?.error;
  return Array.isArray(m) ? m.join(', ') : typeof m === 'string' ? m : e?.message || 'No se pudo completar la operación.';
}
/** Module-local state. Only explicit saves persist; never retries409 with a fresh revision. */
export class OffersWorkspaceStore {
  private listeners = new Set<() => void>(); private editVersion = 0; private bootToken = 0; private stopped = false;
  private view: WorkspaceView = {phase: 'loading', session: null, confirmed: null, draft: null, editorOpen: false, editorKey: 0, reloadKey: 0, dirty: false, pending: false, conflict: false, error: '', teamChange: false};
  private queue: Promise<unknown> = Promise.resolve(); private recovery: OffersPayload | null = null;
  constructor(readonly api: WorkspaceApi) {}
  subscribe = (listener: () => void) => { this.listeners.add(listener); return () => { this.listeners.delete(listener); }; };
  getSnapshot = () => this.view;
  private set(v: Partial<WorkspaceView>) { if (this.stopped) return; this.view = {...this.view, ...v}; this.listeners.forEach(f => f()); }
  dispose() { this.stopped = true; this.bootToken++; }
  async boot() {
    this.stopped = false; const token = ++this.bootToken; this.set({phase: 'loading', error: ''});
    try {const session = await this.api.getSession(); if (!session.canRead) throw Error('No tienes permiso para este espacio interno de Producto.'); const confirmed = await this.api.getState(); if (token === this.bootToken) this.set({phase: 'ready', session, confirmed, error: ''});}
    catch (e) { if (token === this.bootToken) this.set({phase: 'error', error: errorText(e)}); }
  }
  openDraft(offer: OfferRecord) { this.editVersion++; this.set({draft: asOffer(offer), editorOpen: true, editorKey: this.view.editorKey + 1, dirty: false}); }
  closeEditor() { this.set({editorOpen: false}); }
  updateDraft(edit: (offer: OfferDocument) => void) { if (!this.view.draft) return; const draft = clone(this.view.draft); edit(draft); this.editVersion++; this.set({draft, dirty: true}); }
  private payloadWithDraft(draft = this.view.draft): OffersPayload {
    if (!this.view.confirmed) throw Error('Primero carga el estado compartido.'); const payload = clone(this.view.confirmed.payload);
    if (draft) {const i = payload.offers.findIndex(o => o.id === draft.id); if (i < 0) payload.offers.unshift(clone(draft)); else payload.offers[i] = clone(draft);} return payload;
  }
  recoveryPayload(): OffersPayload {
    const p = clone(this.recovery || this.view.confirmed!.payload), draft = this.view.draft;
    if (draft) { const i = p.offers.findIndex(o => o.id === draft.id); if (i < 0) p.offers.unshift(clone(draft)); else p.offers[i] = clone(draft); }
    return p;
  }
  private async persist(payload: OffersPayload, draftVersion?: number, draftId?: string) {
    if (this.view.pending) throw Error('Hay un guardado en curso. Espera su confirmación.');
    if (this.view.conflict || this.view.error) throw Error('Hay cambios sin guardar. Descarga una copia y recarga antes de continuar.');
    if (!this.view.confirmed) throw Error('No hay un estado compartido.');
    this.recovery = clone(payload); this.set({pending: true});
    const task = this.queue.then(() => this.api.saveState({expectedRevision: this.view.confirmed!.revision, payload})); this.queue = task.catch(() => undefined);
    try {
      const confirmed = await task; const unchanged = draftVersion === this.editVersion;
      const submitted = draftId ? payload.offers.find(o => o.id === draftId) : null;
      const normalizeName = (s: unknown) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
      const saved = draftId ? confirmed.payload.offers.find(o => o.id === draftId) || confirmed.payload.offers.find(o => submitted && normalizeName(o.title) === normalizeName(submitted.title)) : null;
      const sameDraft = draftId !== undefined && this.view.draft?.id === draftId;
      const draft = saved && unchanged && sameDraft ? asOffer(saved) : this.view.draft && sameDraft && saved ? {...this.view.draft, id: saved.id} as OfferDocument : this.view.draft;
      this.recovery = null; this.set({confirmed, draft, pending: false, dirty: draftVersion === undefined || !sameDraft ? this.view.dirty : !unchanged, error: '', conflict: false, teamChange: false}); return confirmed;
    } catch (e) { this.set({pending: false, conflict: httpStatus(e) === 409, error: errorText(e)}); throw e; }
  }
  saveDraft() { if (!this.view.draft) return Promise.reject(Error('No hay oferta abierta.')); return this.persist(this.payloadWithDraft(), this.editVersion, this.view.draft.id); }
  savePayload(payload: OffersPayload) { return this.persist(payload); }
  async deleteOffer(id: string) {
    if (!this.view.confirmed) throw Error('No hay un estado compartido.'); const p = clone(this.view.confirmed.payload), target = p.offers.find(o => o.id === id);
    if (target?.source === 'CAZADOR_PILOTO' && !p.removedPilotIds.includes(id)) p.removedPilotIds.push(id);
    p.offers = p.offers.filter(o => o.id !== id); const result = await this.persist(p);
    if (this.view.draft?.id === id) this.set({draft: null, editorOpen: false, dirty: false}); return result;
  }
  async deriveFromCatalog(operation: (revision:number)=>Promise<{existing:boolean;offerId:string;snapshot:OffersWorkspaceSnapshot}>) {
    if(this.view.pending || this.view.editorOpen || this.view.dirty || this.view.error || this.view.conflict || this.view.draft && !this.view.confirmed?.payload.offers.some(o=>o.id===this.view.draft!.id)) throw Error('Conserva tu edición de Ofertas: cierra o resuelve el borrador antes de abrir una oferta del Catálogo.');
    if(!this.view.confirmed) throw Error('Primero carga el estado compartido.');
    const draftVersion=this.editVersion;this.set({pending:true});
    const task=this.queue.then(()=>operation(this.view.confirmed!.revision));this.queue=task.catch(()=>undefined);
    try{const result=await task;const offer=result.snapshot.payload.offers.find(o=>o.id===result.offerId);if(!offer)throw Error('La respuesta no contiene la oferta derivada.');
      this.set({confirmed:result.snapshot,pending:false,teamChange:false});
      // An edit opened while the network request was pending must never be replaced.
      if(this.editVersion!==draftVersion || this.view.editorOpen || this.view.dirty || this.view.error || this.view.conflict) return {...result,opened:false};
      this.openDraft(offer);return {...result,opened:true};
    }catch(e){this.set({pending:false});throw e;}
  }
  async reload() {
    if (this.view.pending) throw Error('Espera a que termine el guardado.');
    const confirmed = await this.api.getState(); this.recovery = null; this.editVersion++; this.set({confirmed, draft: null, editorOpen: false, reloadKey: this.view.reloadKey + 1, dirty: false, error: '', conflict: false, teamChange: false});
  }
  async pollRevision() {
    if (this.view.pending || this.view.error || !this.view.confirmed) return;
    try {
      const r = await this.api.getState();
      // A poll started before a save must never replace that save or its newer snapshot.
      if (this.stopped || this.view.pending || this.view.error || !this.view.confirmed || r.revision <= this.view.confirmed.revision) return;
      if (!this.view.draft && !this.view.editorOpen && !this.view.dirty && !this.view.conflict)
        this.set({confirmed: r, reloadKey: this.view.reloadKey + 1, teamChange: false});
      else this.set({teamChange: true});
    } catch { /* An open draft keeps its original revision for safe per-offer merging. */ }
  }
  async previewImport(records: ProductRecord[]) { await this.queue; if (this.view.pending || this.view.error) throw Error('Resuelve los cambios sin guardar antes de importar.'); return this.api.previewImport({revision: this.view.confirmed!.revision, records}); }
  async commitImport(records: ProductRecord[], selected: number[], revision: number) {
    if (this.view.pending || this.view.error) throw Error('Resuelve los cambios sin guardar antes de importar.');
    this.set({pending: true});
    try { const response = await this.api.commitImport({revision, records, selected}); this.set({confirmed: response, pending: false, teamChange: false}); return response; }
    catch (e) { this.set({pending: false}); throw e; }
  }
}
