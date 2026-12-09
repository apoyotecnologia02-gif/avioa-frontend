import { Paperclip, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Selector } from "./Selector";
import { CATEGORIES, CONNECTIVITY, STATUSES } from "./constants";
import { connectivityOther, connectivityToggle, parseConnectivity } from "./selectors";
import type { ProviderDraft } from "./types";

interface Props {
  open: boolean;
  mode: "new" | "edit";
  draft: ProviderDraft;
  files: File[];
  readOnly: boolean;
  error?: string;
  onChange: (draft: ProviderDraft) => void;
  onFiles: (files: File[]) => void;
  onClose: () => void;
  onSave: () => void;
}

export function ModalNuevoProveedor(p: Props) {
  const d = p.draft;
  const field = (key: keyof ProviderDraft, value: string) => p.onChange({ ...d, [key]: value });
  
  const selected = parseConnectivity(d.connectivity);
  const other = selected.some((v) => v.startsWith("OTRO:"));
  
  const input = (key: keyof ProviderDraft, label: string, type = "text") => (
    <div key={key} className="space-y-1.5">
      <Label htmlFor={"provider-" + key} className="text-foreground">{label}</Label>
      <Input
        id={"provider-" + key}
        type={type}
        required={key === "company"}
        value={String(d[key] ?? "")}
        onChange={(e) => field(key, e.target.value)}
        className="bg-background border-border text-foreground"
      />
    </div>
  );
  
  const area = (key: keyof ProviderDraft, label: string, rows = 3) => (
    <div className="space-y-1.5">
      <Label htmlFor={"provider-" + key} className="text-foreground">{label}</Label>
      <Textarea
        id={"provider-" + key}
        rows={rows}
        value={String(d[key] ?? "")}
        onChange={(e) => field(key, e.target.value)}
        className="bg-background border-border text-foreground"
      />
    </div>
  );

  return (
    <Dialog open={p.open} onOpenChange={(open) => { if (!open) p.onClose(); }}>
      <DialogContent className="max-h-[94dvh] overflow-y-auto sm:max-w-2xl bg-background border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">{p.mode === "new" ? "Agregar proveedor" : "Editar proveedor"}</DialogTitle>
          <DialogDescription className="text-muted-foreground">Completa lo confirmado y deja el resto para validar.</DialogDescription>
        </DialogHeader>
        <form className="space-y-5" onSubmit={(e) => { e.preventDefault(); p.onSave(); }}>
          <h3 className="text-sm font-semibold text-foreground">Contacto principal</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {([ ["company", "Empresa / entidad *"], ["nit", "NIT"], ["address", "Dirección"], ["country", "País / región"], ["contact", "Persona de contacto"], ["role", "Cargo"], ["email", "Correo electrónico"], ["phone", "Teléfono"], ["whatsapp", "WhatsApp"], ["website", "Página web"] ] as [keyof ProviderDraft, string][]).map(([key, label]) => input(key, label))}
            <Selector
              id="provider-category"
              label="Tipo de proveedor"
              value={d.category}
              placeholder="Selecciona un tipo"
              options={CATEGORIES}
              onChange={(v) => field("category", v)}
            />
          </div>
          <h3 className="text-sm font-semibold text-foreground">Contactos de emergencia</h3>
          <div className="grid gap-3 sm:grid-cols-3">
            {input("emergencyEmail", "Correo de emergencia")}
            {input("emergencyPhone", "Teléfono de emergencia")}
            {input("emergencyWhatsapp", "WhatsApp de emergencia")}
          </div>
          {area("emergencyAdditional", "Otros contactos de emergencia")}
          {area("paymentMethods", "Medios de pago", 2)}
          
          <fieldset className="space-y-3 rounded-lg border border-border p-3">
            <legend className="px-1 text-sm font-semibold text-foreground">Conectividad</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {CONNECTIVITY.map((option) => (
                <div key={option} className="flex items-center gap-2">
                  <Checkbox
                    id={"connect-" + option}
                    checked={option === "OTRO" ? other : selected.includes(option)}
                    onCheckedChange={(v) => field("connectivity", connectivityToggle(d.connectivity, option, v === true))}
                  />
                  <Label htmlFor={"connect-" + option} className="text-foreground">{option}</Label>
                </div>
              ))}
            </div>
            {other && (
              <Input
                aria-label="Otra conectividad"
                placeholder="Especifica la conectividad"
                value={selected.find((v) => v.startsWith("OTRO:"))?.slice(5).trim() ?? ""}
                onChange={(e) => field("connectivity", connectivityOther(d.connectivity, e.target.value))}
                className="bg-background border-border text-foreground"
              />
            )}
          </fieldset>
          
          <div className="grid gap-3 sm:grid-cols-2">
            <Selector id="provider-status" label="Estado" value={d.status} options={STATUSES} onChange={(status) => p.onChange({ ...d, status, stage: status === "Conectado" ? "Activo" : "En proceso" })} />
            <Selector id="provider-priority" label="Prioridad" value={d.priority} options={["Alta", "Media", "Baja"]} onChange={(v) => field("priority", v)} />
            <Selector id="provider-credit" label="¿Tiene crédito?" value={d.creditAvailable} options={["Por confirmar", "Sí", "No"]} onChange={(v) => p.onChange({ ...d, creditAvailable: v as ProviderDraft["creditAvailable"] })} />
            {d.creditAvailable === "Sí" && input("creditAmount", "¿Cuánto?")}
          </div>
          {area("notes", "Observaciones")}
          
          <h3 className="text-sm font-semibold text-foreground">Acuerdo y seguimiento</h3>
          {area("commercialConditions", "Condiciones comerciales", 2)}
          <div className="grid gap-3 sm:grid-cols-[1fr_190px]">
            {input("nextAction", "Próximo paso")}
            {input("nextActionDate", "Fecha de seguimiento", "date")}
          </div>
          
          <div className="space-y-2 rounded-lg border border-dashed border-border p-3">
            <Label htmlFor="pending-files" className="flex items-center gap-2 text-foreground">
              <Paperclip className="h-4 w-4" /> Adjuntar tarifas, tarjeta o documentos
            </Label>
            <Input
              id="pending-files"
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png,.webp,.doc,.docx,.xls,.xlsx,.csv"
              onChange={(e) => p.onFiles(Array.from(e.target.files ?? []))}
              className="bg-background border-border text-foreground"
            />
          </div>
          {p.error && <p role="alert" className="text-sm text-destructive">{p.error}</p>}
          
          <DialogFooter>
            <Button type="button" variant="outline" onClick={p.onClose} className="border-border">Cancelar</Button>
            <Button type="submit" disabled={p.readOnly || !d.company.trim() || !d.category}>
              <Save className="mr-2 h-4 w-4" /> {p.mode === "new" ? "Guardar proveedor" : "Guardar cambios"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}