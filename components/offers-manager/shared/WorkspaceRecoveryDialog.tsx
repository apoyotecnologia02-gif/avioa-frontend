"use client";
import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { downloadFile } from "@/lib/offers-manager/backup";
import { useOffersWorkspace } from "../OffersWorkspaceProvider";
import { errorText } from "@/lib/offers-manager/workspace-store";
import { toast } from "sonner";
export function WorkspaceRecoveryDialog() {
  const w = useOffersWorkspace(),
    [open, setOpen] = useState(false),
    [reloadError, setReloadError] = useState("");
  useEffect(() => {
    if (w.error && w.confirmed) setOpen(true);
  }, [w.error, w.confirmed]);
  return (
    <>
      <div
        role="status"
        aria-live="polite"
        className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-muted/30 p-3 text-sm"
      >
        <span>
          {w.pending
            ? "Guardando cambios compartidos…"
            : w.error && w.confirmed
              ? "⚠ Cambios SIN guardar · " + w.error
              : w.confirmed
                ? "✓ Guardado compartido · versión " +
                  w.confirmed.revision +
                  (w.dirty ? " · borrador con cambios sin guardar" : "")
                : "Cargando datos compartidos…"}
        </span>
        {w.teamChange && (
          <Button
            variant="outline"
            disabled={w.pending}
            onClick={() => {
              if (w.draft) setOpen(true);
              else
                void w.store.reload().catch((e) => toast.error(errorText(e)));
            }}
          >
            ↻ Hay cambios del equipo
          </Button>
        )}
        {w.error && w.confirmed && (
          <Button variant="outline" onClick={() => setOpen(true)}>
            Recuperar cambios
          </Button>
        )}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {w.error
                ? "No se confirmó el guardado"
                : "Hay cambios del equipo"}
            </DialogTitle>
            <DialogDescription>
              {w.conflict
                ? "No se pudo combinar el guardado con los cambios del equipo. Descarga tu copia y recarga para comparar. No se sobrescribieron sus cambios."
                : "Puedes seguir editando y guardar sin recargar: las ofertas distintas se combinan al guardar. Si modificaron la misma oferta u otros datos compartidos incompatibles, se pedirá revisar el conflicto. Descarga una copia antes de recargar; recargar descarta el borrador local."}
            </DialogDescription>
          </DialogHeader>
          {reloadError && <p role="alert">{reloadError}</p>}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() =>
                downloadFile(
                  "AVIOA_cambios_sin_guardar.json",
                  JSON.stringify(w.store.recoveryPayload(), null, 2),
                )
              }
            >
              Descargar mis cambios
            </Button>
            <Button
              disabled={w.pending}
              onClick={async () => {
                try {
                  await w.store.reload();
                  setOpen(false);
                } catch (e) {
                  setReloadError(errorText(e));
                }
              }}
            >
              Recargar datos compartidos
            </Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Seguir revisando
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
