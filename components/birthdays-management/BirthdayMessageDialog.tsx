"use client";

import { useEffect, useMemo, useState } from "react";
import { Loader2, PartyPopper, Save, Trash2, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { applyPlaceholders } from "@/lib/birthdays/apply-placeholders";
import { MonthBirthday } from "@/hooks/useBirthdayMonth";

const MAX_LEN = 5000;

interface Props {
  birthday: MonthBirthday;
  year: number;
  open: boolean;
  onClose: () => void;
  onSave: (userId: string, content: string) => Promise<boolean>;
  onDelete: (userId: string) => Promise<boolean>;
}

export function BirthdayMessageDialog({
  birthday,
  year,
  open,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isPublished = !!birthday.publishedPost;
  const isLocked = isPublished || birthday.alreadyPassed;
  const initial = birthday.scheduledMessage?.content ?? "";

  useEffect(() => {
    if (open) setContent(birthday.scheduledMessage?.content ?? "");
  }, [open, birthday.userId, birthday.scheduledMessage?.content]);

  const preview = useMemo(
    () =>
      applyPlaceholders(content, {
        name: birthday.name,
        department: birthday.department,
        position: birthday.position,
      }),
    [content, birthday.name, birthday.department, birthday.position],
  );

  const handleSave = async () => {
    if (isLocked) return;
    if (!content.trim()) {
      toast.error("El mensaje no puede estar vacío.");
      return;
    }
    if (content.length > MAX_LEN) {
      toast.error(`El mensaje supera los ${MAX_LEN} caracteres.`);
      return;
    }
    setSaving(true);
    const ok = await onSave(birthday.userId, content.trim());
    setSaving(false);
    if (ok) toast.success("Mensaje guardado");
    else toast.error("No se pudo guardar el mensaje");
  };

  const handleDelete = async () => {
    if (!birthday.scheduledMessage || isLocked) return;
    setDeleting(true);
    const ok = await onDelete(birthday.userId);
    setDeleting(false);
    if (ok) toast.success("Mensaje eliminado");
    else toast.error("No se pudo eliminar el mensaje");
  };

  const dirty = content !== initial;

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12">
              <AvatarImage
                src={birthday.avatarUrl ?? undefined}
                alt={birthday.name}
              />
              <AvatarFallback>{getInitials(birthday.name)}</AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <DialogTitle className="truncate">{birthday.name}</DialogTitle>
              <DialogDescription className="truncate">
                Día {birthday.day} · {birthday.department ?? "Sin departamento"}
                {birthday.position ? ` · ${birthday.position}` : ""}
              </DialogDescription>
            </div>
            <StatusPill birthday={birthday} />
          </div>
        </DialogHeader>

        {/* Aviso si ya pasó / publicado */}
        {isPublished && (
          <div className="rounded-md border border-emerald-500/30 bg-emerald-500/5 p-3 text-sm">
            <p className="font-medium text-emerald-700 dark:text-emerald-400">
              Mensaje publicado en el feed
            </p>
            <p className="text-muted-foreground mt-1 whitespace-pre-wrap">
              {birthday.publishedPost!.content}
            </p>
            <a
              href={`/dashboard`}
              className="text-xs text-primary hover:underline mt-2 inline-block"
            >
              Ver en el feed →
            </a>
          </div>
        )}

        {!isPublished && birthday.alreadyPassed && (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-3 text-sm">
            <p className="font-medium text-destructive">
              Este cumpleaños ya pasó y no se publicó
            </p>
            <p className="text-muted-foreground mt-1">
              No se puede preparar ni editar el mensaje para este año.
            </p>
          </div>
        )}

        {/* Editor */}
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="birthday-message">Mensaje de cumpleaños</Label>
              <span
                className={`text-xs ${
                  content.length > MAX_LEN
                    ? "text-destructive"
                    : "text-muted-foreground"
                }`}
              >
                {content.length}/{MAX_LEN}
              </span>
            </div>
            <Textarea
              id="birthday-message"
              value={content}
              onChange={(e) => setContent(e.target.value)}
              disabled={isLocked}
              placeholder={`Ej: 🎂 ¡Feliz cumpleaños, {name}! Que este año esté lleno de éxitos.`}
              className="min-h-[140px] resize-y font-mono text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Puedes usar{" "}
              {/* <code className="bg-muted px-1 rounded">{"{firstName}"}</code>,{" "} */}
              <code className="bg-muted px-1 rounded">{"{name}"}</code>,{" "}
              {/* <code className="bg-muted px-1 rounded">{"{department}"}</code> y{" "} */}
              <code className="bg-muted px-1 rounded">{"{position}"}</code>.
            </p>
          </div>

          {content.trim() && (
            <div className="flex flex-col gap-2">
              <Label className="text-muted-foreground">Vista previa</Label>
              <div className="rounded-md border bg-muted/30 p-3 text-sm whitespace-pre-wrap">
                {preview}
              </div>
            </div>
          )}
        </div>

        {/* Acciones */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-2 pt-2">
          <div>
            {birthday.scheduledMessage && !isLocked && (
              <Button
                variant="ghost"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={handleDelete}
                disabled={deleting || saving}
              >
                {deleting ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-2" />
                )}
                Eliminar mensaje
              </Button>
            )}
          </div>
          <div className="flex items-center gap-2 justify-end">
            <Button variant="outline" onClick={onClose} disabled={saving}>
              {isLocked ? "Cerrar" : "Cancelar"}
            </Button>
            {!isLocked && (
              <Button
                onClick={handleSave}
                disabled={saving || deleting || !dirty}
              >
                {saving ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                Guardar mensaje
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function StatusPill({ birthday }: { birthday: MonthBirthday }) {
  if (birthday.publishedPost)
    return (
      <Badge
        variant="outline"
        className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
      >
        Publicado
      </Badge>
    );
  if (birthday.scheduledMessage)
    return (
      <Badge
        variant="outline"
        className="border-amber-500/40 text-amber-600 dark:text-amber-400"
      >
        Preparado
      </Badge>
    );
  return <Badge variant="secondary">Sin preparar</Badge>;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");
}
