"use client";
import { Button } from '@/components/ui/button';
import type { CatalogStore, CatalogView } from '@/lib/offers-manager/catalog-store';

export function HunterSyncPanel({ store, view, canUpdate }: {
  store: CatalogStore; view: CatalogView; canUpdate: boolean;
}) {
  const s = view.status;
  const status = s?.running ? 'Sincronizando con el servidor…'
    : !s ? 'Consultando estado…'
    : !s.enabled ? 'Conector desactivado o sin configurar.'
    : 'Última sincronización: ' + (s.lastSuccessAt
      ? new Date(s.lastSuccessAt).toLocaleString('es-CO', { timeZone: 'America/Bogota' })
      : 'Todavía sin sincronizar');
  return <section className="space-y-2 rounded-lg border px-3 py-2" aria-label="Sincronización del cazador">
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="min-w-0">
        <h3 className="text-sm font-semibold">Sincronización del cazador</h3>
        <p className="text-xs text-muted-foreground">{status}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <details className="relative">
          <summary className="cursor-pointer text-xs text-muted-foreground">Historial</summary>
          <div className="absolute left-0 z-20 sm:left-auto sm:right-0 mt-2 max-h-48 w-72 max-w-[calc(100vw-3rem)] space-y-1 overflow-y-auto rounded-lg border bg-background p-3 text-xs shadow-lg">
            <p>{s?.totalRates || 0} tarifas conservadas · {s?.captures.length || 0} capturas</p>
            {s?.captures.map(c => <p key={c.date}>{c.date} · {c.rates} tarifas</p>)}
          </div>
        </details>
        <Button size="sm" disabled={!canUpdate || !s?.enabled || s.running || !!s.configurationError || view.syncPending} onClick={() => void store.sync()}>
          {view.syncPending ? 'Solicitando…' : 'Sincronizar ahora'}
        </Button>
        <Button size="sm" variant="outline" disabled={view.loading} onClick={() => void store.reload()}>Recargar catálogo</Button>
      </div>
    </div>
    {(s?.configurationError || s?.lastError) && <p role="alert" className="text-sm">{s.configurationError || s.lastError} Se conserva la última carga correcta.</p>}
    {view.statusError && <p className="text-xs text-muted-foreground">No se pudo actualizar el estado del conector. Se reintentará en segundo plano.</p>}
    {view.refreshReady && <p role="status" className="text-sm">Hay una nueva carga disponible. Recarga el catálogo para consultarla.</p>}
    {view.syncNotice && <p role="status" className="text-sm">{view.syncNotice}</p>}
  </section>;
}
