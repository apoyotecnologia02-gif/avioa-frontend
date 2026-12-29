"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Clock3, Search } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { getVisibleNavSections } from "@/lib/navigation";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Button } from "@/components/ui/button";

const RECENT_KEY = "portal-global-search-recent";
const ALIASES: Record<string, string> = {
  "portal-offers": "ofertas cazador viajes",
  "comercial/ofertas": "ofertas del dia vuelos",
  leaves: "vacaciones ausencias permisos",
  overtime: "horas extra tiempo",
  passwords: "contrasenas claves",
  knowledge: "biblioteca conocimiento documentos",
  loans: "equipos prestamos solicitudes",
  cotizador: "cotizar cotizaciones calculadora",
  nomina: "nomina salario contabilidad",
  colaboradores: "personas empleados equipo",
  points: "puntos beneficios recompensas",
  forms: "formularios solicitudes",
};

const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLocaleLowerCase()
    .trim();

type SearchEntry = {
  label: string;
  href: string;
  section: string;
  aliases?: string;
};

export function GlobalSearch() {
  const router = useRouter();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(RECENT_KEY);
      if (stored) setRecent(JSON.parse(stored));
    } catch {
      /* almacenamiento opcional */
    }
  }, []);

  const entries = useMemo(
    () =>
      getVisibleNavSections(user).flatMap((section) =>
        section.groups.flatMap((group) => {
          const groupLabel = section.label
            ? `${section.label} · ${group.label}`
            : group.label;
          if (group.href)
            return [
              {
                label: group.label,
                href: group.href,
                section: section.label ?? "Portal",
                aliases: ALIASES[group.href.replace(/^\//, "")],
              },
            ];
          return (group.items ?? []).map((item) => ({
            label: item.label,
            href: item.href.startsWith("/") ? item.href : `/${item.href}`,
            section: groupLabel,
            aliases: ALIASES[item.href.replace(/^\//, "")],
          }));
        }),
      ),
    [user],
  );

  const openSearch = useCallback(() => setOpen(true), []);
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [openSearch]);

  const navigate = (href: string, label: string) => {
    const next = [label, ...recent.filter((item) => item !== label)].slice(
      0,
      5,
    );
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      /* almacenamiento opcional */
    }
    setOpen(false);
    setQuery("");
    router.push(href);
  };

  const recentEntries = recent
    .map((label) => entries.find((entry) => entry.label === label))
    .filter((entry): entry is SearchEntry => Boolean(entry));
  const suggestions = ["Ofertas", "Vacaciones", "Formularios", "Horas extra"]
    .map((label) =>
      entries.find(
        (entry) =>
          normalize(entry.label) === normalize(label) ||
          normalize(entry.aliases ?? "").includes(normalize(label)),
      ),
    )
    .filter(
      (entry, index, all): entry is SearchEntry =>
        Boolean(entry) && all.indexOf(entry) === index,
    );

  return (
    <>
      <Button
        variant="outline"
        onClick={openSearch}
        aria-label="Buscar en el portal"
        className="h-9 w-9 shrink-0 max-w-[36vw] px-0 text-muted-foreground sm:w-36 sm:justify-start sm:px-3 md:w-44 xl:w-56"
      >
        <Search className="h-4 w-4 sm:mr-2" />
        <span className="hidden truncate sm:inline">
          Buscar en el portal...
        </span>
        <kbd className="ml-auto hidden rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground xl:inline">
          ⌘ K
        </kbd>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value);
          if (!value) setQuery("");
        }}
        title="Buscar en el portal"
        description="Busca secciones y herramientas disponibles para ti."
      >
        <CommandInput
          value={query}
          onValueChange={setQuery}
          placeholder="¿Qué necesitas encontrar?"
        />
        <CommandList>
          <CommandEmpty>
            No encontramos coincidencias. Prueba con otra palabra, como
            “vacaciones” u “ofertas”.
          </CommandEmpty>
          {!query.trim() && recentEntries.length > 0 && (
            <CommandGroup heading="Recientes">
              {recentEntries.map((entry) => (
                <CommandItem
                  key={`recent-${entry.href}`}
                  value={normalize(
                    `${entry.label} ${entry.section} ${entry.aliases ?? ""}`,
                  )}
                  onSelect={() => navigate(entry.href, entry.label)}
                >
                  <Clock3 className="h-4 w-4" />
                  <span>{entry.label}</span>
                  <span className="ml-auto text-xs text-muted-foreground">
                    {entry.section}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {!query.trim() && (
            <CommandGroup heading="Accesos sugeridos">
              {suggestions.map((entry) => (
                <CommandItem
                  key={`suggested-${entry.href}`}
                  value={normalize(
                    `${entry.label} ${entry.section} ${entry.aliases ?? ""}`,
                  )}
                  onSelect={() => navigate(entry.href, entry.label)}
                >
                  <Search className="h-4 w-4" />
                  <span>{entry.label}</span>
                  <ArrowRight className="ml-auto h-4 w-4 opacity-50" />
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          <CommandGroup
            heading={query.trim() ? "Resultados" : "Todas las secciones"}
          >
            {entries.map((entry) => (
              <CommandItem
                key={entry.href}
                value={normalize(
                  `${entry.label} ${entry.section} ${entry.aliases ?? ""}`,
                )}
                onSelect={() => navigate(entry.href, entry.label)}
              >
                <Search className="h-4 w-4" />
                <span>{entry.label}</span>
                <span className="ml-auto text-xs text-muted-foreground">
                  {entry.section}
                </span>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
        <div className="border-t px-3 py-2 text-xs text-muted-foreground">
          Usa ↑ ↓ para moverte, Enter para abrir y Esc para cerrar
        </div>
      </CommandDialog>
    </>
  );
}
