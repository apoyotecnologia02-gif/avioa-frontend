"use client";

import { useEffect, useMemo, useState } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  Ban,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type {
  CreateApiKeyDto,
  ExternalAccessCatalog,
  ExternalAgent,
  ExternalApiKey,
} from "@/types/external-access.types";

interface AgentDetailPanelProps {
  agent: ExternalAgent;
  catalog: ExternalAccessCatalog | undefined;
  isCatalogLoading: boolean;
  onEditAgent: (agent: ExternalAgent) => void;
  onDeleteAgent: (agentId: string) => Promise<void>;
  isDeletingAgent: boolean;
  onCreateKey: (agentId: string, dto: CreateApiKeyDto) => Promise<void>;
  isCreatingKey: boolean;
  onRevokeKey: (apiKeyId: string) => Promise<void>;
  revokingKeyId: string | null;
  onSavePermissions: (
    agentId: string,
    permissions: Array<{ module: string; operations: string[] }>,
  ) => Promise<void>;
  isSavingPermissions: boolean;
}

function getKeyStatus(key: ExternalApiKey): {
  label: string;
  variant: "default" | "secondary" | "destructive" | "outline";
} {
  if (!key.isActive || key.revokedAt) {
    return { label: "Revocada", variant: "destructive" };
  }
  if (key.expiresAt && new Date(key.expiresAt).getTime() <= Date.now()) {
    return { label: "Expirada", variant: "secondary" };
  }
  return { label: "Activa", variant: "default" };
}

function formatDate(value?: string | null) {
  if (!value) return "—";
  try {
    return format(new Date(value), "dd MMM yyyy, HH:mm", { locale: es });
  } catch {
    return value;
  }
}

