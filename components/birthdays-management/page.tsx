"use client";

import { useMemo, useState } from "react";
import {
  Cake,
  ChevronLeft,
  ChevronRight,
  Search,
  Loader2,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  useBirthdayMonth,
  MonthBirthday,
} from "@/hooks/useBirthdayMonth";
import { BirthdayMonthList } from "./BirthdayMonthList";
import { BirthdayMessageDialog } from "./BirthdayMessageDialog";
import { useModulePermission } from "@/hooks/useModulePermission";

const MONTHS = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

type FilterKind = "all" | "prepared" | "pending" | "published";

export default function BirthdaysPage() {
const permissions = useModulePermission('MANAGE-BIRTHDAY'); 


 if (!permissions.canAccess) {
    return (
      <div className="flex h-full items-center justify-center p-4">
        <p className="text-muted-foreground">
          No tienes acceso al módulo de Gestión de Cumpleaños.
        </p>
      </div>
    );
  }

  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKind>("all");
  const [selected, setSelected] = useState<MonthBirthday | null>(null);

  const { data, isLoading, error, stats, reload, upsertMessage, deleteMessage } =
    useBirthdayMonth({ month, year });

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return data.filter((b) => {
      if (term && !b.name.toLowerCase().includes(term)) return false;
      if (filter === "prepared") return !!b.scheduledMessage && !b.publishedPost;
      if (filter === "pending") return !b.scheduledMessage && !b.publishedPost;
      if (filter === "published") return !!b.publishedPost;
      return true;
    });
  }, [data, search, filter]);

  const yearOptions = useMemo(() => {
    const y = now.getFullYear();
    return [y - 1, y, y + 1];
  }, [now]);

  const goToCurrent = () => {
    const d = new Date();
    setMonth(d.getMonth() + 1);
    setYear(d.getFullYear());
  };

  return (
    <div className="flex flex-col gap-6 w-full max-w-6xl mx-auto p-4 md:p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Cake className="h-6 w-6" /> Cumpleaños del mes
          </h1>
          <p className="text-muted-foreground mt-1">
            Prepara los mensajes que se publicarán en el feed el día del
            cumpleaños.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => {
              if (month === 1) {
                setMonth(12);
                setYear((y) => y - 1);
              } else setMonth((m) => m - 1);
            }}
            aria-label="Mes anterior"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>

          <Select
            value={String(month)}
            onValueChange={(v) => setMonth(Number(v))}
          >
            <SelectTrigger className="w-[150px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MONTHS.map((m, i) => (
                <SelectItem key={m} value={String(i + 1)}>
                  {m}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
            <SelectTrigger className="w-[110px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {yearOptions.map((y) => (
                <SelectItem key={y} value={String(y)}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="icon"
            onClick={() => {
              if (month === 12) {
                setMonth(1);
                setYear((y) => y + 1);
              } else setMonth((m) => m + 1);
            }}
            aria-label="Mes siguiente"
          >
            <ChevronRight className="h-4 w-4" />
          </Button>

          <Button variant="ghost" size="sm" onClick={goToCurrent}>
            Hoy
          </Button>
        </div>
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-3 gap-3">
        <SummaryCard label="Cumpleañeros" value={stats.total} />
        <SummaryCard
          label="Con mensaje preparado"
          value={stats.prepared}
          tone="amber"
        />
        <SummaryCard label="Publicados" value={stats.published} tone="green" />
      </div>

      {/* Filtros */}
      <div className="flex flex-wrap items-center gap-3 bg-muted/30 p-3 rounded-lg border border-border">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre..."
            className="pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select
          value={filter}
          onValueChange={(v) => setFilter(v as FilterKind)}
        >
          <SelectTrigger className="w-[200px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todos</SelectItem>
            <SelectItem value="pending">Sin preparar</SelectItem>
            <SelectItem value="prepared">Preparados</SelectItem>
            <SelectItem value="published">Publicados</SelectItem>
          </SelectContent>
        </Select>
        <Button variant="ghost" size="sm" onClick={() => reload()}>
          <RotateCcw className="h-4 w-4 mr-2" /> Actualizar
        </Button>
      </div>

      {/* Error */}
      {error && (
        <div className="flex flex-col gap-3 p-4 border border-destructive/30 bg-destructive/5 rounded-lg">
          <div className="flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-5 w-5" />
            <span className="font-medium">No se pudieron cargar los datos</span>
          </div>
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => reload()}
            className="w-fit"
          >
            <RotateCcw className="h-4 w-4 mr-2" /> Reintentar
          </Button>
        </div>
      )}

      {/* Lista */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16 text-muted-foreground">
          <Loader2 className="h-5 w-5 animate-spin mr-2" />
          Cargando cumpleaños...
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState hasFilters={!!search || filter !== "all"} />
      ) : (
        <BirthdayMonthList items={filtered} onSelect={setSelected} />
      )}

      {/* Modal */}
      {selected && (
        <BirthdayMessageDialog
          birthday={selected}
          year={year}
          open={!!selected}
          onClose={() => setSelected(null)}
          onSave={async (userId, content) => {
            const ok = await upsertMessage(userId, content);
            if (ok) setSelected(null);
            return ok;
          }}
          onDelete={async (userId) => {
            const ok = await deleteMessage(userId);
            if (ok) setSelected(null);
            return ok;
          }}
        />
      )}
    </div>
  );
}

function SummaryCard({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: "amber" | "green";
}) {
  const color =
    tone === "amber"
      ? "text-amber-600 dark:text-amber-400"
      : tone === "green"
        ? "text-emerald-600 dark:text-emerald-400"
        : "text-foreground";
  return (
    <div className="rounded-lg border bg-card p-4">
      <p className="text-xs text-muted-foreground uppercase tracking-wide">
        {label}
      </p>
      <p className={`text-2xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}

function EmptyState({ hasFilters }: { hasFilters: boolean }) {
  return (
    <div className="text-center py-16 bg-muted/20 border border-dashed rounded-lg">
      <Cake className="mx-auto h-10 w-10 text-muted-foreground mb-3 opacity-50" />
      <h3 className="text-lg font-medium">
        {hasFilters
          ? "No hay resultados para estos filtros"
          : "No hay cumpleaños este mes"}
      </h3>
      <p className="text-sm text-muted-foreground">
        {hasFilters
          ? "Prueba cambiando el buscador o el filtro."
          : "Cuando haya cumpleaños en el mes, aparecerán aquí."}
      </p>
    </div>
  );
}