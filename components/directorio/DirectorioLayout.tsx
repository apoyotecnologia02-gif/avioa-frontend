import type { ComponentProps } from "react";
import {
  Download,
  LogOut,
  Mail,
  Plus,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import type { Lead, Filters } from "./types";
import { ResumenDirectorio } from "./ResumenDirectorio";
import { FiltrosProveedores } from "./FiltrosProveedores";
import { ListaProveedores } from "./ListaProveedores";
import { TarjetaProveedor } from "./TarjetaProveedor";
import { ModalNuevoProveedor } from "./ModalNuevoProveedor";
import { ModalImportarProveedores } from "./ModalImportarProveedores";
import { ModalRedactarCorreo } from "./ModalRedactarCorreo";
import { ModalAccesosProveedor } from "./ModalAccesosProveedor";
import { directoryStats } from "./selectors";

export interface DirectoryPageProps {
  username: string;
  readOnly: boolean;
  error: string;
  notice: string;
  leads: Lead[];
  visible: Lead[];
  selected: Lead | null;
  filters: Filters;
  countries: string[];
  counts: Record<string, number>;
  stats: ReturnType<typeof directoryStats>;
  onFilters: (value: Filters) => void;
  onStage: (value: Filters["stage"]) => void;
  onSelect: (lead: Lead) => void;
  onCompose: () => void;
  onExport: () => void;
  onImport: () => void;
  onNew: () => void;
  onSignOut: () => void;
  detail: Omit<
    ComponentProps<typeof TarjetaProveedor>,
    "provider" | "readOnly"
  >;
  editor: ComponentProps<typeof ModalNuevoProveedor>;
  importer: Omit<ComponentProps<typeof ModalImportarProveedores>, "existing">;
  email: Omit<ComponentProps<typeof ModalRedactarCorreo>, "leads">;
  credentialsEditor: ComponentProps<typeof ModalAccesosProveedor>;
  removeTarget: Lead | null;
  onCancelRemove: () => void;
  onConfirmRemove: () => void;
}

export function DirectorioLayout(p: DirectoryPageProps) {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <img
              src="/avioa-logo.png"
              alt="aVioa Agencia de Viajes"
              width={110}
              height={57}
              className="h-12 w-auto object-contain dark:brightness-0 dark:invert"
            />
            <h1 className="text-xl font-bold">Directorio aVioa</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button onClick={p.onCompose}>
              <Mail className="mr-2 h-4 w-4" />
              Redacta tu correo
            </Button>
            <span className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="h-4 w-4" />
              {p.username}
            </span>
            <Button variant="outline" onClick={p.onExport}>
              <Download className="mr-2 h-4 w-4" />
              Descargar base para Excel
            </Button>
            <Button
              variant="outline"
              disabled={p.readOnly}
              onClick={p.onImport}
            >
              <Upload className="mr-2 h-4 w-4" />
              Importar
            </Button>
            <Button disabled={p.readOnly} onClick={p.onNew}>
              <Plus className="mr-2 h-4 w-4" />
              Nuevo proveedor
            </Button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1480px] space-y-5 p-4 sm:p-6">
        {/* Hero Banner adaptado a los colores del tema */}
        <section className="relative overflow-hidden rounded-2xl border border-border bg-muted">
          <img
            src="/avioa-hero.webp"
            alt="Paisajes y destinos de viaje"
            className="absolute inset-0 h-full w-full object-cover opacity-30 dark:opacity-20"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-background/90 via-background/60 to-transparent" />
          <div className="relative max-w-2xl p-6 sm:p-10">
            <p className="text-xs font-bold uppercase tracking-widest text-primary">
              Directorio aVioa
            </p>
            <h2 className="mt-2 text-2xl font-bold sm:text-3xl text-foreground">
              Conectamos grandes experiencias de viaje
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              Un espacio compartido para organizar aliados, oportunidades y
              próximos pasos de todo el equipo.
            </p>
          </div>
        </section>

        <ResumenDirectorio
          stats={p.stats}
          overdueSelected={p.filters.date === "Vencidos"}
          onOverdue={() =>
            p.onFilters({
              ...p.filters,
              date: p.filters.date === "Vencidos" ? "Todos" : "Vencidos",
            })
          }
        />

        {p.error && (
          <p
            role="alert"
            className="rounded-lg border border-destructive bg-destructive/10 p-3 text-sm text-destructive"
          >
            {p.error}
          </p>
        )}

        {p.notice && (
          <p
            role="status"
            className="rounded-lg border border-border bg-muted p-3 text-sm text-foreground"
          >
            {p.notice}
          </p>
        )}

        <section className="overflow-hidden rounded-2xl border border-border bg-card">
          <div className="p-4 border-b border-border">
            <h2 className="text-lg font-bold">Base comercial aVioa</h2>
            <p className="text-sm text-muted-foreground">
              {p.filters.stage === "Activo"
                ? "Proveedores con convenio activo."
                : "Proveedores en gestión y oportunidades por desarrollar."}
            </p>
          </div>

          <FiltrosProveedores
            leads={p.leads}
            filters={p.filters}
            countries={p.countries}
            counts={p.counts}
            resultCount={p.visible.length}
            onChange={p.onFilters}
            onStage={p.onStage}
          />

          <div className="grid h-[calc(100vh-340px)] min-h-[500px] lg:grid-cols-[minmax(0,1fr)_470px]">
            <div className="overflow-y-auto border-r border-border">
              <ListaProveedores
                providers={p.visible}
                selectedId={p.selected?.id ?? null}
                onSelect={p.onSelect}
              />
            </div>
            <div className="overflow-y-auto">
              <TarjetaProveedor
                {...p.detail}
                provider={p.selected}
                readOnly={p.readOnly}
              />
            </div>
          </div>
        </section>
      </div>

      <ModalNuevoProveedor {...p.editor} />
      <ModalImportarProveedores {...p.importer} existing={p.leads} />
      <ModalRedactarCorreo {...p.email} leads={p.leads} />
      <ModalAccesosProveedor {...p.credentialsEditor} />

      <Dialog
        open={!!p.removeTarget}
        onOpenChange={(open) => {
          if (!open) p.onCancelRemove();
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar proveedor</DialogTitle>
            <DialogDescription>
              ¿Eliminar {p.removeTarget?.company} del directorio?
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={p.onCancelRemove}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={p.onConfirmRemove}>
              Eliminar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  );
}

export default DirectorioLayout;
