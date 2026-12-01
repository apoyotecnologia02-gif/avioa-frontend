import { api } from "@/lib/axios";

export type JsonPrimitive = string | number | boolean | null;

export type JsonValue =
  | JsonPrimitive
  | JsonValue[]
  | { [key: string]: JsonValue };

export type JsonObject = Record<string, JsonValue>;

export interface OfferRecord extends JsonObject {
  id: string;
}

export interface OffersPayload extends JsonObject {
  version: number;
  offers: OfferRecord[];
  removedPilotIds: string[];
  productoDefaults: JsonObject | null;
  workbookImports: string[] | null;
}

export interface OffersSession {
  userId: string;
  email: string;
  role: "editor" | "approver";
  canRead: boolean;
  canCreate: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canApprove: boolean;
}

export interface OffersWorkspaceSnapshot {
  id: 1;
  revision: number;
  payload: OffersPayload;
  updatedAt: string;
}

export interface OffersHistoryEntry {
  revision: number;
  actor: string;
  actorId: string;
  action: string;
  createdAt: string;
  payload: OffersPayload;
  summary: string;
}

export interface SaveOffersPayloadRequest {
  expectedRevision: number;
  payload: OffersPayload;
}

export const offersManagerNativeApi = {
  async getSession(): Promise<OffersSession> {
    const { data } = await api.get<OffersSession>(
      "/offers-manager/native/session",
    );

    return data;
  },

  async getState(): Promise<OffersWorkspaceSnapshot> {
    const { data } = await api.get<OffersWorkspaceSnapshot>(
      "/offers-manager/native/state",
    );

    return data;
  },

  async getHistory(): Promise<OffersHistoryEntry[]> {
    const { data } = await api.get<OffersHistoryEntry[]>(
      "/offers-manager/native/history",
    );

    return data;
  },

  async getHistoryRevision(revision: number): Promise<OffersHistoryEntry> {
    const { data } = await api.get<OffersHistoryEntry>(
      `/offers-manager/native/history/${revision}`,
    );

    return data;
  },

  async saveState(
    request: SaveOffersPayloadRequest,
  ): Promise<OffersWorkspaceSnapshot> {
    const { data } = await api.put<OffersWorkspaceSnapshot>(
      "/offers-manager/native/state",
      request,
    );

    return data;
  },
};

export const offersManagerActions = {
  async getHistoryPage(offset = 0) { return (await api.get<import('./offers-manager/types').HistoryPage>('/offers-manager/native/history-page', {params: {offset}})).data; },
  async diagnostics(offer: OfferRecord) { return (await api.post<import('./offers-manager/types').Diagnostics>('/offers-manager/native/offers/diagnostics', {offer})).data; },
  async message(input: import('./offers-manager/types').MessageRequest) { return (await api.post<import('./offers-manager/types').MessageResponse>('/offers-manager/native/offers/message', input)).data; },
  async previewImport(input: {revision: number; records: import('./offers-manager/types').ProductRecord[]}) { return (await api.post<import('./offers-manager/types').ProductPreview>('/offers-manager/product-import/preview', input)).data; },
  async commitImport(input: {revision: number; records: import('./offers-manager/types').ProductRecord[]; selected: number[]}) { return (await api.post<import('./offers-manager/types').ProductCommit>('/offers-manager/product-import/commit', input)).data; },
  async exportFull() {
    const response = await api.get<Blob>('/offers-manager/export-full', {responseType: 'blob'});
    const filename = String(response.headers['content-disposition'] || '').match(/filename="([^"]+)"/)?.[1] || 'AVIOA_migracion_completa.ndjson';
    return {blob: response.data, filename};
  },
};
export const offersWorkspaceApi = {...offersManagerNativeApi, ...offersManagerActions};
