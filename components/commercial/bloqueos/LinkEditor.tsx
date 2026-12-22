"use client";

import { useState } from "react";
import { AlertTriangle, Link2, Save, X, Search, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Block, LinkDraft, Service } from "@/types/block.types";
import { formatFlightDate } from "@/lib/flight-blockings/dates";

export interface LinkEditorProps {
  open: boolean;
  service: Service;
  blocks: readonly Block[];
  draft: LinkDraft;
  onChange: (patch: Partial<LinkDraft>) => void;
  onSave: (blockId: string, seats: number) => void | Promise<unknown>;
  onCancel: () => void;
  busy?: boolean;
  error?: string;
  idPrefix?: string;
}

export default function LinkEditor({
  open,
  service,
  blocks,
  draft,
  onChange,
  onSave,
  onCancel,
  busy = false,
  error,
  idPrefix = "link-editor",
}: LinkEditorProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const selectedBlock = blocks.find((block) => block.id === draft.blockId);
  const seats = draft.seatsText.trim() ? Number(draft.seatsText) : NaN;
  const validSeats = Number.isSafeInteger(seats) && seats >= 1 && seats <= 500;
  const inactive = service.cancelled || !!service.deletedAt;
  const canSave =
    !!selectedBlock && !selectedBlock.deletedAt && validSeats && !inactive;

  // Filtro de búsqueda para los bloqueos
  const filteredBlocks = blocks.filter((block) => {
    if (!searchQuery) return true;
    const text = `${block.code} ${block.title} ${block.departDate} ${block.returnDate} ${formatFlightDate(block.departDate)} ${formatFlightDate(block.returnDate)}`.toLowerCase();
    return text.includes(searchQuery.toLowerCase());
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && !busy) onCancel();
      }}
    >
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto sm:max-w-xl"
        onEscapeKeyDown={(event) => {
          if (busy) event.preventDefault();
        }}
        onInteractOutside={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="size-5" aria-hidden="true" />
            Vincular reserva · {service.avi}
          </DialogTitle>
          <DialogDescription>
            Busca y selecciona el bloqueo, luego confirma los pasajeros.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-5"
          aria-busy={busy}
          onSubmit={(event) => {
            event.preventDefault();
            if (!busy && canSave) void onSave(draft.blockId, seats);
          }}
        >
          <p className="break-words text-sm text-muted-foreground">
            {service.passenger || "Sin pasajero"} · Referencia:{" "}
            {service.reference || "Sin referencia"}
          </p>
          <fieldset disabled={busy || inactive} className="min-w-0 space-y-4">
            <legend className="sr-only">Vinculación de la reserva</legend>
            
            {/* BUSCADOR Y LISTA DE BLOQUEOS */}
            <div className="space-y-2 relative">
              <Label htmlFor={`${idPrefix}-search`}>Buscar Bloqueo</Label>
              
              {/* Input del buscador */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id={`${idPrefix}-search`}
                  type="text"
                  className="pl-9"
                  placeholder="Buscar por código, destino o fecha..."
                  value={isDropdownOpen ? searchQuery : (selectedBlock ? `${selectedBlock.code} · ${selectedBlock.title}` : "")}
                  onFocus={() => {
                    setIsDropdownOpen(true);
                    setSearchQuery("");
                  }}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onBlur={() => {
                 
                    setTimeout(() => setIsDropdownOpen(false), 200);
                  }}
                />
              </div>

          
              {isDropdownOpen && (
                <div className="absolute z-50 mt-1 max-h-60 w-full overflow-auto rounded-md border bg-popover text-popover-foreground shadow-md">
                  {filteredBlocks.length === 0 ? (
                    <div className="p-4 text-center text-sm text-muted-foreground">
                      No se encontraron bloqueos.
                    </div>
                  ) : (
                    <ul className="p-1">
                      {filteredBlocks.map((block) => (
                        <li
                          key={block.id}
                          className={`relative flex cursor-pointer select-none items-center rounded-sm px-2 py-2 text-sm outline-none hover:bg-accent hover:text-accent-foreground ${
                            block.deletedAt ? "opacity-50 cursor-not-allowed" : ""
                          } ${draft.blockId === block.id ? "bg-accent/50" : ""}`}
                          onClick={() => {
                            if (block.deletedAt) return;
                            onChange({ blockId: block.id });
                            setIsDropdownOpen(false);
                          }}
                        >
                          <div className="flex flex-col">
                            <span className="font-medium">{block.code} · {block.title}</span>
                            <span className="text-xs text-muted-foreground">
                              {formatFlightDate(block.departDate)} → {formatFlightDate(block.returnDate, "Sin regreso")}
                            </span>
                          </div>
                          {draft.blockId === block.id && (
                            <Check className="ml-auto size-4" />
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {!blocks.length && (
                <p className="text-sm text-muted-foreground">
                  No hay bloqueos disponibles para seleccionar.
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor={`${idPrefix}-seats`}>
                Cupos que ocupa esta reserva
              </Label>
              <Input
                id={`${idPrefix}-seats`}
                type="number"
                min={1}
                max={500}
                required
                value={draft.seatsText}
                onChange={(e) => onChange({ seatsText: e.target.value })}
                placeholder="Ej: 2"
              />
            </div>
          </fieldset>
          <p className="flex items-start gap-2 rounded-lg border bg-muted/50 p-3 text-sm text-muted-foreground">
            <AlertTriangle
              className="mt-0.5 size-4 shrink-0"
              aria-hidden="true"
            />
            Si la reserva tiene divisiones, revísalas después de cambiar su
            total. El servidor valida la vinculación y recalcula el inventario.
          </p>
          {inactive && (
            <p role="alert" className="text-sm text-destructive">
              No se puede vincular una reserva cancelada o eliminada.
            </p>
          )}
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={busy}
              onClick={onCancel}
            >
              <X className="size-4" aria-hidden="true" />
              Cancelar
            </Button>
            <Button type="submit" disabled={busy || !canSave}>
              <Save className="size-4" aria-hidden="true" />
              {busy ? "Guardando…" : "Vincular y confirmar cupos"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
