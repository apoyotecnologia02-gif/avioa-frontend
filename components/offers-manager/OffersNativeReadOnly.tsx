"use client";
import { Button } from "@/components/ui/button";
import { useOffersWorkspace } from "./OffersWorkspaceProvider";
import { WorkspaceRecoveryDialog } from "./shared/WorkspaceRecoveryDialog";
import { OffersList } from "./offers/OffersList";
import { OffersNativeEditor } from "./OffersNativeEditor";
import { duplicateOffer } from "@/lib/offers-manager/offer-draft";
/** Existing component name retained for callers; the workspace is now fully native and editable. */
export function OffersNativeReadOnly() {
  const w = useOffersWorkspace();
  if (w.phase === "loading")
    return <p role="status">Cargando sesión y ofertas compartidas…</p>;
  if (w.phase === "error" || !w.confirmed || !w.session)
    return (
      <div className="space-y-3">
        <p role="alert">{w.error || "No se pudo cargar el gestor."}</p>
        <Button onClick={() => w.store.boot()}>Reintentar carga</Button>
      </div>
    );
  const existed =
      w.draft && w.confirmed.payload.offers.some((o) => o.id === w.draft!.id),
    canEdit = existed ? w.session.canUpdate : w.session.canCreate;
  return (
    <div className="min-w-0 space-y-4">
      <WorkspaceRecoveryDialog />
      {w.editorOpen && w.draft ? (
        <OffersNativeEditor
          key={w.editorKey}
          controlledDraft={w.draft}
          initialOffer={w.draft}
          onMutate={(fn) => w.store.updateDraft(fn)}
          onCancel={() => w.store.closeEditor()}
          onSave={async () => {
            await w.store.saveDraft();
          }}
          onDuplicate={() => w.store.openDraft(duplicateOffer(w.draft!))}
          onDelete={async () => {
            await w.store.deleteOffer(w.draft!.id);
          }}
          canEdit={canEdit}
          canCreate={w.session.canCreate}
          canDelete={w.session.canDelete}
          pending={w.pending}
        />
      ) : (
        <OffersList key={w.reloadKey} />
      )}
    </div>
  );
}
