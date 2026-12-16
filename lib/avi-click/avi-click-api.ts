import type {
  ClientChoices,
  ClientResult,
  Draft,
  DraftInput,
  OrderResult,
  RedactorOptions,
} from "@/types/avi-click.types";
import { api } from "@/lib/axios";

export async function formatOrder(input: string) {
  return await api.post<OrderResult>(
    "/avi-click/orders",
    { input },
    { timeout: 60_000 },
  );
}

export async function formatClients(
  input: string,
  choices: ClientChoices = {},
) {
  return (
    await api.post<ClientResult>(
      "/avi-click/clients",
      { input, choices },
      { timeout: 60_000 },
    )
  ).data;
}

export async function getRedactorStatus() {
  return (
    await api.get<{ configured: boolean }>("/avi-click/redactor", {
      timeout: 60_000,
    })
  ).data;
}
export async function getRedactorOptions() {
  return (
    await api.get<RedactorOptions>("/avi-click/redactor/options", {
      timeout: 60_000,
    })
  ).data;
}
export async function generateDraft(input: DraftInput) {
  return (
    await api.post<Draft>("/avi-click/redactor", input, { timeout: 60_000 })
  ).data;
}
