"use client";

import { Fragment, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock, Search, Users } from "lucide-react";
import { api } from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";

type Turno = {
  entryId: string; date: string; horas: number; isSunday: boolean; isHoliday: boolean;
  horasProgramadas: number; confirmado: boolean; estadoMalla: "DRAFT" | "PUBLISHED" | "CLOSED";
  inicio: string | null; fin: string | null;
  liquidado: boolean; periodoLiquidado: string | null; conflictos: string[]; bloqueadoPorAusencia: boolean;
};
type Row = {
  user: { userId: string; name: string; documentNumber: string | null; area: string | null; legalEntity: string | null };
  horasProgramadas: number; horasTrabajadas: number; horasDominicalesFestivas: number;
  domingos: string[]; festivos: string[]; turnos: Turno[];
  novedades: { id: string; tipo: string; inicio: string; fin: string; cantidad: number; unidad: string; liquidado?: boolean }[];
};
type Props = { desde: string; hasta: string; userId?: string };
const PAGE_SIZE = 12;
const number = (n: number) => new Intl.NumberFormat("es-CO", { maximumFractionDigits: 2 }).format(n);
const date = (d: string) => new Intl.DateTimeFormat("es-CO", {
  day: "2-digit", month: "short", year: "numeric", timeZone: "UTC",
}).format(new Date(d.slice(0, 10) + "T00:00:00Z"));
const eligible = (t: Turno) => t.confirmado && t.horas > 0 && (t.isSunday || t.isHoliday) && !t.liquidado && !t.bloqueadoPorAusencia;
const kind = (t: Turno) => t.isSunday && t.isHoliday ? "Domingo y festivo" : t.isSunday ? "Domingo" : t.isHoliday ? "Festivo" : "Ordinario";

