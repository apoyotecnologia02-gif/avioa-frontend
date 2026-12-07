"use client";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { toast } from "sonner";
import { useOffersWorkspace } from "../OffersWorkspaceProvider";
import { ConfirmButton } from "../shared/ConfirmButton";
import { OffersHistoryDialog } from "../history/OffersHistoryDialog";
import { ProductImportDialog } from "../imports/ProductImportDialog";
import { createNewOffer } from "@/lib/offers-manager.factory";
import { filterOffers } from "@/lib/offers-manager/offer-draft";
import { offerFromLabel } from "@/lib/offers-manager/format";
import {
  visibleBackup,
  readBackup,
  downloadFile,
} from "@/lib/offers-manager/backup";
import { offersManagerActions } from "@/lib/offers-manager-native";
import { errorText } from "@/lib/offers-manager/workspace-store";
import type { OfferDocument } from "@/lib/offers-manager/types";
export function OffersList() {
  const w = useOffersWorkspace(),
    [search, setSearch] = useState(""),
    [query, setQuery] = useState(""),
    [origin, setOrigin] = useState("TODOS"),
    [history, setHistory] = useState(false),
    [importing, setImporting] = useState(false),
    [backup, setBackup] = useState<string | null>(null),
    [backupError, setBackupError] = useState(""),
    input = useRef<HTMLInputElement>(null);
  if (!w.confirmed || !w.session) return null;
  const offers = w.confirmed.payload.offers as OfferDocument[],
    rows = filterOffers(offers, query, origin, "PRODUCTO"),
    session = w.session;
  const exportTechnical = async () => {
    try {
      const result = await offersManagerActions.exportFull();
      const url = URL.createObjectURL(result.blob),
        a = document.createElement("a");
      a.href = url;
      a.download = result.filename;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (e) {
      toast.error(errorText(e));
    }
  };
  return importing ? (
    <ProductImportDialog
      onClose={() => {
        setImporting(false);
        setSearch("");
        setQuery("");
        setOrigin("TODOS");
      }}
    />
  ) : (
    <section className="min-w-0 space-y-4" data-testid="native-offers-list">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Ofertas de Producto</h2>
          <p className="text-sm text-muted-foreground">
            Crea una oferta manualmente o importa sus planes desde texto o
            Excel.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            disabled={!session.canCreate || w.pending}
            onClick={() => w.store.openDraft(createNewOffer())}
          >
            ＋ Nueva oferta
          </Button>
          <Button
            variant="outline"
            disabled={w.pending}
            onClick={() => setImporting(true)}
          >
            Crear desde texto o Excel
          </Button>
          <Button
            variant="outline"
            onClick={() =>
              downloadFile(
                "AVIOA_OFERTAS_ENSAYO_" +
                  new Date().toISOString().slice(0, 10) +
                  ".json",
                JSON.stringify(visibleBackup(w.confirmed!.payload), null, 2),
              )
            }
          >
            Descargar respaldo
          </Button>
          <Button variant="outline" onClick={() => setHistory(true)}>
            Historial de cambios
          </Button>
        </div>
      </header>
      <div className="flex flex-col gap-3 rounded-lg border p-3 sm:flex-row">
        <Input
          aria-label="Buscar ofertas"
          placeholder="Buscar destino, origen, código u oferta…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onBlur={() => setQuery(search)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              setQuery(search);
              e.currentTarget.blur();
            }
          }}
        />
        <label className="sr-only" htmlFor="offers-origin">
          Origen
        </label>
        <select
          id="offers-origin"
          className="h-9 rounded-md border bg-background px-3 text-sm"
          value={origin}
          onChange={(e) => setOrigin(e.target.value)}
        >
          {["TODOS", "MDE", "BOG", "CLO", "CTG"].map((x) => (
            <option key={x} value={x}>
              {x === "TODOS" ? "Todos los orígenes" : x}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="offers-source">
          Fuente
        </label>
        <select
          id="offers-source"
          className="h-9 rounded-md border bg-background px-3 text-sm"
          value="PRODUCTO"
          onChange={() => setQuery(search)}
        >
          <option value="PRODUCTO">Ofertas de Producto</option>
        </select>
        <Button variant="outline" onClick={() => setQuery(search)}>
          Buscar
        </Button>
      </div>
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              {["Oferta", "Ruta", "Planes", "Desde", "Acciones"].map((h) => (
                <TableHead key={h}>{h}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((o) => (
              <TableRow key={o.id}>
                <TableCell className="min-w-52 max-w-md whitespace-normal">
                  <strong>{String(o.title)}</strong>
                  {o.defaultForDestination && (
                    <span className="block text-xs">
                      ⭐ Principal para el destino
                    </span>
                  )}
                  <span className="block break-all text-xs text-muted-foreground">
                    {o.id}
                    {o.source === "EXCEL_PRODUCTO_COMPLETO"
                      ? " · BOT, fila " + o.sourceRow
                      : o.source === "EXCEL_PRODUCTO_PUJ"
                        ? " · Hoja1, fila " + o.sourceRow
                        : o.workbookKey
                          ? " · Excel BOT!C" + o.sourceCampaignRow
                          : ""}
                  </span>
                </TableCell>
                <TableCell>
                  <strong>
                    {String(o.origin)} → {String(o.dest)}
                  </strong>
                  <span className="block text-xs">{String(o.destName)}</span>
                </TableCell>
                <TableCell>
                  {o.periods.length} duración(es)
                  <span className="block text-xs">
                    {o.variants.length} variantes
                  </span>
                </TableCell>
                <TableCell className="font-medium">
                  {offerFromLabel(o)}
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => w.store.openDraft(o)}
                    >
                      {session.canUpdate ? "Editar" : "Consultar"}
                    </Button>
                    <ConfirmButton
                      label="Eliminar"
                      disabled={!session.canDelete || w.pending}
                      question={`¿Eliminar «${o.title}» de las ofertas compartidas? La versión anterior permanecerá en el historial.`}
                      onConfirm={() => w.store.deleteOffer(o.id)}
                    />
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {!rows.length && (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center">
                  No se encontraron ofertas.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          {rows.length} ofertas en este filtro. Excel:{" "}
          {offers.filter((o) => o.workbookKey && !o.archived).length} registros
          vinculados. Presiona Enter o Buscar para aplicar los filtros.
        </p>
        <Button
          variant="outline"
          disabled={
            w.pending ||
            (!session.canCreate && !session.canUpdate && !session.canDelete)
          }
          onClick={() => input.current?.click()}
        >
          Importar respaldo JSON
        </Button>
        <input
          ref={input}
          className="sr-only"
          aria-label="Respaldo JSON"
          type="file"
          accept=".json,application/json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            try {
              const text = await f.text();
              readBackup(text, w.confirmed!.payload);
              setBackup(text);
              setBackupError("");
            } catch (err) {
              setBackupError(errorText(err));
            } finally {
              e.target.value = "";
            }
          }}
        />
      </div>
      {backupError && <p role="alert">{backupError}</p>}
      {backup && (
        <div className="space-y-2 rounded-md border p-4">
          <ConfirmButton
            label="Reemplazar con el respaldo"
            disabled={w.pending}
            question={`¿Reemplazar los ${offers.length} registros por las ofertas importadas?`}
            onConfirm={async () => {
              await w.store.savePayload(
                readBackup(backup, w.confirmed!.payload),
              );
              setBackup(null);
              toast.success("Respaldo guardado con una nueva revisión.");
            }}
          />
          <Button variant="ghost" onClick={() => setBackup(null)}>
            Cancelar importación
          </Button>
        </div>
      )}
      {session.canApprove && (
        <details>
          <summary className="cursor-pointer text-xs text-muted-foreground">
            Exportación técnica de migración
          </summary>
          <Button className="mt-2" variant="outline" onClick={exportTechnical}>
            Descargar NDJSON técnico completo
          </Button>
          <p className="text-xs">
            Distinto del respaldo visible JSON. Requiere permiso técnico.
          </p>
        </details>
      )}
      <OffersHistoryDialog open={history} onOpenChange={setHistory} />
    </section>
  );
}
