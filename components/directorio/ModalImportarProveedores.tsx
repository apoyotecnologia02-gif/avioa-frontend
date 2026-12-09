import { AlertTriangle, CheckCircle2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { directoryFields, previewContacts, providerTypes, type ImportContact } from "./import-utils";
import type { ImportState, Lead } from "./types";

interface Props {
  state: ImportState;
  existing: Lead[];
  onClose: () => void;
  onReadFile: (file: File) => void;
  onSheet: (name: string) => void;
  onAllFields: (value: boolean) => void;
  onChosen: (index: number, value: boolean) => void;
  onRow: (index: number, row: ImportContact) => void;
  onSave: () => void;
}

export function ModalImportarProveedores(p: Props) {
  const s = p.state,
    preview = previewContacts(s.rows, p.existing),
    selected = s.rows.filter((_, i) => s.chosen[i] && !preview[i]?.duplicate && !preview[i]?.errors.length);
    
  const short = ["company", "category", "contact", "email", "phone", "whatsapp", "website", "country", "notes"];
  
  const fields = s.allFields
    ? directoryFields.filter(([, key]) => key !== "status")
    : directoryFields.filter(([, key]) => short.includes(key)).sort((a, b) => short.indexOf(a[1]) - short.indexOf(b[1]));

  return (
    <Dialog open={s.open} onOpenChange={(open) => { if (!open && !s.busy) p.onClose(); }}>
      <DialogContent className="flex max-h-[94dvh] flex-col overflow-hidden sm:max-w-6xl bg-background border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">Importar contactos</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Excel, CSV o foto de tarjetas y folletos. Revisa y corrige los datos antes de guardar.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Label htmlFor="import-file" className="flex items-center gap-2 text-foreground">
            <Upload className="h-4 w-4" /> Seleccionar archivo
          </Label>
          <Input
            id="import-file"
            type="file"
            accept=".xlsx,.xls,.csv,.jpg,.jpeg,.png,.webp"
            disabled={s.busy}
            onChange={(e) => {
              const file = e.currentTarget.files?.[0];
              if (file) p.onReadFile(file);
              e.currentTarget.value = "";
            }}
            className="bg-background border-border text-foreground"
          />
          <p className="text-xs text-muted-foreground">
            {s.filename || "Hasta 100 contactos y 5 MB por archivo."}
          </p>
          {s.sheetNames.length > 1 && (
            <Select value={s.sheetName} onValueChange={p.onSheet} disabled={s.busy}>
              <SelectTrigger aria-label="Hoja" className="bg-background border-border text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {s.sheetNames.map((name) => (
                  <SelectItem key={name} value={name}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          
          {s.busy && <p role="status" className="text-foreground">Procesando archivo…</p>}
          {s.error && <p role="alert" className="text-sm text-destructive">{s.error}</p>}
          
          {s.warnings.length > 0 && (
            <div className="rounded-lg bg-amber-500/10 border border-amber-500/20 p-3 text-sm text-amber-700 dark:text-amber-400">
              <p className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" /> Revisa la lectura de la imagen
              </p>
              {s.warnings.map((warning, i) => <p key={i}>{warning}</p>)}
            </div>
          )}
          {s.result && (
            <div role="status" className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-3 text-sm text-emerald-700 dark:text-emerald-400">
              <p className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4" /> {s.result.created.length} contactos creados · {s.result.skipped.length} duplicados omitidos
              </p>
              {s.result.skipped.length > 0 && <p>{s.result.skipped.join(", ")}</p>}
            </div>
          )}
        </div>
        
        {s.rows.length > 0 && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-foreground">
              <p>{s.rows.length} contactos · {selected.length} seleccionados · {preview.filter((v) => v.duplicate).length} duplicados</p>
              <div className="flex items-center gap-2">
                <Checkbox id="import-all-fields" checked={s.allFields} onCheckedChange={(v) => p.onAllFields(v === true)} />
                <Label htmlFor="import-all-fields" className="text-foreground">Ver todas las columnas</Label>
              </div>
            </div>
            <div className="min-h-0 flex-1 overflow-auto rounded-lg border border-border">
              <Table>
                <TableHeader>
                  <TableRow className="border-border hover:bg-transparent">
                    <TableHead className="text-foreground">Importar</TableHead>
                    <TableHead className="min-w-44 text-foreground">Revisión</TableHead>
                    {fields.map(([label, key]) => (
                      <TableHead key={key} className="min-w-52 text-foreground">{label}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {s.rows.map((row, i) => (
                    <TableRow key={i} className={`border-border ${preview[i]?.duplicate ? "bg-amber-500/5" : ""}`}>
                      <TableCell>
                        <Checkbox
                          aria-label={`Importar fila ${i + 1}`}
                          checked={!!s.chosen[i] && !preview[i]?.duplicate && !preview[i]?.errors.length}
                          disabled={s.busy || !!preview[i]?.duplicate || !!preview[i]?.errors.length}
                          onCheckedChange={(v) => p.onChosen(i, v === true)}
                        />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {preview[i]?.duplicate || preview[i]?.errors.join(". ") || "Nuevo · En proceso"}
                      </TableCell>
                      {fields.map(([label, key]) => (
                        <TableCell key={key}>
                          {key === "category" ? (
                            <Select value={row.category} disabled={s.busy} onValueChange={(category) => p.onRow(i, { ...row, category })}>
                              <SelectTrigger aria-label={`${label}, fila ${i + 1}`} className="bg-background border-border text-foreground">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {!providerTypes.includes(row.category) && row.category && (
                                  <SelectItem value={row.category}>{row.category}</SelectItem>
                                )}
                                {providerTypes.map((v) => <SelectItem key={v} value={v}>{v}</SelectItem>)}
                              </SelectContent>
                            </Select>
                          ) : (
                            <Input
                              aria-label={`${label}, fila ${i + 1}`}
                              disabled={s.busy}
                              value={String(row[key] || "")}
                              onChange={(e) => p.onRow(i, { ...row, [key]: e.target.value })}
                              className="bg-background border-border text-foreground"
                            />
                          )}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </>
        )}
        <DialogFooter>
          <Button disabled={s.busy} variant="outline" onClick={p.onClose} className="border-border">
            {s.result ? "Cerrar" : "Cancelar"}
          </Button>
          {s.rows.length > 0 && (
            <Button disabled={s.busy || !selected.length} onClick={p.onSave}>
              Guardar {selected.length} contactos nuevos
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}