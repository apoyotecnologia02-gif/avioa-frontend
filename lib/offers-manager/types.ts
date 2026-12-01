import type { OfferRecord, OffersPayload, OffersWorkspaceSnapshot, OffersSession } from '../offers-manager-native';
/** Historical documents are open: an unrepresented field must survive every local edit. */
export type Entity = Record<string, any> & { id: string };
export type OfferDocument = OfferRecord & {
  periods: Entity[]; variants: Entity[]; promos: Entity[]; charges: Entity[];
  includes: string[]; excludes: string[]; conditions: Record<string, any>[]; itinerary: string[];
};
export type ProductRecord = { text: string; title?: string; dates?: string; payment?: string; assembly?: string; origin?: string; file?: string; row?: number };
export type PreparedProductRow = { index: number; offer: OfferDocument; replaceId: string | null; duplicateId: string | null };
export type ProductPreview = { rows: PreparedProductRow[] };
export type ProductCommit = OffersWorkspaceSnapshot & { created: string[]; updated: string[] };
export type HistorySummary = { revision: number; actor: string; action: string; createdAt: string; summary: string };
export type HistoryPage = { items: HistorySummary[]; hasMore: boolean };
export type Diagnostics = { blockers: string[]; warnings: string[] };
export type MessageRequest = { offer: OfferRecord; mode?: 'ORIGINAL_EXCEL' | 'ESTRUCTURADO'; variantId?: string; scope: 'all' | 'selectedVariant' };
export type MessageResponse = { text: string; mode: 'ORIGINAL_EXCEL' | 'ESTRUCTURADO' };
export interface WorkspaceApi {
  getSession(): Promise<OffersSession>;
  getState(): Promise<OffersWorkspaceSnapshot>;
  saveState(request: {expectedRevision: number; payload: OffersPayload}): Promise<OffersWorkspaceSnapshot>;
  previewImport(input: {revision: number; records: ProductRecord[]}): Promise<ProductPreview>;
  commitImport(input: {revision: number; records: ProductRecord[]; selected: number[]}): Promise<ProductCommit>;
}
