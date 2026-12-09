import { Building2, MapPin, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Lead } from "./types";
import { statusTone } from "./selectors";

interface Props {
  providers: Lead[];
  selectedId: string | null;
  onSelect: (provider: Lead) => void;
}

export function ListaProveedores({ providers, selectedId, onSelect }: Props) {
  return (
    <div className="min-w-0 divide-y divide-border">
      {providers.length ? (
        providers.map((lead) => (
          <Button
            key={lead.id}
            variant="ghost"
            aria-pressed={lead.id === selectedId}
            onClick={() => onSelect(lead)}
            className={`h-auto w-full justify-start rounded-none whitespace-normal p-4 text-left hover:bg-muted/50 transition-colors ${
              lead.id === selectedId ? "bg-muted" : ""
            }`}
          >
            <div className="flex w-full items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-sm font-bold text-primary">
                {lead.company
                  .split(/\s+/)
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join("")
                  .slice(0, 2)
                  .toUpperCase()}
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-foreground">{lead.company}</strong>
                  <Badge variant="outline" className={statusTone(lead.status)}>
                    {lead.status}
                  </Badge>
                </div>
                <p className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  <MapPin className="h-3.5 w-3.5" />
                  {lead.country || "País pendiente"} · {lead.category}
                </p>
                <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                  {lead.connectivity && <span>{lead.connectivity}</span>}
                  {lead.contact && <span>{lead.contact}</span>}
                </div>
              </div>
              <Building2 className="mt-1 h-4 w-4 shrink-0 text-muted-foreground" />
            </div>
          </Button>
        ))
      ) : (
        <div className="p-12 text-center">
          <Search className="mx-auto mb-3 h-7 w-7 text-muted-foreground/50" />
          <p className="font-semibold text-foreground">No hay resultados</p>
          <p className="text-sm text-muted-foreground">
            Prueba otro filtro o agrega un proveedor.
          </p>
        </div>
      )}
    </div>
  );
}