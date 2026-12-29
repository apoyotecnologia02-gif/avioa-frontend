import { api } from "@/lib/axios";
import type {
  ApiAccessLogsQuery,
  ApiAccessLogsResponse,
  CreateApiKeyDto,
  CreateApiKeyResponse,
  CreateExternalAgentDto,
  ExternalAccessCatalog,
  ExternalAgent,
  ExternalApiKey,
  UpdateAgentPermissionsDto,
  UpdateExternalAgentDto,
} from "@/types/external-access.types";

const BASE = "/external-access";

export async function getExternalAccessCatalog(): Promise<ExternalAccessCatalog> {
  const { data } = await api.get<ExternalAccessCatalog>(`${BASE}/catalog`);
  return data;
}

export async function listExternalAgents(): Promise<ExternalAgent[]> {
  const { data } = await api.get<ExternalAgent[]>(`${BASE}/agents`);
  return data;
}

export async function getExternalAgent(
  agentId: string,
): Promise<ExternalAgent> {
  const { data } = await api.get<ExternalAgent>(`${BASE}/agents/${agentId}`);
  return data;
}

export async function createExternalAgent(
  dto: CreateExternalAgentDto,
): Promise<ExternalAgent> {
  const { data } = await api.post<ExternalAgent>(`${BASE}/agents`, dto);
  return data;
}

export async function updateExternalAgent(
  agentId: string,
  dto: UpdateExternalAgentDto,
): Promise<ExternalAgent> {
  const { data } = await api.patch<ExternalAgent>(
    `${BASE}/agents/${agentId}`,
    dto,
  );
  return data;
}

export async function deleteExternalAgent(agentId: string): Promise<void> {
  await api.delete(`${BASE}/agents/${agentId}`);
}

export async function createAgentApiKey(
  agentId: string,
  dto: CreateApiKeyDto,
): Promise<CreateApiKeyResponse> {
  const { data } = await api.post<CreateApiKeyResponse>(
    `${BASE}/agents/${agentId}/keys`,
    dto,
  );
  return data;
}

export async function revokeApiKey(apiKeyId: string): Promise<ExternalApiKey> {
  const { data } = await api.post<ExternalApiKey>(
    `${BASE}/keys/${apiKeyId}/revoke`,
  );
  return data;
}

export async function updateAgentPermissions(
  agentId: string,
  dto: UpdateAgentPermissionsDto,
): Promise<ExternalAgent> {
  const { data } = await api.put<ExternalAgent>(
    `${BASE}/agents/${agentId}/permissions`,
    dto,
  );
  return data;
}

export async function getExternalAccessLogs(
  query: ApiAccessLogsQuery = {},
): Promise<ApiAccessLogsResponse> {
  const params: Record<string, string | number> = {};

  if (query.agentId) params.agentId = query.agentId;
  if (query.apiKeyId) params.apiKeyId = query.apiKeyId;
  if (query.module) params.module = query.module;
  if (query.operation) params.operation = query.operation;
  if (query.statusCode !== undefined && query.statusCode !== "") {
    params.statusCode = query.statusCode;
  }
  if (query.from) params.from = query.from;
  if (query.to) params.to = query.to;
  if (query.page) params.page = query.page;
  if (query.limit) params.limit = query.limit;

  const { data } = await api.get<ApiAccessLogsResponse>(`${BASE}/logs`, {
    params,
  });
  return data;
}
