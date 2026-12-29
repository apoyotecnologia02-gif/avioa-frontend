"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertCircle,
  Bot,
  KeyRound,
  Loader2,
  Plus,
  Search,
  Shield,
} from "lucide-react";
import {
  createAgentApiKey,
  createExternalAgent,
  deleteExternalAgent,
  getExternalAccessCatalog,
  listExternalAgents,
  revokeApiKey,
  updateAgentPermissions,
  updateExternalAgent,
} from "@/lib/external-access/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type {
  CreateApiKeyDto,
  CreateApiKeyResponse,
  CreateExternalAgentDto,
  ExternalAgent,
  UpdateExternalAgentDto,
} from "@/types/external-access.types";
import { AgentFormDialog } from "./AgentFormDialog";
import { AgentDetailPanel } from "./AgentDetailPanel";
import { RawKeyModal } from "./RawKeyModal";
import { AccessLogsTab } from "./AccessLogsTab";

function countActiveKeys(agent: ExternalAgent): number {
  const now = Date.now();
  return (agent.apiKeys ?? []).filter((k) => {
    if (!k.isActive || k.revokedAt) return false;
    if (k.expiresAt && new Date(k.expiresAt).getTime() <= now) return false;
    return true;
  }).length;
}

export function ExternalAccessView() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<string>("agents");
  const [search, setSearch] = useState("");
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);

  // Agent create/edit modal
  const [agentFormOpen, setAgentFormOpen] = useState(false);
  const [editingAgent, setEditingAgent] = useState<ExternalAgent | null>(null);

  // Raw key modal (one-time display)
  const [rawKeyData, setRawKeyData] = useState<CreateApiKeyResponse | null>(
    null,
  );
  const [rawKeyOpen, setRawKeyOpen] = useState(false);
  const [revokingKeyId, setRevokingKeyId] = useState<string | null>(null);

  const agentsQuery = useQuery({
    queryKey: ["external-access", "agents"],
    queryFn: listExternalAgents,
  });

  const catalogQuery = useQuery({
    queryKey: ["external-access", "catalog"],
    queryFn: getExternalAccessCatalog,
  });

  const agents = agentsQuery.data ?? [];

  const filteredAgents = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return agents;
    return agents.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        (a.description ?? "").toLowerCase().includes(q),
    );
  }, [agents, search]);

  // Keep selectedAgentId valid
  useEffect(() => {
    if (agents.length === 0) {
      setSelectedAgentId(null);
      return;
    }
    if (!selectedAgentId || !agents.some((a) => a.agentId === selectedAgentId)) {
      setSelectedAgentId(agents[0].agentId);
    }
  }, [agents, selectedAgentId]);

  const selectedAgent = useMemo(
    () => agents.find((a) => a.agentId === selectedAgentId) ?? null,
    [agents, selectedAgentId],
  );

  const invalidateAgents = () =>
    queryClient.invalidateQueries({ queryKey: ["external-access", "agents"] });

  const createAgentMutation = useMutation({
    mutationFn: (dto: CreateExternalAgentDto) => createExternalAgent(dto),
    onSuccess: async (created) => {
      await invalidateAgents();
      setSelectedAgentId(created.agentId);
      setAgentFormOpen(false);
      toast({
        title: "Agente creado",
        description: `El agente "${created.name}" fue creado correctamente.`,
      });
    },
    onError: (err: Error) => {
      toast({
        title: "Error al crear agente",
        description: err.message || "No se pudo crear el agente.",
        variant: "destructive",
      });
    },
  });

  const updateAgentMutation = useMutation({
    mutationFn: ({
      agentId,
      dto,
    }: {
      agentId: string;
      dto: UpdateExternalAgentDto;
    }) => updateExternalAgent(agentId, dto),
    onSuccess: async (updated) => {
      await invalidateAgents();
      setAgentFormOpen(false);
      setEditingAgent(null);
      toast({
        title: "Agente actualizado",
        description: `Se guardaron los cambios de "${updated.name}".`,
      });
    },
    onError: (err: Error) => {
      toast({
        title: "Error al actualizar agente",
        description: err.message || "No se pudo actualizar el agente.",
        variant: "destructive",
      });
    },
  });

  const deleteAgentMutation = useMutation({
    mutationFn: (agentId: string) => deleteExternalAgent(agentId),
    onSuccess: async () => {
      await invalidateAgents();
      toast({
        title: "Agente eliminado",
        description: "El agente externo fue eliminado.",
      });
    },
    onError: (err: Error) => {
      toast({
        title: "Error al eliminar agente",
        description: err.message || "No se pudo eliminar el agente.",
        variant: "destructive",
      });
    },
  });

  const createKeyMutation = useMutation({
    mutationFn: ({ agentId, dto }: { agentId: string; dto: CreateApiKeyDto }) =>
      createAgentApiKey(agentId, dto),
    onSuccess: async (res) => {
      await invalidateAgents();
      setRawKeyData(res);
      setRawKeyOpen(true);
      toast({
        title: "API Key generada",
        description: "Copia la clave ahora; no volverá a mostrarse.",
      });
    },
    onError: (err: Error) => {
      toast({
        title: "Error al generar API Key",
        description: err.message || "No se pudo generar la clave.",
        variant: "destructive",
      });
    },
  });

  const revokeKeyMutation = useMutation({
    mutationFn: (apiKeyId: string) => revokeApiKey(apiKeyId),
    onSuccess: async () => {
      await invalidateAgents();
      toast({
        title: "API Key revocada",
        description: "La clave ha sido revocada y ya no podrá autenticarse.",
      });
    },
    onError: (err: Error) => {
      toast({
        title: "Error al revocar API Key",
        description: err.message || "No se pudo revocar la clave.",
        variant: "destructive",
      });
    },
    onSettled: () => setRevokingKeyId(null),
  });

  const savePermissionsMutation = useMutation({
    mutationFn: ({
      agentId,
      permissions,
    }: {
      agentId: string;
      permissions: Array<{ module: string; operations: string[] }>;
    }) => updateAgentPermissions(agentId, { permissions }),
    onSuccess: async () => {
      await invalidateAgents();
      toast({
        title: "Permisos actualizados",
        description: "Los permisos del agente fueron guardados.",
      });
    },
    onError: (err: Error) => {
      toast({
        title: "Error al guardar permisos",
        description: err.message || "No se pudieron actualizar los permisos.",
        variant: "destructive",
      });
    },
  });

  const handleAgentFormSubmit = async (
    payload: CreateExternalAgentDto | UpdateExternalAgentDto,
  ) => {
    if (editingAgent) {
      await updateAgentMutation.mutateAsync({
        agentId: editingAgent.agentId,
        dto: payload as UpdateExternalAgentDto,
      });
    } else {
      await createAgentMutation.mutateAsync(payload as CreateExternalAgentDto);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold tracking-tight flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Agentes Externos y API Keys
          </h2>
          <p className="text-sm text-muted-foreground">
            Administra integraciones externas, sus API Keys, permisos por
            operación y logs de actividad.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingAgent(null);
            setAgentFormOpen(true);
          }}
        >
          <Plus className="mr-1.5 h-4 w-4" />
          Nuevo agente
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="agents" className="gap-1.5">
            <Bot className="h-4 w-4" />
            Agentes y Accesos
          </TabsTrigger>
          <TabsTrigger value="logs" className="gap-1.5">
            <Activity className="h-4 w-4" />
            Logs de Actividad
          </TabsTrigger>
        </TabsList>

        <TabsContent value="agents" className="mt-4 space-y-4">
          {agentsQuery.isError && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {(agentsQuery.error as Error)?.message ||
                  "No se pudieron cargar los agentes externos."}
              </AlertDescription>
            </Alert>
          )}

          {agentsQuery.isLoading ? (
            <Card>
              <CardContent className="flex items-center justify-center gap-2 py-12 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Cargando agentes externos...
              </CardContent>
            </Card>
          ) : agents.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center justify-center gap-3 py-12 text-center">
                <Bot className="h-10 w-10 text-muted-foreground/60" />
                <div>
                  <p className="font-medium">No hay agentes externos creados</p>
                  <p className="text-sm text-muted-foreground">
                    Crea el primer agente para generar API Keys y otorgar acceso
                    a los módulos.
                  </p>
                </div>
                <Button
                  onClick={() => {
                    setEditingAgent(null);
                    setAgentFormOpen(true);
                  }}
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Crear primer agente
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Master list */}
              <div className="space-y-3 lg:col-span-4">
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="text-base">
                      Agentes ({agents.length})
                    </CardTitle>
                    <CardDescription>
                      Selecciona un agente para gestionar sus claves y permisos.
                    </CardDescription>
                    <div className="relative pt-2">
                      <Search className="absolute left-2.5 top-4.5 h-4 w-4 text-muted-foreground" />
                      <Input
                        placeholder="Buscar agente..."
                        className="pl-8"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                      />
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 max-h-[650px] overflow-y-auto">
                    {filteredAgents.length === 0 ? (
                      <p className="py-6 text-center text-sm text-muted-foreground">
                        Sin resultados para &quot;{search}&quot;
                      </p>
                    ) : (
                      filteredAgents.map((agent) => {
                        const activeKeys = countActiveKeys(agent);
                        const totalRequests = agent._count?.accessLogs ?? 0;
                        const isSelected = agent.agentId === selectedAgentId;

                        return (
                          <button
                            key={agent.agentId}
                            type="button"
                            onClick={() => setSelectedAgentId(agent.agentId)}
                            className={cn(
                              "w-full rounded-lg border p-3 text-left transition-colors",
                              isSelected
                                ? "border-primary bg-primary/5 ring-1 ring-primary/30"
                                : "hover:bg-muted/50",
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="font-medium text-sm truncate">
                                {agent.name}
                              </span>
                              <Badge
                                variant={
                                  agent.isActive ? "default" : "secondary"
                                }
                                className="shrink-0 text-[10px]"
                              >
                                {agent.isActive ? "Activo" : "Inactivo"}
                              </Badge>
                            </div>

                            {agent.description && (
                              <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                                {agent.description}
                              </p>
                            )}

                            <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
                              <span className="inline-flex items-center gap-1">
                                <KeyRound className="h-3 w-3" />
                                {activeKeys}{" "}
                                {activeKeys === 1 ? "key activa" : "keys activas"}
                              </span>
                              <span>{agent.rateLimitPerMin} req/min</span>
                              <span>
                                {agent.allowedIps?.length
                                  ? `${agent.allowedIps.length} IP(s)`
                                  : "Cualquier IP"}
                              </span>
                              <span>{totalRequests} reqs</span>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Detail panel */}
              <div className="lg:col-span-8">
                {selectedAgent ? (
                  <AgentDetailPanel
                    agent={selectedAgent}
                    catalog={catalogQuery.data}
                    isCatalogLoading={catalogQuery.isLoading}
                    onEditAgent={(a) => {
                      setEditingAgent(a);
                      setAgentFormOpen(true);
                    }}
                    onDeleteAgent={async (id) => {
                      await deleteAgentMutation.mutateAsync(id);
                    }}
                    isDeletingAgent={deleteAgentMutation.isPending}
                    onCreateKey={async (id, dto) => {
                      await createKeyMutation.mutateAsync({
                        agentId: id,
                        dto,
                      });
                    }}
                    isCreatingKey={createKeyMutation.isPending}
                    onRevokeKey={async (keyId) => {
                      setRevokingKeyId(keyId);
                      await revokeKeyMutation.mutateAsync(keyId);
                    }}
                    revokingKeyId={revokingKeyId}
                    onSavePermissions={async (id, permissions) => {
                      await savePermissionsMutation.mutateAsync({
                        agentId: id,
                        permissions,
                      });
                    }}
                    isSavingPermissions={savePermissionsMutation.isPending}
                  />
                ) : (
                  <Card>
                    <CardContent className="py-12 text-center text-sm text-muted-foreground">
                      Selecciona un agente de la lista para ver sus detalles.
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="logs" className="mt-4">
          <AccessLogsTab agents={agents} catalog={catalogQuery.data} />
        </TabsContent>
      </Tabs>

      <AgentFormDialog
        open={agentFormOpen}
        onOpenChange={(open) => {
          setAgentFormOpen(open);
          if (!open) setEditingAgent(null);
        }}
        agent={editingAgent}
        isSubmitting={
          createAgentMutation.isPending || updateAgentMutation.isPending
        }
        onSubmit={handleAgentFormSubmit}
      />

      <RawKeyModal
        open={rawKeyOpen}
        onOpenChange={setRawKeyOpen}
        keyData={rawKeyData}
      />
    </div>
  );
}