export function AgentDetailPanel({
  agent,
  catalog,
  isCatalogLoading,
  onEditAgent,
  onDeleteAgent,
  isDeletingAgent,
  onCreateKey,
  isCreatingKey,
  onRevokeKey,
  revokingKeyId,
  onSavePermissions,
  isSavingPermissions,
}: AgentDetailPanelProps) {
  // Create Key dialog state
  const [keyDialogOpen, setKeyDialogOpen] = useState(false);
  const [keyName, setKeyName] = useState("");
  const [keyExpiresAt, setKeyExpiresAt] = useState("");
  const [keyFormError, setKeyFormError] = useState<string | null>(null);

  // Permissions local state: moduleKey -> Set of selected operations
  const [permsMap, setPermsMap] = useState<Record<string, Set<string>>>({});

  // Sync permissions map when agent or catalog changes
  useEffect(() => {
    const next: Record<string, Set<string>> = {};
    for (const perm of agent.permissions ?? []) {
      next[perm.module] = new Set(perm.operations ?? []);
    }
    setPermsMap(next);
  }, [agent]);

  const isPermissionsDirty = useMemo(() => {
    const initial: Record<string, Set<string>> = {};
    for (const perm of agent.permissions ?? []) {
      if (perm.operations?.length) {
        initial[perm.module] = new Set(perm.operations);
      }
    }

    const currentKeys = Object.keys(permsMap).filter(
      (k) => permsMap[k]?.size > 0,
    );
    const initialKeys = Object.keys(initial);

    if (currentKeys.length !== initialKeys.length) return true;

    for (const mod of currentKeys) {
      const a = permsMap[mod];
      const b = initial[mod];
      if (!b || a.size !== b.size) return true;
      for (const op of a) {
        if (!b.has(op)) return true;
      }
    }
    return false;
  }, [agent.permissions, permsMap]);

  const handleToggleOperation = (
    moduleKey: string,
    opKey: string,
    checked: boolean,
  ) => {
    setPermsMap((prev) => {
      const current = new Set(prev[moduleKey] ?? []);
      if (opKey === "*") {
        if (checked) {
          return { ...prev, [moduleKey]: new Set(["*"]) };
        } else {
          current.delete("*");
          return { ...prev, [moduleKey]: current };
        }
      }

      if (checked) {
        current.add(opKey);
      } else {
        current.delete(opKey);
      }
      return { ...prev, [moduleKey]: current };
    });
  };

  const handleSavePermissionsClick = async () => {
    const payload = Object.entries(permsMap)
      .filter(([, ops]) => ops.size > 0)
      .map(([module, ops]) => ({
        module,
        operations: Array.from(ops),
      }));

    await onSavePermissions(agent.agentId, payload);
  };

  const handleResetPermissions = () => {
    const next: Record<string, Set<string>> = {};
    for (const perm of agent.permissions ?? []) {
      next[perm.module] = new Set(perm.operations ?? []);
    }
    setPermsMap(next);
  };

  const handleCreateKeySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = keyName.trim();
    if (trimmed.length < 2) {
      setKeyFormError("El nombre debe tener al menos 2 caracteres");
      return;
    }

    const dto: CreateApiKeyDto = { name: trimmed };
    if (keyExpiresAt) {
      const parsed = new Date(keyExpiresAt);
      if (Number.isNaN(parsed.getTime())) {
        setKeyFormError("Fecha de expiración inválida");
        return;
      }
      dto.expiresAt = parsed.toISOString();
    }

    setKeyFormError(null);
    await onCreateKey(agent.agentId, dto);
    setKeyDialogOpen(false);
    setKeyName("");
    setKeyExpiresAt("");
  };

  const catalogEntries = useMemo(
    () => Object.entries(catalog ?? {}),
    [catalog],
  );

  return (
    <div className="space-y-6">
      {/* Agent Summary Header */}
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-xl">{agent.name}</CardTitle>
              <Badge variant={agent.isActive ? "default" : "secondary"}>
                {agent.isActive ? "Activo" : "Inactivo"}
              </Badge>
            </div>
            <CardDescription>
              {agent.description || "Sin descripción"}
            </CardDescription>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-2 text-xs text-muted-foreground">
              <span>
                Límite:{" "}
                <strong className="text-foreground">
                  {agent.rateLimitPerMin} req/min
                </strong>
              </span>
              <span>
                Peticiones totales:{" "}
                <strong className="text-foreground">
                  {agent._count?.accessLogs ?? 0}
                </strong>
              </span>
              <span>
                IPs permitidas:{" "}
                <strong className="text-foreground">
                  {agent.allowedIps?.length
                    ? agent.allowedIps.join(", ")
                    : "Cualquiera"}
                </strong>
              </span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onEditAgent(agent)}
            >
              <Pencil className="mr-1.5 h-3.5 w-3.5" />
              Editar
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="outline"
                  size="sm"
                  className="text-destructive hover:text-destructive"
                  disabled={isDeletingAgent}
                >
                  {isDeletingAgent ? (
                    <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="mr-1.5 h-3.5 w-3.5" />
                  )}
                  Eliminar
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>¿Eliminar agente?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Se eliminará permanentemente el agente{" "}
                    <strong>{agent.name}</strong> junto con sus API Keys y
                    permisos configurados. Esta acción no se puede deshacer.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                  <AlertDialogAction
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    onClick={() => onDeleteAgent(agent.agentId)}
                  >
                    Eliminar agente
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </CardHeader>
      </Card>

      {/* API Keys Section */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <KeyRound className="h-4 w-4 text-primary" />
              API Keys
            </CardTitle>
            <CardDescription>
              Claves de autenticación asociadas a este agente.
            </CardDescription>
          </div>
          <Button
            size="sm"
            onClick={() => {
              setKeyName("");
              setKeyExpiresAt("");
              setKeyFormError(null);
              setKeyDialogOpen(true);
            }}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Generar nueva Key
          </Button>
        </CardHeader>

        <CardContent>
          {agent.apiKeys && agent.apiKeys.length > 0 ? (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Nombre</TableHead>
                    <TableHead>Prefijo</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead>Último uso</TableHead>
                    <TableHead>Expira</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {agent.apiKeys.map((key) => {
                    const status = getKeyStatus(key);
                    const isRevoked = !key.isActive || Boolean(key.revokedAt);
                    return (
                      <TableRow key={key.apiKeyId}>
                        <TableCell className="font-medium">
                          {key.name}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {key.keyPrefix}...
                        </TableCell>
                        <TableCell>
                          <Badge variant={status.variant}>{status.label}</Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDate(key.lastUsedAt)}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {key.expiresAt ? formatDate(key.expiresAt) : "Sin expiración"}
                        </TableCell>
                        <TableCell className="text-right">
                          {!isRevoked ? (
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-destructive hover:text-destructive"
                                  disabled={revokingKeyId === key.apiKeyId}
                                >
                                  {revokingKeyId === key.apiKeyId ? (
                                    <Loader2 className="mr-1 h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Ban className="mr-1 h-3.5 w-3.5" />
                                  )}
                                  Revocar
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    ¿Revocar API Key?
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    La clave <strong>{key.name}</strong> (
                                    <code className="font-mono">
                                      {key.keyPrefix}
                                    </code>
                                    ) dejará de funcionar inmediatamente. Esta
                                    acción no es reversible.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                  <AlertDialogAction
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    onClick={() => onRevokeKey(key.apiKeyId)}
                                  >
                                    Revocar Key
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              —
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
              Este agente aún no tiene API Keys. Genera una para comenzar a
              autenticar peticiones.
            </div>
          )}
        </CardContent>
      </Card>

      {/* Permissions Section */}
      <Card>
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Permisos por módulo y operación
            </CardTitle>
            <CardDescription>
              Selecciona las operaciones permitidas para este agente según el
              catálogo del backend.
            </CardDescription>
          </div>

          <div className="flex items-center gap-2">
            {isPermissionsDirty && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResetPermissions}
                disabled={isSavingPermissions}
              >
                Descartar
              </Button>
            )}
            <Button
              type="button"
              size="sm"
              disabled={!isPermissionsDirty || isSavingPermissions}
              onClick={handleSavePermissionsClick}
            >
              {isSavingPermissions ? (
                <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
              ) : (
                <Save className="mr-1.5 h-3.5 w-3.5" />
              )}
              Guardar permisos
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          {isCatalogLoading ? (
            <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Cargando catálogo de módulos y operaciones...
            </div>
          ) : catalogEntries.length === 0 ? (
            <div className="rounded-md border border-dashed p-6 text-center text-sm text-muted-foreground">
              No hay módulos disponibles en el catálogo.
            </div>
          ) : (
            <div className="space-y-4">
              {catalogEntries.map(([moduleKey, mod]) => {
                const selectedOps = permsMap[moduleKey] ?? new Set<string>();
                const hasWildcard = selectedOps.has("*");
                const wildcardOp = mod.operations.find((op) => op.key === "*");
                const otherOps = mod.operations.filter((op) => op.key !== "*");

                return (
                  <div
                    key={moduleKey}
                    className="rounded-lg border p-4 space-y-3"
                  >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-semibold">
                            {moduleKey}
                          </span>
                          {hasWildcard ? (
                            <Badge variant="default">Acceso total (*)</Badge>
                          ) : selectedOps.size > 0 ? (
                            <Badge variant="secondary">
                              {selectedOps.size}{" "}
                              {selectedOps.size === 1
                                ? "operación"
                                : "operaciones"}
                            </Badge>
                          ) : (
                            <Badge variant="outline">Sin acceso</Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {mod.description}
                        </p>
                      </div>

                      {wildcardOp && (
                        <label className="flex cursor-pointer items-center gap-2 rounded-md border bg-muted/40 px-3 py-1.5 text-xs font-medium">
                          <Checkbox
                            checked={hasWildcard}
                            onCheckedChange={(checked) =>
                              handleToggleOperation(
                                moduleKey,
                                "*",
                                checked === true,
                              )
                            }
                          />
                          <span>Acceso total (*)</span>
                        </label>
                      )}
                    </div>

                    <Separator />

                    <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                      {otherOps.map((op) => {
                        const checked = hasWildcard || selectedOps.has(op.key);
                        return (
                          <label
                            key={op.key}
                            className={cn(
                              "flex cursor-pointer items-start gap-2.5 rounded-md border p-2.5 transition-colors",
                              checked
                                ? "border-primary/40 bg-primary/5"
                                : "hover:bg-muted/40",
                              hasWildcard && "cursor-not-allowed opacity-70",
                            )}
                          >
                            <Checkbox
                              checked={checked}
                              disabled={hasWildcard}
                              onCheckedChange={(value) =>
                                handleToggleOperation(
                                  moduleKey,
                                  op.key,
                                  value === true,
                                )
                              }
                              className="mt-0.5"
                            />
                            <div className="min-w-0">
                              <div className="font-mono text-xs font-medium text-foreground truncate">
                                {op.key}
                              </div>
                              {op.description && (
                                <div className="text-[11px] text-muted-foreground leading-snug">
                                  {op.description}
                                </div>
                              )}
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Generate New API Key Dialog */}
      <Dialog open={keyDialogOpen} onOpenChange={setKeyDialogOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Generar nueva API Key</DialogTitle>
            <DialogDescription>
              Emite una nueva clave para <strong>{agent.name}</strong>.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateKeySubmit} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label htmlFor="new-key-name">Nombre de la clave *</Label>
              <Input
                id="new-key-name"
                placeholder="Ej. Producción N8N"
                value={keyName}
                onChange={(e) => {
                  setKeyName(e.target.value);
                  if (keyFormError) setKeyFormError(null);
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="new-key-expires">
                Fecha de expiración (opcional)
              </Label>
              <Input
                id="new-key-expires"
                type="datetime-local"
                value={keyExpiresAt}
                onChange={(e) => setKeyExpiresAt(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">
                Déjalo vacío si la clave no debe expirar automáticamente.
              </p>
            </div>

            {keyFormError && (
              <p className="text-xs text-destructive">{keyFormError}</p>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setKeyDialogOpen(false)}
                disabled={isCreatingKey}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isCreatingKey}>
                {isCreatingKey && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Generar clave
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
