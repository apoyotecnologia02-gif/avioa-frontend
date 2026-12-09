export type Lead = {
  id: string;
  company: string;
  nit: string;
  address?: string;
  country: string;
  category: string;
  destinations: string;
  contact: string;
  role: string;
  email: string;
  phone: string;
  whatsapp: string;
  emergencyEmail: string;
  emergencyPhone: string;
  emergencyWhatsapp: string;
  emergencyAdditional: string;
  website: string;
  connectivity: string;
  commercialConditions: string;
  tc: string;
  status: string;
  stage: "Activo" | "En proceso";
  priority: string;
  nextAction: string;
  nextActionDate?: string;
  notes: string;
  activityLog?: string;
  paymentMethods: string;
  creditAvailable: "Sí" | "No" | "Por confirmar";
  creditAmount: string;
  createdAt?: string;
  updatedAt?: string;
};
export type ProviderDraft = Omit<Lead, "id"> & { id?: string };
export interface Attachment {
  id: string;
  fileName: string;
  contentType: string;
  size: number;
  createdAt: string;
}
export interface Credentials {
  portalUrl: string;
  email: string;
  password: string;
}
export interface Filters {
  search: string;
  country: string;
  category: string;
  stage: "Activo" | "En proceso";
  status: string;
  date: "Todos" | "Hoy" | "Vencidos";
}
export interface EmailDraft {
  to: string;
  cc: string;
  subject: string;
  body: string;
}
export interface EmailState {
  open: boolean;
  templateId: string;
  audience: string;
  providerId: string;
  values: Record<string, string>;
  draft: EmailDraft;
  notice: string;
}
export interface ImportState {
  open: boolean;
  rows: import("./import-utils").ImportContact[];
  chosen: boolean[];
  allFields: boolean;
  filename: string;
  sheetNames: string[];
  sheetName: string;
  busy: boolean;
  error: string;
  warnings: string[];
  result: {
    created: { id: string; company: string }[];
    skipped: string[];
  } | null;
}
export interface FileActions {
  onUpload: (files: File[]) => void;
  onDownload: (file: Attachment) => void;
  onPreview: (file: Attachment) => void;
  onRemove: (file: Attachment) => void;
}
