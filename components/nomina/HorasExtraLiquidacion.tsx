import { api } from "@/lib/axios";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { toast } from "../ui/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { CheckCircle2, Clock, RefreshCw } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Badge } from "../ui/badge";
import { Checkbox } from "../ui/checkbox";
import { Input } from "../ui/input";

interface HoraExtra {
  overtimeRequestId: string;
  date: string;
  startTime: string;
  endTime: string;
  totalHours: number;
  description: string;
  liquidado: boolean;
  fechaLiquidacion: string | null;
  periodoLiquidado: string | null;
  user: {
    userId: string;
    name: string;
    documentNumber: string | null;
    position: string | null;
    area: string | null;
    legalEntity: string | null;
  };
}

interface Props {
  desde: string;
  hasta: string;
}

type Filtro = "pending" | "liquidated" | "all";

type FiltroFecha = "all" | "month" | "range";

export function HorasExtraLiquidacion({ desde, hasta }: Props) {
  const queryClient = useQueryClient();

  const [filtro, setFiltro] = useState<Filtro>("pending");
  const [seleccionados, setSeleccionados] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);
  const [pagina, setPagina] = useState(1);
  const [porPagina, setPorPagina] = useState(10);
  const [filtroFecha, setFiltroFecha] = useState<FiltroFecha>("all");
  const [mesFiltro, setMesFiltro] = useState("");
  const [fechaDesde, setFechaDesde] = useState("");
  const [fechaHasta, setFechaHasta] = useState("");

  const periodo = `${desde}_${hasta}`;

  const {
    data: registros = [],
    isLoading,
    refetch,
  } = useQuery<HoraExtra[]>({
    queryKey: ["nomina", "hora-extra-liquidacion", desde, hasta],
    queryFn: async () => {
      const { data } = await api.get("/nomina/horas-extra/liquidacion", {
        params: { desde, hasta },
        skip401Redirect: true,
      });

      return data;
    },
    enabled: !!desde && !!hasta && desde <= hasta,
  });

  const visibles = useMemo(() => {
    let resultado = registros;

    // 1. Filtrar por estado de liquidación
    if (filtro === "pending") {
      resultado = resultado.filter((r) => !r.liquidado);
    } else if (filtro === "liquidated") {
      resultado = resultado.filter(
        (r) => r.liquidado && r.periodoLiquidado === periodo,
      );
    }

    // 2. Filtrar por fecha de trabajo
    if (filtroFecha === "month" && mesFiltro) {
      resultado = resultado.filter((r) =>
        r.date.slice(0, 10).startsWith(mesFiltro),
      );
    }

    if (filtroFecha === "range") {
      resultado = resultado.filter((r) => {
        const fecha = r.date.slice(0, 10);

        if (fechaDesde && fecha < fechaDesde) return false;
        if (fechaHasta && fecha > fechaHasta) return false;

        return true;
      });
    }

    return resultado;
  }, [
    registros,
    filtro,
    periodo,
    filtroFecha,
    mesFiltro,
    fechaDesde,
    fechaHasta,
  ]);

  const totalPaginas = Math.max(1, Math.ceil(visibles.length / porPagina));

  const registrosPaginados = useMemo(() => {
    const inicio = (pagina - 1) * porPagina;
    return visibles.slice(inicio, inicio + porPagina);
  }, [visibles, pagina, porPagina]);

  const indiceIncial = visibles.length === 0 ? 0 : (pagina - 1) * porPagina + 1;

  const indiceFinal = Math.min(pagina * porPagina, visibles.length);

  useEffect(() => {
    setPagina(1);
  }, [
    filtro,
    desde,
    hasta,
    porPagina,
    filtroFecha,
    mesFiltro,
    fechaDesde,
    fechaHasta,
  ]);

  useEffect(() => {
    if (pagina > totalPaginas) {
      setPagina(totalPaginas);
    }
  }, [pagina, totalPaginas]);

  const pendientesVisibles = visibles.filter((r) => !r.liquidado);

  const todosSeleccionados =
    pendientesVisibles.length > 0 &&
    pendientesVisibles.every((r) =>
      seleccionados.includes(r.overtimeRequestId),
    );

  const totalSeleccionado = registros
    .filter((r) => seleccionados.includes(r.overtimeRequestId))
    .reduce((total, r) => total + r.totalHours, 0);

  const cambiarSeleccion = (id: string, checked: boolean) => {
    setSeleccionados((actuales) =>
      checked
        ? [...new Set([...actuales, id])]
        : actuales.filter((item) => item !== id),
    );
  };

  const seleccionarTodos = (checked: boolean) => {
    const ids = pendientesVisibles.map((r) => r.overtimeRequestId);

    setSeleccionados((actuales) =>
      checked
        ? [...new Set([...actuales, ...ids])]
        : actuales.filter((item) => !ids.includes(item)),
    );
  };

  const liquidarSeleccionados = async () => {
    if (!seleccionados.length) {
      toast({
        title: "Selecciona las horas extra",
        variant: "destructive",
      });
      return;
    }

    try {
      setGuardando(true);

      await api.patch(
        "/nomina/horas-extra/liquidar",
        {
          ids: seleccionados,
          desde,
          hasta,
        },
        { skip401Redirect: true },
      );

      setSeleccionados([]);

      await queryClient.invalidateQueries({
        queryKey: ["nomina"],
      });

      toast({
        title: "Horas extra liquidadas",
        description: `${seleccionados.length} registro(s) asignado(s) a la quincena.`,
      });
    } catch (error: any) {
      toast({
        title: "No fue posible liquidar los registros",
        description:
          error?.response?.data?.message ??
          "Verifica los registros seleccionados e intenta nuevamente.",
        variant: "destructive",
      });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <CardTitle>Liquidación de horas extra</CardTitle>
            <p className="mt-1 text-sm text-muted-foreground">
              Selecciona las horas extra que contaduría liquidará en este
              periodo.
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isLoading}
          >
            <RefreshCw className="mr-2 h-4 w-4" />
            Actualizar
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Select
            value={filtro}
            onValueChange={(value) => {
              setFiltro(value as Filtro);
              setSeleccionados([]);
            }}
          >
            <SelectTrigger className="w-full sm:w-[240px]">
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              <SelectItem value="pending">Pendientes por liquidar</SelectItem>
              <SelectItem value="liquidated">
                Liquidados en esta quincena
              </SelectItem>
              <SelectItem value="all">Todos</SelectItem>
            </SelectContent>
          </Select>

          <div className="text-sm text-muted-foreground">
            {pendientesVisibles.length} pendientes disponibles
          </div>
        </div>

        <div className="rounded-lg border p-3 space-y-3">
          <div>
            <h3 className="text-sm font-semibold">
              Buscar por fecha de trabajo
            </h3>
            <p className="text-xs text-muted-foreground">
              Filtra las horas extra según el dia en que fueron realizados
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="w-full sm:w-[240px] space-y-2">
              <label className="text-sm font-medium">Tipo de búsqueda</label>

              <Select
                value={filtroFecha}
                onValueChange={(value) => {
                  setFiltroFecha(value as FiltroFecha);
                  setPagina(1);
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>

                <SelectContent>
                  <SelectItem value="all">Todas las fechas</SelectItem>
                  <SelectItem value="month">Mes completo</SelectItem>
                  <SelectItem value="range">Rango personalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {filtroFecha === "month" && (
              <div className="w-full sm:w-[200px] space-y-2">
                <label className="text-sm font-medium">Seleccionar mes</label>
                <Input
                  type="month"
                  value={mesFiltro}
                  onChange={(e) => {
                    setMesFiltro(e.target.value);
                    setPagina(1);
                  }}
                />
              </div>
            )}

            {filtroFecha === "range" && (
              <>
                <div className="w-full space-y-2">
                  <label className="text-sm font-medium">Desde</label>

                  <Input
                    type="date"
                    value={fechaDesde}
                    max={fechaHasta || undefined}
                    onChange={(e) => {
                      setFechaDesde(e.target.value);
                      setPagina(1);
                    }}
                  />
                </div>

                <div className="w-full space-y-2">
                  <label className="text-sm font-medium">Hasta</label>

                  <Input
                    type="date"
                    value={fechaHasta}
                    min={fechaDesde || undefined}
                    onChange={(e) => {
                      setFechaHasta(e.target.value);
                      setPagina(1);
                    }}
                  />
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-3 rounded-lg border bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm">
            <strong>{seleccionados.length}</strong> seleccionados
            <span className="ml-2 text-muted-foreground">
              · {totalSeleccionado.toFixed(2)} horas
            </span>
          </div>

          <Button
            onClick={liquidarSeleccionados}
            disabled={guardando || seleccionados.length === 0}
          >
            <CheckCircle2 className="mr-2 h-4 w-4" />
            {guardando
              ? "Guardando..."
              : "Marcar seleccionados como liquidados"}
          </Button>
        </div>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-muted/50">
              <tr className="border-b">
                <th className="p-3 text-left">
                  <Checkbox
                    checked={
                      todosSeleccionados
                        ? true
                        : pendientesVisibles.some((r) =>
                              seleccionados.includes(r.overtimeRequestId),
                            )
                          ? "indeterminate"
                          : false
                    }
                    onCheckedChange={(value) =>
                      seleccionarTodos(value === true)
                    }
                    aria-label="Seleccionar todas las horas extra pendientes"
                  />
                </th>
                <th className="p-3 text-left">Colaborador</th>
                <th className="p-3 text-left">Fecha</th>
                <th className="p-3 text-left">Motivo</th>
                <th className="p-3 text-left">Horario</th>
                <th className="p-3 text-right">Horas</th>
                <th className="p-3 text-left">Estado</th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center">
                    Cargando horas extra...
                  </td>
                </tr>
              ) : visibles.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="p-8 text-center text-muted-foreground"
                  >
                    No hay horas extra para este filtro.
                  </td>
                </tr>
              ) : (
                registrosPaginados.map((registro) => (
                  <tr
                    key={registro.overtimeRequestId}
                    className="border-b last:border-0 hover:bg-muted/30"
                  >
                    <td className="p-3">
                      <Checkbox
                        checked={seleccionados.includes(
                          registro.overtimeRequestId,
                        )}
                        disabled={registro.liquidado}
                        onCheckedChange={(value) =>
                          cambiarSeleccion(
                            registro.overtimeRequestId,
                            value === true,
                          )
                        }
                      />
                    </td>

                    <td className="p-3">
                      <div className="font-medium">{registro.user.name}</div>
                      <div className="text-xs text-muted-foreground">
                        {registro.user.documentNumber ?? "Sin documento"}
                      </div>
                    </td>

                    <td className="p-3 whitespace-nowrap">
                      {new Date(
                        `${registro.date.slice(0, 10)}T00:00:00`,
                      ).toLocaleDateString("es-CO")}
                    </td>

                    <td className="p-3">{registro.description}</td>

                    <td className="p-3 whitespace-nowrap">
                      {new Date(registro.startTime).toLocaleTimeString(
                        "es-CO",
                        {
                          hour: "2-digit",
                          minute: "2-digit",
                          hour12: false,
                          timeZone: "America/Bogota",
                        },
                      )}
                      {" - "}
                      {new Date(registro.endTime).toLocaleTimeString("es-CO", {
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: false,
                        timeZone: "America/Bogota",
                      })}
                    </td>

                    <td className="p-3 text-right font-semibold">
                      {registro.totalHours.toFixed(2)} h
                    </td>

                    <td className="p-3">
                      {registro.liquidado ? (
                        <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-100">
                          Liquidado
                        </Badge>
                      ) : (
                        <Badge variant="outline">
                          <Clock className="mr-1 h-3 w-3" />
                          Pendiente
                        </Badge>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {visibles.length > 0 && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="text-sm text-muted-foreground">
              Mostrando {indiceIncial}–{indiceFinal} de {visibles.length}{" "}
              registros
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="flex items-center gap-2">
                <span className="whitespace-nowrap text-sm text-muted-foreground">
                  Registros por página
                </span>

                <Select
                  value={String(porPagina)}
                  onValueChange={(value) => {
                    setPorPagina(Number(value));
                    setPagina(1);
                  }}
                >
                  <SelectTrigger className="w-[80px]">
                    <SelectValue />
                  </SelectTrigger>

                  <SelectContent>
                    <SelectItem value="10">10</SelectItem>
                    <SelectItem value="20">20</SelectItem>
                    <SelectItem value="50">50</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setPagina((actual) => Math.max(1, actual - 1))}
                  disabled={pagina === 1}
                >
                  Anterior
                </Button>

                <span className="whitespace-nowrap text-sm">
                  Página {pagina} de {totalPaginas}
                </span>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setPagina((actual) => Math.min(totalPaginas, actual + 1))
                  }
                  disabled={pagina >= totalPaginas}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
