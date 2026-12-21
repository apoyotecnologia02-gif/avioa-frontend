import { FileText, ImageIcon, Paperclip, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import type { Attachment, FileActions } from "./types";
import { useState, useEffect } from "react"
import { api } from "@/lib/axios";
interface Props extends FileActions {
  files: Attachment[];
  readOnly: boolean;
  canDelete: boolean;
  previewUrl?: (file: Attachment) => string | undefined;
}
const size = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export function AdjuntosProveedor(p: Props) {
  
  const [perms, setPerms] = useState<{
    canEdit: boolean;
    canDelete: boolean;
  } | null>(null);
  
  useEffect(() => {
    api.get("/directorio/can-see-credentials")
      .then(({ data }) => setPerms({ canEdit: data.canEdit, canDelete: data.canDelete }))
      .catch(() => setPerms({ canEdit: false, canDelete: false }));
  }, []);

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <h4 className="flex items-center gap-2 text-sm font-semibold">
          <Paperclip className="h-4 w-4" />
          Fotos y documentos
        </h4>
        <Label htmlFor="provider-files" className="flex items-center gap-2">
          <Upload className="h-4 w-4" />
          Adjuntar
        </Label>
        <Input
          id="provider-files"
          type="file"
          multiple
          disabled={p.readOnly}
          accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx,.csv"
          onChange={(e) => {
            const files = Array.from(e.currentTarget.files ?? []);
            if (files.length) p.onUpload(files);
            e.currentTarget.value = "";
          }}
        />
        {!p.files.length ? (
          <div className="rounded-lg border border-dashed p-4 text-center text-muted-foreground">
            <ImageIcon className="mx-auto mb-2 h-6 w-6" />
            <p className="text-sm">Aún no hay material adjunto</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            {p.files.map((file) => {
              const preview = p.previewUrl?.(file);
              return (
                <div
                  key={file.id}
                  className="min-w-0 overflow-hidden rounded-lg border"
                >
                  {file.contentType.startsWith("image/") && (
                    <Button
                      variant="ghost"
                      className="h-auto w-full p-0"
                      onClick={() => p.onPreview(file)}
                      aria-label={"Ver " + file.fileName}
                    >
                      {preview ? (
                        <img
                          src={preview}
                          alt={file.fileName}
                          className="h-28 w-full object-cover"
                        />
                      ) : (
                        <ImageIcon className="m-4 h-8 w-8" />
                      )}
                    </Button>
                  )}
                  <div className="flex items-center gap-1 p-2">
                    <FileText className="h-4 w-4 shrink-0" />
                    <Button
                      variant="link"
                      className="h-auto min-w-0 flex-1 flex-col items-start p-0 text-left"
                      onClick={() => p.onDownload(file)}
                    >
                      <span className="w-full truncate text-xs">
                        {file.fileName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {size(file.size)}
                      </span>
                    </Button>
                    {perms?.canDelete && (
                    <Button
                      size="icon"
                      variant="ghost"
                      disabled={!p.canDelete}
                      onClick={() => p.onRemove(file)}
                      aria-label={"Eliminar " + file.fileName}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <p className="text-xs text-muted-foreground">
          PDF, JPG, PNG, WebP, Word, Excel o CSV; máximo 20 MB por archivo.
        </p>
      </CardContent>
    </Card>
  );
}