export function MallasNomina({ desde, hasta, userId }: Props) {
  const client = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<string[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const filters = { desde, hasta, ...(userId && { userId }) };
  const query = useQuery<Row[]>({
    queryKey: ["nomina", "mallas", filters],
    queryFn: async () => (await api.get("/nomina/mallas/liquidacion", { params: filters, skip401Redirect: true })).data,
    enabled: !!desde && !!hasta && desde <= hasta,
    refetchInterval: 30000,
    refetchOnWindowFocus: true,
  });
  const rows = query.data ?? [];
  const totals = useMemo(() => rows.reduce((a, r) => {
    a.programadas += r.horasProgramadas; a.trabajadas += r.horasTrabajadas;
    a.recargo += r.horasDominicalesFestivas; a.domingos += r.domingos.length; a.festivos += r.festivos.length;
    a.pendientes += r.turnos.filter(eligible).length;
    a.bloqueados += r.turnos.filter(t => (t.isSunday || t.isHoliday) && !t.liquidado && t.bloqueadoPorAusencia).length;
    return a;
  }, { programadas: 0, trabajadas: 0, recargo: 0, domingos: 0, festivos: 0, pendientes: 0, bloqueados: 0 }), [rows]);
  const filtered = rows.filter(r => [r.user.name, r.user.documentNumber, r.user.area, r.user.legalEntity]
    .some(v => v?.toLocaleLowerCase("es-CO").includes(search.trim().toLocaleLowerCase("es-CO"))));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pages - 1);
  const visible = filtered.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
  const selectedRows = rows.flatMap(r => r.turnos.filter(t => eligible(t) && selected.includes(t.entryId)).map(t => ({ ...t, name: r.user.name })));
  const selectedHours = selectedRows.reduce((n, t) => n + t.horas, 0);
  function toggle(id: string) {
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
    setMessage(""); setError("");
  }
  function toggleExpanded(id: string) {
    setExpanded(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  }
  async function liquidar() {
    if (!selectedRows.length) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await api.patch("/nomina/mallas/liquidar", { ...filters, ids: selectedRows.map(t => t.entryId) });
      setSelected([]); setReview(false);
      setMessage("Los recargos seleccionados se marcaron como liquidados.");
      await client.invalidateQueries({ queryKey: ["nomina", "mallas"] });
    } catch (e) {
      setError(e instanceof Error ? e.message : "No fue posible liquidar los recargos.");
      await query.refetch();
    } finally { setBusy(false); }
  }
  const cards = [
    { label: "Colaboradores", value: number(rows.length), icon: Users },
    { label: "Horas confirmadas", value: number(totals.trabajadas) + " h", icon: Clock },
    { label: "Domingos confirmados", value: number(totals.domingos), icon: CalendarDays },
    { label: "Festivos confirmados", value: number(totals.festivos), icon: CalendarDays },
  ];
  return <section id="turnos-mallas" aria-labelledby="titulo-mallas" className="space-y-4 rounded-xl border bg-card p-4 shadow-sm md:p-5">
    <div className="flex flex-wrap items-start justify-between gap-2">
      <div><p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Control del periodo</p>
        <h2 id="titulo-mallas" className="text-xl font-semibold">Turnos y recargos de mallas</h2>
        <p className="mt-1 text-sm text-muted-foreground">Los turnos se confirman con sus horas netas al guardar y aparecen para el periodo seleccionado, incluso en mallas abiertas.</p></div>
      <span className="rounded-full border bg-muted px-3 py-1 text-xs">{desde && hasta ? `${date(desde)} – ${date(hasta)}` : "Selecciona un periodo"}</span>
    </div>
    {(!desde || !hasta || desde > hasta) ? <p className="text-sm text-muted-foreground">Selecciona un periodo válido en los filtros de nómina.</p>
      : query.isLoading ? <p role="status" className="text-sm text-muted-foreground">Cargando mallas…</p>
      : query.isError ? <div role="alert" className="rounded border border-red-300 p-3 text-sm text-red-700">
          No se pudieron consultar las mallas. <button className="underline" onClick={() => void query.refetch()}>Reintentar</button></div>
      : <>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
          {cards.map(({ label, value, icon: Icon }) => <div key={label} className="rounded-lg border bg-background p-3">
            <div className="flex items-center gap-2 text-xs text-muted-foreground"><Icon aria-hidden="true" className="h-4 w-4" />{label}</div>
            <p className="mt-1 text-xl font-semibold tabular-nums">{value}</p>
          </div>)}
        </div>
        <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <span>Horas programadas <b>{number(totals.programadas)} h</b></span>
          <span>Horas confirmadas domingo/festivo <b>{number(totals.recargo)} h</b></span>
          <span className="text-muted-foreground">Recargos pendientes <b className="text-foreground">{totals.pendientes}</b></span>
          {totals.bloqueados > 0 && <span className="text-amber-700">Bloqueados por ausencia <b>{totals.bloqueados}</b></span>}
        </div>
        {message && <p role="status" className="text-sm text-emerald-700">{message}</p>}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
        {!rows.length ? <p className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">No hay turnos guardados para los filtros seleccionados.</p> : <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="relative w-full max-w-sm">
              <Search aria-hidden="true" className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <span className="sr-only">Buscar en mallas</span>
              <Input className="pl-9" placeholder="Buscar nombre, documento o área" value={search} onChange={e => { setSearch(e.target.value); setPage(0); }} />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" disabled={busy || !filtered.some(r => r.turnos.some(eligible))} onClick={() => {
                setSelected(prev => [...new Set([...prev, ...filtered.flatMap(r => r.turnos.filter(eligible).map(t => t.entryId))])]);
                setMessage(""); setError("");
              }}>Seleccionar pendientes filtrados</Button>
              <Button variant="outline" disabled={!selectedRows.length || busy} onClick={() => setReview(!review)}>
                {review ? "Ocultar revisión" : `Revisar selección (${selectedRows.length})`}
              </Button>
            </div>
          </div>
          {review && selectedRows.length > 0 && <div className="space-y-3 rounded-lg border bg-muted/40 p-4">
            <h3 className="font-semibold">Revisar antes de liquidar</h3>
            <p className="text-sm">{selectedRows.length} turnos · {number(selectedHours)} h · {date(desde)} – {date(hasta)}</p>
            <ul className="max-h-48 space-y-1 overflow-auto text-sm">
              {selectedRows.map(t => <li key={t.entryId}>{t.name} · {date(t.date)} · {kind(t)} · {number(t.horas)} h</li>)}
            </ul>
            <div className="flex flex-wrap gap-2">
              <Button disabled={busy} onClick={() => void liquidar()}>{busy ? "Liquidando…" : "Confirmar liquidación"}</Button>
              <Button variant="ghost" disabled={busy} onClick={() => { setSelected([]); setReview(false); }}>Limpiar selección</Button>
            </div>
          </div>}
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full min-w-[760px] text-left text-sm">
              <caption className="sr-only">Resumen de turnos del periodo por colaborador</caption>
              <thead className="bg-muted/60 text-xs text-muted-foreground"><tr>
                {["Colaborador", "Programadas", "Trabajadas", "Domingos", "Festivos", "Pendientes", "Detalle"].map(h =>
                  <th key={h} scope="col" className="px-3 py-3 font-semibold">{h}</th>)}
              </tr></thead>
              <tbody>{visible.map(r => {
                const open = expanded.includes(r.user.userId);
                const pending = r.turnos.filter(eligible).length;
                const blocked = r.turnos.filter(t => (t.isSunday || t.isHoliday) && !t.liquidado && t.bloqueadoPorAusencia).length;
                return <Fragment key={r.user.userId}>
                  <tr className="border-t">
                    <th scope="row" className="px-3 py-3 font-medium"><span className="block">{r.user.name}</span>
                      <span className="block text-xs font-normal text-muted-foreground">{r.user.documentNumber ?? "Sin documento"} · {r.user.area ?? "Sin área"}</span>
                      {r.user.legalEntity && <span className="block text-xs font-normal text-muted-foreground">{r.user.legalEntity}</span>}</th>
                    <td className="px-3 py-3 tabular-nums">{number(r.horasProgramadas)} h</td>
                    <td className="px-3 py-3 font-medium tabular-nums">{number(r.horasTrabajadas)} h</td>
                    <td className="px-3 py-3">{r.domingos.length}</td><td className="px-3 py-3">{r.festivos.length}</td>
                    <td className="px-3 py-3">{pending ? <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-900">{pending} pendientes</span> : <span className="text-xs text-muted-foreground">Sin pendientes</span>}
                      {blocked > 0 && <span className="mt-1 block text-xs text-amber-700">{blocked} bloqueados</span>}</td>
                    <td className="px-3 py-3"><Button size="sm" variant="ghost" aria-expanded={open} onClick={() => toggleExpanded(r.user.userId)}>
                      {open ? "Ocultar" : "Ver detalle"} <ChevronDown className={`h-4 w-4 ${open ? "rotate-180" : ""}`} />
                    </Button></td>
                  </tr>
                  {open && <tr><td colSpan={7} className="border-t bg-muted/25 p-4">
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="font-semibold">Turnos del periodo · {r.user.name}</h3>
                        <Button size="sm" variant="outline" disabled={!pending || busy} onClick={() => {
                          setSelected(prev => [...new Set([...prev, ...r.turnos.filter(eligible).map(t => t.entryId)])]); setMessage("");
                        }}>Seleccionar pendientes del colaborador</Button>
                      </div>
                      <div className="overflow-x-auto rounded border bg-background">
                        <table className="w-full min-w-[540px] text-left text-sm">
                          <caption className="sr-only">Turnos de {r.user.name}</caption>
                          <thead className="bg-muted/60 text-xs"><tr>{["Seleccionar", "Fecha", "Horario", "Tipo", "Programadas", "Confirmadas", "Estado"].map(h => <th scope="col" key={h} className="p-2">{h}</th>)}</tr></thead>
                          <tbody>{r.turnos.map(t => <tr key={t.entryId} className="border-t">
                            <td className="p-2">{(t.isSunday || t.isHoliday) && <Checkbox aria-label={`Seleccionar ${r.user.name}, ${date(t.date)}`}
                              checked={selected.includes(t.entryId)} disabled={!eligible(t) || busy} onCheckedChange={() => toggle(t.entryId)} />}</td>
                            <th scope="row" className="p-2 font-normal">{date(t.date)}</th><td className="p-2">{t.inicio && t.fin ? `${t.inicio}–${t.fin}` : "—"}</td><td className="p-2">{kind(t)}</td>
                            <td className="p-2">{number(t.horasProgramadas)} h</td>
                            <td className="p-2">{t.confirmado ? number(t.horas) + " h" : "Sin confirmar"}</td>
                            <td className="p-2">{t.liquidado ? "Liquidado" : t.bloqueadoPorAusencia ? "Bloqueado por ausencia" : !t.confirmado ? "Programado" : eligible(t) ? "Recargo pendiente" : "Confirmado"}
                              {!t.bloqueadoPorAusencia && t.conflictos.length > 0 && <span className="ml-2 text-amber-700">Revisar permiso parcial</span>}</td>
                          </tr>)}</tbody>
                        </table>
                      </div>
                      {r.novedades.length > 0 && <div><h4 className="mb-1 text-sm font-semibold">Novedades aprobadas del periodo</h4>
                        <ul className="space-y-1 text-sm text-muted-foreground">{r.novedades.map(n => <li key={n.id}>
                          {n.tipo.replaceAll("_", " ")} · {date(n.inicio)} – {date(n.fin)} · {number(n.cantidad)} {n.unidad.toLowerCase()}{n.liquidado ? " · Liquidado" : ""}
                        </li>)}</ul></div>}
                    </div>
                  </td></tr>}
                </Fragment>;
              })}</tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
            <span>{filtered.length ? `${currentPage * PAGE_SIZE + 1}–${Math.min((currentPage + 1) * PAGE_SIZE, filtered.length)} de ${filtered.length}` : "Sin coincidencias"}</span>
            <div className="flex gap-1"><Button size="sm" variant="outline" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)}><ChevronLeft className="h-4 w-4" /> Anterior</Button>
              <Button size="sm" variant="outline" disabled={currentPage >= pages - 1} onClick={() => setPage(currentPage + 1)}>Siguiente <ChevronRight className="h-4 w-4" /></Button></div>
          </div>
        </>}
        <p className="text-xs text-muted-foreground">Un día que es domingo y festivo aparece en ambos conteos. Sus horas se suman una sola vez en el total combinado.</p>
      </>}
  </section>;
}
