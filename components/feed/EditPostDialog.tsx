"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getRecognizedUsers,
  haveSameUserIds,
  uniqueIds,
} from "@/lib/feed-recognition";
import { POST_TYPE_LABELS } from "@/lib/feed-reactions";
import { useFeedStore } from "@/store/feedStore";
import type {
  FeedAuthor,
  FeedPost,
  UpdatePostInput,
} from "@/types/feed.types";
import { RecognitionUserPicker } from "./RecognitionUserPicket";
import { RichTextEditor } from "./RichTextEditor";

interface EditPostDialogProps {
  post: FeedPost;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function EditPostDialog({
  post,
  open,
  onOpenChange,
}: EditPostDialogProps) {
  const updatePost = useFeedStore((s) => s.updatePost);

  const isRecognition = post.type === "RECOGNITION";

  const initialRecognized = useMemo(
    () => (isRecognition ? getRecognizedUsers(post) : []),
    [isRecognition, post],
  );
  const initialRecognizedIds = useMemo(
    () => uniqueIds(initialRecognized.map((u) => u.userId)),
    [initialRecognized],
  );

  const [content, setContent] = useState(post.content ?? "");
  const [recognizedUsers, setRecognizedUsers] =
    useState<FeedAuthor[]>(initialRecognized);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setContent(post.content ?? "");
    setRecognizedUsers(isRecognition ? getRecognizedUsers(post) : []);
  }, [open, post, isRecognition]);

  const plainText = content
    .replace(/<[^>]*>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();

  const hasContent = plainText.length > 0 || (post.attachments?.length ?? 0) > 0;
  const nextRecognizedIds = useMemo(
    () => uniqueIds(recognizedUsers.map((u) => u.userId)),
    [recognizedUsers],
  );
  const recognitionChanged =
    isRecognition &&
    !haveSameUserIds(initialRecognizedIds, nextRecognizedIds);
  const contentChanged = content.trim() !== (post.content ?? "").trim();
  const hasChanges = contentChanged || recognitionChanged;
  const missingRecognition = isRecognition && nextRecognizedIds.length === 0;

  const canSave = hasContent && hasChanges && !missingRecognition && !submitting;

  const handleSave = async () => {
    if (missingRecognition) {
      toast.error("Debes mantener al menos un colaborador reconocido");
      return;
    }
    if (!canSave) return;

    const payload: UpdatePostInput = {};
    if (contentChanged) {
      payload.content = content.trim();
    }
    if (recognitionChanged) {
      payload.recognizedUserIds = nextRecognizedIds;
    }

    setSubmitting(true);
    try {
      await updatePost(post.feedPostId, payload);
      toast.success("Publicación actualizada");
      onOpenChange(false);
    } catch (error) {
      console.error("Error actualizando publicación:", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar la publicación",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !submitting && onOpenChange(next)}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Editar {POST_TYPE_LABELS[post.type].toLowerCase()}</DialogTitle>
          <DialogDescription>
            {isRecognition
              ? "Actualiza el mensaje o la lista de colaboradores reconocidos."
              : "Modifica el contenido de tu publicación."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-1">
          {isRecognition && (
            <div className="space-y-2 rounded-xl border border-amber-200/60 bg-amber-50/40 p-3 dark:border-amber-900/40 dark:bg-amber-950/15">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-medium text-amber-800 dark:text-amber-300">
                  🏆 Colaboradores reconocidos
                </p>
                {missingRecognition && (
                  <p className="text-[11px] font-medium text-destructive">
                    Mínimo 1 requerido
                  </p>
                )}
              </div>
              <RecognitionUserPicker
                value={recognizedUsers}
                onChange={setRecognizedUsers}
                disabled={submitting}
                inDialog
                placeholder="Buscar y agregar colaboradores"
              />
              {missingRecognition && (
                <p className="text-xs text-destructive">
                  Debes mantener al menos un colaborador reconocido para guardar
                  los cambios.
                </p>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Contenido
            </label>
            <RichTextEditor
              value={content}
              onChange={setContent}
              disabled={submitting}
              placeholder="Escribe tu mensaje…"
              className="min-h-[110px]"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="ghost"
            disabled={submitting}
            onClick={() => onOpenChange(false)}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            disabled={!canSave}
            onClick={handleSave}
            className="gap-1.5"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Guardar cambios
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
