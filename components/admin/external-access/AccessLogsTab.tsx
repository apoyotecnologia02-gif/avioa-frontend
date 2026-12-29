"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  RotateCcw,
} from "lucide-react";
import { getExternalAccessLogs } from "@/lib/external-access/client";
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
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import type {
  ExternalAccessCatalog,
  ExternalAgent,
} from "@/types/external-access.types";

interface AccessLogsTabProps {
  agents: ExternalAgent[];
  catalog: ExternalAccessCatalog | undefined;
}

const HTTP_STATUS_OPTIONS = [
  { value: "200", label: "200 OK" },
  { value: "201", label: "201 Created" },
  { value: "400", label: "400 Bad Request" },
  { value: "401", label: "401 Unauthorized" },
  { value: "403", label: "403 Forbidden" },
  { value: "404", label: "404 Not Found" },
  { value: "429", label: "429 Rate Limit" },
  { value: "500", label: "500 Server Error" },
];

function getStatusBadgeClass(status: number): string {
  if (status >= 200 && status < 300) {
    return "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400";
  }
  if (status === 401 || status === 403) {
    return "border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-400";
  }
  if (status === 429) {
    return "border-orange-500/30 bg-orange-500/10 text-orange-700 dark:text-orange-400";
  }
  if (status >= 400) {
    return "border-destructive/30 bg-destructive/10 text-destructive";
  }
  return "";
}

function formatDate(value: string) {
  try {
    return format(new Date(value), "dd/MM/yy HH:mm:ss", { locale: es });
  } catch {
    return value;
  }
}

