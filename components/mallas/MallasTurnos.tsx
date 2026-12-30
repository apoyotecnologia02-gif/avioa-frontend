"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "@/lib/axios";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Person = { userId: string; name: string; area?: string | null; position?: string | null; documentNumber?: string | null };
type Shift = { shiftTemplateId: string; name: string; startTime: string; endTime: string; netHours: number };
type Entry = { entryId: string; userId: string; date: string; shiftTemplateId: string | null; isOff: boolean; startTime: string | null; endTime: string | null; netHours: number; actualMinutes: number | null; liquidado: boolean };
type Schedule = { scheduleId: string; title: string; year: number; month: number; status: "DRAFT" | "PUBLISHED" | "CLOSED"; leader: Person };
type Leave = { userId: string; type: string; startDate: string; endDate: string; startTime: string | null; endTime: string | null };
type Day = { date: string; isSunday: boolean; isHoliday: boolean };
type Detail = Schedule & { entries: Entry[]; collaborators: Person[]; approvedLeaves: Leave[]; calendarDays: Day[] };
type Change = { userId: string; date: string; shiftTemplateId?: string; isOff?: boolean; deleteId?: string };
const OFF = "OFF", ERASE = "ERASE", CHOOSE = "CHOOSE";
const palette = [
  "bg-sky-100 text-sky-950 dark:bg-sky-950 dark:text-sky-100",
  "bg-emerald-100 text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100",
  "bg-violet-100 text-violet-950 dark:bg-violet-950 dark:text-violet-100",
  "bg-amber-100 text-amber-950 dark:bg-amber-950 dark:text-amber-100",
  "bg-rose-100 text-rose-950 dark:bg-rose-950 dark:text-rose-100",
  "bg-teal-100 text-teal-950 dark:bg-teal-950 dark:text-teal-100",
];
const weekdays = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const keyDate = (d: string) => d.slice(0, 10);
const formatHours = (h: number) => String(Math.round(h * 100) / 100);
const errorText = (e: unknown) => e instanceof Error ? e.message : "No fue posible completar la operación.";
const statusName = { DRAFT: "Borrador", PUBLISHED: "Publicada", CLOSED: "Cerrada" };
const monthName = (year: number, month: number) => new Intl.DateTimeFormat("es-CO", { month: "long", timeZone: "UTC" }).format(new Date(Date.UTC(year, month - 1, 1)));
const weekDay = (d: string) => new Date(d + "T00:00:00Z").getUTCDay();

