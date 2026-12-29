export interface CatalogOperation {
  key: string;
  description: string;
}

export interface CatalogModule {
  description: string;
  operations: CatalogOperation[];
}

export type ExternalAccessCatalog = Record<string, CatalogModule>;

export interface ExternalAgentPermission {
  permissionId?: string;
  agentId?: string;
  module: string;
  operations: string[];
}

export interface ExternalApiKey {
  apiKeyId: string;
  agentId: string;
  name: string;
  keyPrefix: string;
  isActive: boolean;
  expiresAt: string | null;
  lastUsedAt?: string | null;
  revokedAt?: string | null;
  createdAt: string;
}

export interface ExternalAgent {
  agentId: string;
  name: string;
  description?: string | null;
  isActive: boolean;
  rateLimitPerMin: number;
  allowedIps: string[];
  createdAt: string;
  updatedAt?: string;
  permissions: ExternalAgentPermission[];
  apiKeys: ExternalApiKey[];
  _count?: {
    accessLogs?: number;
  };
}

export interface CreateExternalAgentDto {
  name: string;
  description?: string;
  rateLimitPerMin?: number;
  allowedIps?: string[];
}

export interface UpdateExternalAgentDto {
  name?: string;
  description?: string;
  isActive?: boolean;
  rateLimitPerMin?: number;
  allowedIps?: string[];
}

export interface CreateApiKeyDto {
  name: string;
  expiresAt?: string;
}

export interface CreateApiKeyResponse {
  apiKey: ExternalApiKey;
  rawKey: string;
  warning: string;
}

export interface UpdateAgentPermissionsDto {
  permissions: Array<{
    module: string;
    operations: string[];
  }>;
}

export interface ApiAccessLog {
  logId: string;
  agentId: string;
  apiKeyId?: string | null;
  keyPrefix?: string | null;
  module?: string | null;
  operation?: string | null;
  method: string;
  path: string;
  statusCode: number;
  durationMs: number;
  ipAddress?: string | null;
  userAgent?: string | null;
  requestId?: string | null;
  errorMessage?: string | null;
  createdAt: string;
  agent?: {
    agentId: string;
    name: string;
  };
  apiKey?: {
    apiKeyId: string;
    name: string;
    keyPrefix: string;
  };
}

export interface ApiAccessLogsQuery {
  agentId?: string;
  apiKeyId?: string;
  module?: string;
  operation?: string;
  statusCode?: number | string;
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
}

export interface ApiAccessLogsResponse {
  items: ApiAccessLog[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}
