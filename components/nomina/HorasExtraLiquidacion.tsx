import { api } from "@/lib/axios";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { toast } from "../ui/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Button } from "../ui/button";
import { CheckCircle, CheckCircle2, Clock, RefreshCw } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Badge } from "../ui/badge";
import { Checkbox } from "../ui/checkbox";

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

export function HorasExtraLiquidacion({ desde, hasta }: Props) {
  const queryClient = useQueryClient();

  const [filtro, setFiltro] = useState<Filtro>("pending");
  const [seleccionados, setSeleccionados] = useState<string[]>([]);
  const [guardando, setGuardando] = useState(false);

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
    if (filtro === "pending") {
      return registros.filter((r) => !r.liquidado);
    }

    if (filtro === "liquidated") {
      return registros.filter(
        (r) => r.liquidado && r.periodoLiquidado === periodo,
      );
    }

    return registros;
  }, [registros, filtro, periodo]);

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
                visibles.map((registro) => (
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
      </CardContent>
    </Card>
  );
}