function Modal({ title, onClose, children, error }: { title: string; onClose: () => void; children: React.ReactNode; error?: string }) {
  useEffect(() => {
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);
  return <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" onMouseDown={onClose}>
    <section role="dialog" aria-modal="true" aria-label={title} className="max-h-[90vh] w-full max-w-lg overflow-auto rounded-xl border bg-background p-5 shadow-xl" onMouseDown={e => e.stopPropagation()}>
      <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold">{title}</h2>
        <Button variant="ghost" size="sm" onClick={onClose}>Cerrar</Button></div>
      {error && <p role="alert" className="mb-3 rounded border border-red-300 bg-red-50 p-2 text-sm text-red-900">{error}</p>}
      {children}
    </section>
  </div>;
}

export function MallasTurnos() {
  const { user } = useAuth();
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [owners, setOwners] = useState<Person[]>([]);
  const [selected, setSelected] = useState("");
  const [detail, setDetail] = useState<Detail | null>(null);
  const [changes, setChanges] = useState<Record<string, Change>>({});
  const [brush, setBrush] = useState(CHOOSE);
  const [modal, setModal] = useState<"create" | "shift" | "members" | "clone" | "cell" | null>(null);
  const [cell, setCell] = useState<{ person: Person; date: string } | null>(null);
  const [minutes, setMinutes] = useState("");
  const [search, setSearch] = useState("");
  const [results, setResults] = useState<Person[]>([]);
  const [picked, setPicked] = useState<Record<string, Person>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [week, setWeek] = useState(0);
  const [editing, setEditing] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const now = new Date();
  const dirty = Object.keys(changes).length > 0;
  const canEdit = detail?.status === "DRAFT" || (detail?.status === "PUBLISHED" && editing);
  const canAddOthers = user?.role === "ADMIN" || user?.role === "LEADER" || user?.isLeader === true;
  const selfAdded = !!user && !!detail?.collaborators.some(c => c.userId === user.userId);
  const pendingAttendance = detail?.entries.filter(e => !e.isOff && e.actualMinutes === null).length ?? 0;

  const lists = useCallback(async () => {
    const [s, t] = await Promise.all([api.get("/work-schedules"), api.get("/work-schedules/templates")]);
    setSchedules(s.data); setShifts(t.data);
    setSelected(prev => prev || s.data[0]?.scheduleId || "");
  }, []);
  const reload = useCallback(async (id: string) => {
    if (!id) { setDetail(null); return; }
    setDetail((await api.get(`/work-schedules/${id}`)).data);
  }, []);
  useEffect(() => { lists().catch(e => setError(errorText(e))); }, [lists]);
  useEffect(() => {
    setDetail(null); setChanges({}); setWeek(0); setEditing(false);
    if (selected) reload(selected).catch(e => setError(errorText(e)));
  }, [selected, reload]);
  useEffect(() => {
    if (modal !== "members") return;
    let active = true;
    const timer = setTimeout(() => {
      api.get("/work-schedules/employees", { params: { search } })
        .then(r => { if (active) setResults(r.data); })
        .catch(e => { if (active) setError(errorText(e)); });
    }, 250);
    return () => { active = false; clearTimeout(timer); };
  }, [modal, search]);
  useEffect(() => {
    if (modal === "create" && user?.role === "ADMIN") {
      api.get("/work-schedules/owners").then(r => setOwners(r.data)).catch(e => setError(errorText(e)));
    }
  }, [modal, user?.role]);

  async function run(fn: () => Promise<void>) {
    setBusy(true); setError(""); setNotice("");
    try { await fn(); } catch (e) { setError(errorText(e)); } finally { setBusy(false); }
  }
  function submit(fn: (f: FormData) => Promise<void>) {
    return (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault(); const f = new FormData(e.currentTarget); void run(() => fn(f));
    };
  }
  const days = detail?.calendarDays ?? [];
  const weeks = useMemo(() => {
    const groups: Day[][] = [];
    for (const d of days) {
      if (!groups.length || weekDay(d.date) === 1) groups.push([]);
      groups[groups.length - 1].push(d);
    }
    return groups;
  }, [days]);
  const entries = new Map(detail?.entries.map(e => [`${e.userId}_${keyDate(e.date)}`, e]) ?? []);
  const shiftMap = new Map(shifts.map(s => [s.shiftTemplateId, s]));
  const shiftColor = (id: string | null) => id ? palette[Math.max(0, shifts.findIndex(s => s.shiftTemplateId === id)) % palette.length] : "bg-muted text-muted-foreground";
  function display(personId: string, date: string) {
    const k = `${personId}_${date}`, c = changes[k], e = entries.get(k);
    if (c?.deleteId) return null;
    if (c?.isOff || (!c && e?.isOff)) return { off: true, hours: 0, id: null, text: "OFF" };
    if (c?.shiftTemplateId) {
      const s = shiftMap.get(c.shiftTemplateId);
      return s ? { off: false, hours: s.netHours, id: s.shiftTemplateId, text: `${s.startTime}–${s.endTime}` } : null;
    }
    return e ? { off: false, hours: e.netHours, id: e.shiftTemplateId, text: `${e.startTime}–${e.endTime}` } : null;
  }
  function leaveFor(id: string, date: string) {
    return detail?.approvedLeaves.filter(l => l.userId === id && keyDate(l.startDate) <= date && keyDate(l.endDate) >= date) ?? [];
  }
  function paint(person: Person, date: string, value: string) {
    const k = `${person.userId}_${date}`, e = entries.get(k);
    if (e?.liquidado) { setError("Este turno ya fue liquidado y no se puede modificar."); return; }
    if (value === CHOOSE) { setCell({ person, date }); setModal("cell"); return; }
    if (value === ERASE) {
      setChanges(prev => {
        const n = { ...prev }; if (e) n[k] = { userId: person.userId, date, deleteId: e.entryId }; else delete n[k]; return n;
      });
      return;
    }
    if (leaveFor(person.userId, date).some(l => !l.startTime && !l.endTime) && value !== OFF) {
      setError("Hay una ausencia aprobada para este día."); return;
    }
    setChanges(prev => ({ ...prev, [k]: value === OFF
      ? { userId: person.userId, date, isOff: true }
      : { userId: person.userId, date, shiftTemplateId: value } }));
  }
  async function save() {
    const pending = Object.entries(changes);
    for (const [k, c] of pending.filter(([, c]) => c.deleteId)) {
      await api.delete(`/work-schedules/${selected}/entries/${c.deleteId}`);
      setChanges(prev => { const n = { ...prev }; delete n[k]; return n; });
    }
    const updates = pending.filter(([, c]) => !c.deleteId);
    if (updates.length) {
      await api.put(`/work-schedules/${selected}/entries`, { entries: updates.map(([, c]) => c) });
      setChanges({});
    }
    await reload(selected); setNotice("Cambios guardados.");
  }
  async function create(f: FormData) {
    const r = await api.post("/work-schedules", { title: f.get("title"), year: Number(f.get("year")), month: Number(f.get("month")),
      ...(f.get("owner") ? { leaderId: f.get("owner") } : {}) });
    await lists(); setSelected(r.data.scheduleId); setModal(null); setNotice("Malla creada. Agrega empleados para empezar.");
  }
  async function createShift(f: FormData) {
    await api.post("/work-schedules/templates", { name: f.get("name"), startTime: f.get("start"), endTime: f.get("end"),
      breakMinutes: Number(f.get("break")), isGlobal: f.get("global") === "on" });
    await lists(); setModal(null); setNotice("Turno creado.");
  }
  async function addMembers() {
    await api.post(`/work-schedules/${selected}/members`, { userIds: Object.keys(picked) });
    await reload(selected); setModal(null); setPicked({}); setSearch(""); setNotice("Empleados agregados.");
  }
  async function addSelf() {
    if (!user?.userId) return;
    await api.post(`/work-schedules/${selected}/members`, { userIds: [user.userId] });
    await reload(selected); setNotice("Te agregaste a la malla.");
  }
  async function remove(person: Person) {
    if (dirty) { setError("Guarda los cambios antes de quitar empleados."); return; }
    if (!window.confirm(`¿Quitar a ${person.name} de la malla? Primero deben eliminarse sus asignaciones.`)) return;
    await api.delete(`/work-schedules/${selected}/members/${person.userId}`); await reload(selected);
  }
  async function status(value: string) {
    if (!window.confirm(value === "PUBLISHED" ? "¿Publicar la malla?" : value === "CLOSED" ? "¿Cerrar la malla?" : "¿Reabrir la malla como borrador?")) return;
    await api.patch(`/work-schedules/${selected}/status`, { status: value });
    await Promise.all([reload(selected), lists()]); setNotice("Estado actualizado.");
  }
  async function clone(f: FormData) {
    await api.post(`/work-schedules/${selected}/clone-week`, { sourceStartDate: f.get("source"), targetStartDate: f.get("target"),
      ...(f.get("rotate") ? { userIds: detail?.collaborators.map(c => c.userId), rotationSteps: 1 } : {}) });
    await reload(selected); setModal(null); setNotice("Semana copiada.");
  }
  async function confirm() {
    if (!cell) return;
    const e = entries.get(`${cell.person.userId}_${cell.date}`);
    if (!e || minutes === "" || !Number.isInteger(Number(minutes)) || Number(minutes) < 0 || Number(minutes) > 1440) throw new Error("Indica minutos válidos.");
    await api.patch(`/work-schedules/${selected}/entries/${e.entryId}/attendance`, { actualMinutes: Number(minutes) });
    await reload(selected); setModal(null); setNotice("Asistencia confirmada.");
  }
  async function confirmAll() {
    if (!window.confirm(`¿Confirmar ${pendingAttendance} turnos pendientes según sus horas programadas? Se conservarán las confirmaciones existentes y se omitirán las ausencias aprobadas de jornada completa.`)) return;
    const { data } = await api.patch(`/work-schedules/${selected}/attendance/confirm-all`);
    await reload(selected);
    setNotice(`${data.confirmed} turnos confirmados.${data.skippedAbsences ? ` ${data.skippedAbsences} omitidos por ausencia aprobada; revisa esos turnos individualmente.` : ""}`);
  }
  function openCell(person: Person, date: string) {
    if (canEdit) { paint(person, date, brush); return; }
    const e = entries.get(`${person.userId}_${date}`);
    if (detail?.status === "PUBLISHED" && e && !e.isOff && !e.liquidado) {
      setCell({ person, date }); setMinutes(e.actualMinutes === null ? "" : String(e.actualMinutes)); setModal("cell");
    }
  }
  function goWeek(i: number) {
    setWeek(i);
    const el = scrollRef.current?.querySelector<HTMLElement>(`[data-date="${weeks[i]?.[0]?.date}"]`);
    if (el && scrollRef.current) scrollRef.current.scrollTo({ left: Math.max(0, el.offsetLeft - 190), behavior: "smooth" });
  }
  return <main className="space-y-5 p-4 md:p-6">
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div><p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Gestión del tiempo</p>
        <h1 className="text-3xl font-semibold tracking-tight">Mallas de turnos</h1>
        <p className="mt-1 text-sm text-muted-foreground">Programa el mes en una cuadrícula y confirma las horas para nómina.</p></div>
      <Button onClick={() => setModal("create")}>Nueva malla</Button>
    </header>
    {error && <p role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-900">{error}</p>}
    {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
    <div className="flex flex-wrap items-end gap-3 rounded-xl border bg-card p-4">
      <label className="space-y-1 text-sm font-medium">Malla
        <select className="block min-w-64 rounded-md border bg-background p-2" value={selected} disabled={busy}
          onChange={e => { if (!dirty || window.confirm("¿Descartar cambios sin guardar?")) setSelected(e.target.value); }}>
          <option value="">Seleccionar malla</option>
          {schedules.map(s => <option key={s.scheduleId} value={s.scheduleId}>{s.title} · {monthName(s.year, s.month)} {s.year} · {s.leader.name}</option>)}
        </select></label>
    </div>
    {detail && <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-xl font-semibold">{detail.title}</h2>
          <p className="text-sm text-muted-foreground capitalize">{monthName(detail.year, detail.month)} {detail.year} · {detail.leader.name}</p></div>
        <span className="rounded-full border bg-muted px-3 py-1 text-sm font-medium">{statusName[detail.status]}</span>
      </div>
      {canEdit && <div className="space-y-3 rounded-xl border bg-card p-4">
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={busy || dirty || !user || selfAdded} onClick={() => void run(addSelf)}>{selfAdded ? "Ya estás en la malla" : "Agregarme a la malla"}</Button>
          {canAddOthers && <Button variant="outline" disabled={busy || dirty} onClick={() => { setPicked({}); setSearch(""); setModal("members"); }}>Agregar empleados</Button>}
          <Button variant="outline" onClick={() => setModal("shift")}>Nuevo turno</Button>
          <Button variant="outline" disabled={busy || dirty} onClick={() => setModal("clone")}>Copiar / rotar semana</Button>
        </div>
        <div><p className="mb-2 text-sm font-medium">Turno activo</p>
          <div className="flex flex-wrap gap-2">
            {[{ id: CHOOSE, name: "Elegir en celda" }, ...shifts.map(s => ({ id: s.shiftTemplateId, name: `${s.name} · ${s.startTime}–${s.endTime}` })),
              { id: OFF, name: "OFF · Descanso" }, { id: ERASE, name: "Borrar" }].map(s =>
              <button key={s.id} type="button" aria-pressed={brush === s.id} onClick={() => setBrush(s.id)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium ${s.id === OFF ? "bg-muted" : shiftMap.has(s.id) ? shiftColor(s.id) : "bg-background"} ${brush === s.id ? "ring-2 ring-primary ring-offset-2" : ""}`}>{s.name}</button>)}
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Selecciona un turno y pulsa las celdas para asignarlo. Al guardar cambios, las horas netas quedan confirmadas automáticamente en Nómina, incluso para fechas futuras.</p>
        </div>
      </div>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          <Button size="sm" variant="outline" onClick={() => { setWeek(0); scrollRef.current?.scrollTo({ left: 0, behavior: "smooth" }); }}>Inicio del mes</Button>
          {weeks.map((w, i) => <Button key={i} size="sm" variant={week === i ? "secondary" : "outline"} onClick={() => goWeek(i)}>{w[0].date.slice(-2)}–{w[w.length - 1].date.slice(-2)}</Button>)}
        </div>
        <div className="flex gap-2">
          {canEdit && <Button disabled={!dirty || busy} onClick={() => void run(save)}>Guardar cambios{dirty ? ` (${Object.keys(changes).length})` : ""}</Button>}
          {detail.status === "DRAFT" && <Button variant="outline" disabled={dirty || busy || !detail.collaborators.length} onClick={() => void run(() => status("PUBLISHED"))}>Publicar</Button>}
          {detail.status === "PUBLISHED" && <>
            <Button variant="outline" disabled={busy || dirty} onClick={() => setEditing(!editing)}>{editing ? "Terminar edición" : "Editar programación"}</Button>
            {!editing && <Button variant="outline" disabled={busy || !pendingAttendance} onClick={() => void run(confirmAll)}>
              Confirmar todos según la programación{pendingAttendance ? ` (${pendingAttendance})` : ""}
            </Button>}
            {!editing && <Button disabled={busy} onClick={() => void run(() => status("CLOSED"))}>Cerrar malla</Button>}
          </>}
          {detail.status !== "DRAFT" && user?.role === "ADMIN" && <Button variant="outline" disabled={busy} onClick={() => void run(() => status("DRAFT"))}>Reabrir</Button>}
        </div>
      </div>
      <div ref={scrollRef} className="relative max-h-[70vh] overflow-auto rounded-xl border shadow-sm">
        <table className="border-separate border-spacing-0 text-center text-xs">
          <thead className="sticky top-0 z-20">
            <tr className="bg-slate-800 text-white">
              <th rowSpan={2} className="sticky left-0 z-30 min-w-[190px] border-b border-r border-slate-600 bg-slate-800 p-3 text-left text-sm">Colaborador</th>
              {weeks.map((w, i) => <th key={i} colSpan={w.length + 1} className="border-b border-r border-slate-600 p-2">Semana {i + 1} · {w[0].date.slice(-2)}–{w[w.length - 1].date.slice(-2)}</th>)}
              <th rowSpan={2} className="min-w-20 border-b p-2">Total mes</th>
            </tr>
            <tr className="bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-white">
              {weeks.flatMap((w, i) => [
                ...w.map(d => <th key={d.date} data-date={d.date} title={d.isHoliday ? "Festivo" : undefined}
                  className={`min-w-[100px] border-b border-r p-2 ${d.isSunday || d.isHoliday ? "bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-100" : ""}`}>
                  <span className="block text-[10px] uppercase">{weekdays[weekDay(d.date)]}</span><span className="text-sm">{d.date.slice(-2)}</span>
                  {d.isHoliday && <span className="block text-[10px]">Festivo</span>}</th>),
                <th key={`sum-${i}`} className="min-w-16 border-b border-r bg-slate-200 p-2 dark:bg-slate-700">Horas</th>,
              ])}
            </tr>
          </thead>
          <tbody>
            {detail.collaborators.map((person, row) => {
              const monthTotal = days.reduce((s, d) => s + (display(person.userId, d.date)?.hours ?? 0), 0);
              return <FragmentRow key={person.userId}>
                <tr>
                  <th rowSpan={2} className={`sticky left-0 z-10 max-w-[190px] border-b border-r p-3 text-left text-sm ${row % 2 ? "bg-muted" : "bg-background"}`}>
                    <span className="block">{person.name}</span><span className="block text-[11px] font-normal text-muted-foreground">{person.area}</span>
                    {canEdit && <button className="mt-1 text-[11px] font-normal text-muted-foreground underline" onClick={() => void run(() => remove(person))}>Quitar</button>}
                  </th>
                  {weeks.flatMap((w, i) => [
                    ...w.map(d => {
                      const v = display(person.userId, d.date), l = leaveFor(person.userId, d.date);
                      const changed = !!changes[`${person.userId}_${d.date}`];
                      return <td key={d.date} className={`border-r border-t p-0 ${v ? shiftColor(v.id) : l.length ? "bg-amber-100 text-amber-950" : "bg-background"} ${changed ? "outline outline-2 -outline-offset-2 outline-primary" : ""}`}>
                        <button type="button" disabled={busy || detail.status === "CLOSED"} onClick={() => openCell(person, d.date)}
                          aria-label={`${person.name}, ${d.date}, ${v?.text ?? "Sin turno"}`} className="min-h-9 w-full px-1 py-2 font-medium hover:brightness-95">
                          {l.length ? l.map(x => x.type.replaceAll("_", " ")).join(" / ") : v?.text ?? "·"}
                        </button></td>;
                    }),
                    <td key={`h-${i}`} rowSpan={2} className="border-b border-r bg-muted p-2 font-semibold">{formatHours(w.reduce((s, d) => s + (display(person.userId, d.date)?.hours ?? 0), 0))}</td>,
                  ])}
                  <td rowSpan={2} className="border-b bg-muted p-2 text-sm font-semibold">{formatHours(monthTotal)} h</td>
                </tr>
                <tr>{weeks.flatMap(w => w.map(d => {
                  const v = display(person.userId, d.date), e = entries.get(`${person.userId}_${d.date}`);
                  return <td key={d.date} className={`border-b border-r px-1 py-1 text-[11px] ${v ? shiftColor(v.id) : "bg-background"}`}>
                    {detail.status !== "DRAFT" && e?.actualMinutes != null ? `${formatHours(e.actualMinutes / 60)} h real` : v && !v.off ? `${formatHours(v.hours)} h` : "—"}
                  </td>;
                }))}</tr>
              </FragmentRow>;
            })}
          </tbody>
        </table>
        {!detail.collaborators.length && <p className="p-6 text-center text-sm text-muted-foreground">Agrega empleados para mostrar las filas de la malla.</p>}
      </div>
      <p className="text-xs text-muted-foreground">Cada fila muestra el turno y sus horas netas. Los totales semanales corresponden a los días visibles del mes.</p>
    </section>}
    {modal === "create" && <Modal title="Nueva malla" error={error} onClose={() => setModal(null)}>
      <form className="space-y-3" onSubmit={submit(create)}>
        <label className="block text-sm">Nombre<Input name="title" required maxLength={120} placeholder="Servicio al Cliente" /></label>
        <div className="grid grid-cols-2 gap-3"><label className="text-sm">Año<Input name="year" type="number" min={2024} max={2100} defaultValue={now.getFullYear()} required /></label>
          <label className="text-sm">Mes<select name="month" className="block w-full rounded border bg-background p-2" defaultValue={now.getMonth() + 1}>
            {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{monthName(now.getFullYear(), i + 1)}</option>)}</select></label></div>
        {user?.role === "ADMIN" && <label className="block text-sm">Responsable<select name="owner" className="block w-full rounded border bg-background p-2">
          <option value="">Yo</option>{owners.filter(o => o.userId !== user?.userId).map(o => <option key={o.userId} value={o.userId}>{o.name}</option>)}</select></label>}
        <Button disabled={busy}>Crear malla</Button>
      </form>
    </Modal>}
    {modal === "shift" && <Modal title="Nuevo turno" error={error} onClose={() => setModal(null)}>
      <form className="space-y-3" onSubmit={submit(createShift)}>
        <label className="block text-sm">Nombre<Input name="name" required placeholder="Mañana" /></label>
        <div className="grid grid-cols-2 gap-3"><label className="text-sm">Inicio<Input name="start" type="time" defaultValue="07:00" required /></label>
          <label className="text-sm">Fin<Input name="end" type="time" defaultValue="15:00" required /></label></div>
        <label className="block text-sm">Almuerzo en minutos<Input name="break" type="number" min={0} max={240} defaultValue={60} required /></label>
        {user?.role === "ADMIN" && <label className="flex gap-2 text-sm"><input type="checkbox" name="global" defaultChecked /> Compartir con responsables</label>}
        <Button disabled={busy}>Guardar turno</Button>
      </form>
    </Modal>}
    {modal === "members" && <Modal title="Agregar empleados" error={error} onClose={() => setModal(null)}>
      <Input placeholder="Buscar por nombre, documento o área" value={search} onChange={e => setSearch(e.target.value)} />
      <div className="my-3 max-h-64 space-y-1 overflow-auto">
        {results.filter(p => !detail?.collaborators.some(c => c.userId === p.userId)).map(p =>
          <label key={p.userId} className="flex items-center gap-3 rounded border p-2 text-sm">
            <input type="checkbox" checked={!!picked[p.userId]} onChange={e => setPicked(prev => {
              const n = { ...prev }; if (e.target.checked) n[p.userId] = p; else delete n[p.userId]; return n;
            })} /><span>{p.name}<small className="block text-muted-foreground">{p.area} · {p.documentNumber}</small></span>
          </label>)}
      </div>
      <p className="mb-2 text-xs text-muted-foreground">Seleccionados {Object.keys(picked).length}</p>
      <Button disabled={busy || !Object.keys(picked).length} onClick={() => void run(addMembers)}>Agregar seleccionados</Button>
    </Modal>}
    {modal === "clone" && <Modal title="Copiar o rotar semana" error={error} onClose={() => setModal(null)}>
      <form className="space-y-3" onSubmit={submit(clone)}>
        <label className="block text-sm">Inicio origen<Input name="source" type="date" required /></label>
        <label className="block text-sm">Inicio destino<Input name="target" type="date" required /></label>
        <label className="flex gap-2 text-sm"><input name="rotate" type="checkbox" /> Rotar un puesto entre colaboradores</label>
        <p className="text-xs text-muted-foreground">Se reemplazan las asignaciones del destino dentro del mes.</p>
        <Button disabled={busy}>Copiar semana</Button>
      </form>
    </Modal>}
    {modal === "cell" && cell && <Modal title={`${cell.person.name} · ${cell.date}`} error={error} onClose={() => setModal(null)}>
      {canEdit ? <div className="grid gap-2">
        {[...shifts.map(s => ({ id: s.shiftTemplateId, label: `${s.name} · ${s.startTime}–${s.endTime} · ${s.netHours} h` })),
          { id: OFF, label: "OFF · Descanso" }, { id: ERASE, label: "Borrar asignación" }].map(s =>
          <button key={s.id} className={`rounded border p-2 text-left text-sm ${shiftMap.has(s.id) ? shiftColor(s.id) : ""}`}
            onClick={() => { paint(cell.person, cell.date, s.id); setModal(null); }}>{s.label}</button>)}
      </div> : <form className="space-y-3" onSubmit={e => { e.preventDefault(); void run(confirm); }}>
        <label className="block text-sm">Minutos efectivos trabajados<Input type="number" min={0} max={1440} required value={minutes} onChange={e => setMinutes(e.target.value)} /></label>
        <Button disabled={busy}>Confirmar asistencia</Button>
      </form>}
    </Modal>}
  </main>;
}

function FragmentRow({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