export function AccessLogsTab({ agents, catalog }: AccessLogsTabProps) {
  const [agentId, setAgentId] = useState<string>("all");
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const [operationFilter, setOperationFilter] = useState<string>("");
  const [statusCode, setStatusCode] = useState<string>("all");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(50);

  const queryParams = useMemo(() => {
    const toIso = (val: string) => {
      if (!val) return undefined;
      const d = new Date(val);
      return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
    };

    return {
      agentId: agentId !== "all" ? agentId : undefined,
      module: moduleFilter !== "all" ? moduleFilter : undefined,
      operation: operationFilter.trim() || undefined,
      statusCode: statusCode !== "all" ? statusCode : undefined,
      from: toIso(fromDate),
      to: toIso(toDate),
      page,
      limit,
    };
  }, [
    agentId,
    moduleFilter,
    operationFilter,
    statusCode,
    fromDate,
    toDate,
    page,
    limit,
  ]);

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ["external-access", "logs", queryParams],
    queryFn: () => getExternalAccessLogs(queryParams),
  });

  const moduleKeys = useMemo(() => Object.keys(catalog ?? {}), [catalog]);
  const availableOperations = useMemo(() => {
    if (moduleFilter === "all" || !catalog?.[moduleFilter]) return [];
    return catalog[moduleFilter].operations;
  }, [catalog, moduleFilter]);

  const handleResetFilters = () => {
    setAgentId("all");
    setModuleFilter("all");
    setOperationFilter("");
    setStatusCode("all");
    setFromDate("");
    setToDate("");
    setPage(1);
  };

  const items = data?.items ?? [];
  const pagination = data?.pagination ?? {
    page,
    limit,
    total: 0,
    totalPages: 1,
  };

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle>Logs de actividad</CardTitle>
          <CardDescription>
            Historial de peticiones realizadas por agentes externos.
          </CardDescription>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleResetFilters}
          >
            <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
            Limpiar filtros
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
          >
            <RefreshCw
              className={`mr-1.5 h-3.5 w-3.5 ${isFetching ? "animate-spin" : ""}`}
            />
            Refrescar
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="grid gap-3 rounded-lg border bg-muted/20 p-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="space-y-1">
            <Label className="text-xs">Agente</Label>
            <Select
              value={agentId}
              onValueChange={(v) => {
                setAgentId(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Todos los agentes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los agentes</SelectItem>
                {agents.map((a) => (
                  <SelectItem key={a.agentId} value={a.agentId}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Módulo</Label>
            <Select
              value={moduleFilter}
              onValueChange={(v) => {
                setModuleFilter(v);
                setOperationFilter("");
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Todos los módulos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los módulos</SelectItem>
                {moduleKeys.map((mod) => (
                  <SelectItem key={mod} value={mod}>
                    {mod}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Operación</Label>
            {availableOperations.length > 0 ? (
              <Select
                value={operationFilter || "all"}
                onValueChange={(v) => {
                  setOperationFilter(v === "all" ? "" : v);
                  setPage(1);
                }}
              >
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  {availableOperations.map((op) => (
                    <SelectItem key={op.key} value={op.key}>
                      {op.key}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                className="h-9"
                placeholder="Ej. read"
                value={operationFilter}
                onChange={(e) => {
                  setOperationFilter(e.target.value);
                  setPage(1);
                }}
              />
            )}
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Código HTTP</Label>
            <Select
              value={statusCode}
              onValueChange={(v) => {
                setStatusCode(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {HTTP_STATUS_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Desde</Label>
            <Input
              type="datetime-local"
              className="h-9"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                setPage(1);
              }}
            />
          </div>

          <div className="space-y-1">
            <Label className="text-xs">Hasta</Label>
            <Input
              type="datetime-local"
              className="h-9"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                setPage(1);
              }}
            />
          </div>
        </div>

        {/* Error state */}
        {isError && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {(error as Error)?.message ||
                "No se pudieron cargar los logs de actividad."}
            </AlertDescription>
          </Alert>
        )}

        {/* Table */}
        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="whitespace-nowrap">Fecha</TableHead>
                <TableHead>Agente</TableHead>
                <TableHead>Key</TableHead>
                <TableHead>Método / Path</TableHead>
                <TableHead>Módulo / Operación</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Duración</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Error</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow>
                  <TableCell colSpan={9} className="h-32 text-center">
                    <div className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Cargando logs...
                    </div>
                  </TableCell>
                </TableRow>
              ) : items.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={9}
                    className="h-32 text-center text-sm text-muted-foreground"
                  >
                    No se encontraron registros con los filtros actuales.
                  </TableCell>
                </TableRow>
              ) : (
                items.map((log) => (
                  <TableRow key={log.logId}>
                    <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                      {formatDate(log.createdAt)}
                    </TableCell>
                    <TableCell className="font-medium text-xs whitespace-nowrap">
                      {log.agent?.name ?? log.agentId}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                      {log.keyPrefix || log.apiKey?.keyPrefix || "—"}
                    </TableCell>
                    <TableCell className="max-w-[260px]">
                      <div className="flex items-center gap-1.5">
                        <Badge
                          variant="outline"
                          className="font-mono text-[10px] px-1.5 py-0"
                        >
                          {log.method}
                        </Badge>
                        <span
                          className="truncate font-mono text-xs"
                          title={log.path}
                        >
                          {log.path}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-xs whitespace-nowrap">
                      {log.module ? (
                        <div className="flex flex-col">
                          <span className="font-mono font-medium">
                            {log.module}
                          </span>
                          {log.operation && (
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {log.operation}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={`font-mono text-xs ${getStatusBadgeClass(log.statusCode)}`}
                      >
                        {log.statusCode}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono text-xs whitespace-nowrap">
                      {log.durationMs} ms
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                      {log.ipAddress || "—"}
                    </TableCell>
                    <TableCell className="max-w-[220px]">
                      {log.errorMessage ? (
                        <span
                          className="block truncate text-xs text-destructive"
                          title={log.errorMessage}
                        >
                          {log.errorMessage}
                        </span>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-muted-foreground">
          <div>
            Total: <strong className="text-foreground">{pagination.total}</strong>{" "}
            registros · Página{" "}
            <strong className="text-foreground">{pagination.page}</strong> de{" "}
            <strong className="text-foreground">
              {Math.max(pagination.totalPages, 1)}
            </strong>
          </div>

          <div className="flex items-center gap-2">
            <Select
              value={String(limit)}
              onValueChange={(v) => {
                setLimit(Number(v));
                setPage(1);
              }}
            >
              <SelectTrigger className="h-8 w-[110px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="25">25 / pág.</SelectItem>
                <SelectItem value="50">50 / pág.</SelectItem>
                <SelectItem value="100">100 / pág.</SelectItem>
                <SelectItem value="200">200 / pág.</SelectItem>
              </SelectContent>
            </Select>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={pagination.page <= 1 || isFetching}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              <ChevronLeft className="h-4 w-4" />
              Anterior
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={
                pagination.page >= Math.max(pagination.totalPages, 1) ||
                isFetching
              }
              onClick={() => setPage((p) => p + 1)}
            >
              Siguiente
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
