"use client";
import { useRef, useState } from "react";
import type { OfferRecord } from "@/lib/offers-manager-native";
import type { OfferDocument } from "@/lib/offers-manager/types";
import { createNewOffer } from "@/lib/offers-manager.factory";
import { asOffer, clone } from "@/lib/offers-manager/offer-draft";
import { errorText } from "@/lib/offers-manager/workspace-store";
import { Button } from "@/components/ui/button";
import {
  useOfferEditor,
  editorSteps,
} from "@/hooks/offers-manager/useOfferEditor";
import { GeneralStep } from "./offers/editor/GeneralStep";
import { DatesPricesStep } from "./offers/editor/DatesPricesStep";
import { ServicesChargesStep } from "./offers/editor/ServicesChargesStep";
import { PromotionsStep } from "./offers/editor/PromotionsStep";
import { MessagePreviewStep } from "./offers/editor/MessagePreviewStep";
import { ReviewStep } from "./offers/editor/ReviewStep";
import { ConfirmButton } from "./shared/ConfirmButton";
interface Props {
  onCancel: () => void;
  onSave: (offer: OfferRecord) => Promise<void>;
  initialOffer?: OfferRecord;
  controlledDraft?: OfferDocument;
  onMutate?: (fn: (o: OfferDocument) => void) => void;
  onDuplicate?: () => void;
  onDelete?: () => Promise<unknown>;
  canEdit?: boolean;
  canCreate?: boolean;
  canDelete?: boolean;
  pending?: boolean;
}
export function OffersNativeEditor({
  onCancel,
  onSave,
  initialOffer,
  controlledDraft,
  onMutate,
  onDuplicate,
  onDelete,
  canEdit = true,
  canCreate = false,
  canDelete = false,
  pending = false,
}: Props) {
  const [local, setLocal] = useState(() =>
      asOffer(initialOffer || createNewOffer()),
    ),
    [saving, setSaving] = useState(false),
    [error, setError] = useState(""),
    lock = useRef(false);
  const offer = controlledDraft || local,
    editor = useOfferEditor();
  const mutate = (fn: (o: OfferDocument) => void) => {
    if (!canEdit) return;
    if (onMutate) onMutate(fn);
    else
      setLocal((o) => {
        const next = clone(o);
        fn(next);
        return next;
      });
  };
  const save = async () => {
    if (lock.current || pending || !canEdit) return;
    lock.current = true;
    setSaving(true);
    setError("");
    try {
      await onSave(offer);
    } catch (e) {
      setError(errorText(e));
    } finally {
      lock.current = false;
      setSaving(false);
    }
  };
  const p =
      offer.periods.find((p) => p.id === editor.planId) || offer.periods[0],
    v =
      offer.variants.find(
        (v) => v.id === editor.variantId && v.periodId === p?.id,
      ) || offer.variants.find((v) => v.periodId === p?.id);
  return (
    <section className="min-w-0 space-y-5" data-testid="native-offer-editor">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="break-words text-xl font-semibold">
            {String(offer.title)}
          </h2>
          <p className="break-all text-sm text-muted-foreground">
            {offer.id} · Origen {String(offer.origin || "pendiente")} ·{" "}
            {offer.variants.length} variantes
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={!canEdit || saving || pending} onClick={save}>
            {saving || pending ? "Guardando…" : "Guardar cambios"}
          </Button>
          {onDelete && (
            <ConfirmButton
              disabled={!canDelete || saving || pending}
              label="Eliminar oferta"
              question={`¿Eliminar «${offer.title}» de las ofertas compartidas? La versión anterior permanecerá en el historial.`}
              onConfirm={onDelete}
            />
          )}
          <Button variant="outline" onClick={onCancel}>
            Volver al catálogo
          </Button>
        </div>
      </header>
      <p className="rounded-lg border bg-muted/30 p-3 text-sm">
        Trabaja de izquierda a derecha. Puedes guardar la oferta incompleta y
        continuar después. Los identificadores se generan automáticamente.
      </p>
      {!canEdit && (
        <p role="status">
          No tienes permiso para modificar esta oferta. Puedes consultar sus
          datos y mensajes.
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-md border border-destructive p-3">
          {error}
        </p>
      )}
      <nav className="flex flex-wrap gap-2" aria-label="Pasos del editor">
        {editorSteps.map(([key, label]) => (
          <Button
            key={key}
            variant={editor.step === key ? "default" : "outline"}
            aria-current={editor.step === key ? "step" : undefined}
            onClick={() => editor.setStep(key)}
          >
            {label}
          </Button>
        ))}
      </nav>
      {editor.step === "general" && (
        <GeneralStep offer={offer} mutate={mutate} disabled={!canEdit} />
      )}
      {editor.step === "planes" && (
        <DatesPricesStep
          offer={offer}
          mutate={mutate}
          disabled={!canEdit}
          editor={editor}
        />
      )}
      {editor.step === "servicios" && (
        <ServicesChargesStep
          offer={offer}
          mutate={mutate}
          disabled={!canEdit}
          selected={editor.chargeId}
          select={editor.setChargeId}
        />
      )}
      {editor.step === "promos" && (
        <PromotionsStep
          offer={offer}
          mutate={mutate}
          disabled={!canEdit}
          selected={editor.promoId}
          select={editor.setPromoId}
        />
      )}
      {editor.step === "mensaje" && (
        <MessagePreviewStep
          offer={offer}
          mutate={mutate}
          disabled={!canEdit}
          variantId={v?.id}
        />
      )}
      {editor.step === "revision" && (
        <ReviewStep
          offer={offer}
          save={save}
          duplicate={() => onDuplicate?.()}
          canSave={canEdit}
          canCreate={canCreate && !!onDuplicate}
          pending={saving || pending}
        />
      )}
    </section>
  );
}
