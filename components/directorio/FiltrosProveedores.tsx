import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Selector } from "./Selector";
import { CATEGORIES, STATUSES } from "./constants";
import type { Filters, Lead } from "./types";
interface Props {
  filters: Filters;
  countries: string[];
  leads: Lead[];
  counts: Record<string, number>;
  resultCount: number;
  onChange: (filters: Filters) => void;
  onStage: (stage: Filters["stage"]) => void;
}
export function FiltrosProveedores(p: Props) {
  const f = p.filters;
  return (
    <div className="space-y-4 border-b p-4">
      <div className="grid gap-3 lg:grid-cols-[1fr_1fr_1fr]">
        <div className="space-y-1.5">
          <Label htmlFor="directory-search">
            Buscar empresa, destino, contacto…
          </Label>
          <div className="relative">
            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
            <Input
              id="directory-search"
              className="pl-9"
              value={f.search}
              onChange={(e) => p.onChange({ ...f, search: e.target.value })}
            />
          </div>
        </div>
        <Selector
          id="directory-country"
          label="País"
          value={f.country}
          options={["Todos los países", ...p.countries]}
          onChange={(country) => p.onChange({ ...f, country })}
        />
        <Selector
          id="directory-status"
          label="Estado"
          value={f.status}
          options={["Todos los estados", ...STATUSES]}
          onChange={(status) => p.onChange({ ...f, status })}
        />
      </div>
      <Tabs
        value={f.stage}
        onValueChange={(stage) => p.onStage(stage as Filters["stage"])}
      >
        <TabsList>
          <TabsTrigger value="Activo">
            Activos · {p.leads.filter((l) => l.stage === "Activo").length}
          </TabsTrigger>
          <TabsTrigger value="En proceso">
            En proceso ·{" "}
            {p.leads.filter((l) => l.stage === "En proceso").length}
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={f.category === "Todos los tipos" ? "secondary" : "outline"}
          onClick={() => p.onChange({ ...f, category: "Todos los tipos" })}
        >
          Todos · {p.leads.filter((l) => l.stage === f.stage).length}
        </Button>
        {CATEGORIES.map((category) => (
          <Button
            key={category}
            size="sm"
            variant={f.category === category ? "secondary" : "outline"}
            onClick={() =>
              p.onChange({
                ...f,
                category:
                  f.category === category ? "Todos los tipos" : category,
              })
            }
          >
            {category} · {p.counts[category] ?? 0}
          </Button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {(["Todos", "Hoy", "Vencidos"] as const).map((date) => (
          <Button
            size="sm"
            variant={date === f.date ? "secondary" : "ghost"}
            key={date}
            onClick={() => p.onChange({ ...f, date })}
          >
            {date}
          </Button>
        ))}
        <span className="ml-auto text-sm text-muted-foreground">
          {p.resultCount} resultados
        </span>
      </div>
    </div>
  );
}
