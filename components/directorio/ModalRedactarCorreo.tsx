import { Copy, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Selector } from "./Selector";
import { emailTemplates, fieldLabels, gmailComposeUrl } from "./email-templates";
import type { EmailDraft, Lead } from "./types";

// Cambiamos la interfaz para recibir los datos planos (más fácil de pasar desde page.tsx)
interface Props {
  open: boolean;
  templateId: string;
  audience: string;
  providerId: string;
  values: Record<string, string>;
  draft: EmailDraft;
  notice: string;
  leads: Lead[];
  onClose: () => void;
  onAudience: (value: string) => void;
  onTemplate: (id: string) => void;
  onProvider: (id: string) => void;
  onValue: (key: string, value: string) => void;
  onDraft: (draft: EmailDraft) => void;
  onCopy: (value: string) => void;
}

export function ModalRedactarCorreo(p: Props) {
  const template = emailTemplates.find((t) => t.id === p.templateId);
  if (!template) return null;

  const fields = Array.from(new Set(["empresa", "contacto", ...template.fields, "firma"]));

  return (
    <Dialog open={p.open} onOpenChange={(open) => { if (!open) p.onClose(); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-5xl bg-background border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">Redacta tu correo</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Elige una plantilla, completa los datos y revisa el correo antes de abrirlo en Gmail.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 lg:grid-cols-2">
          <section className="space-y-4">
            <div className="space-y-3 rounded-xl border border-border p-4 bg-card">
              <h3 className="font-semibold text-foreground">1. Selecciona el caso</h3>
              <Selector
                id="email-audience"
                label="Tipo de destinatario"
                value={p.audience}
                options={["Todos", "Equipo interno", "Hoteles y operadores", "Equipo y proveedores"]}
                onChange={p.onAudience}
              />
              <div className="space-y-1.5">
                <Label htmlFor="email-template" className="text-foreground">Plantilla</Label>
                <Select value={p.templateId} onValueChange={p.onTemplate}>
                  <SelectTrigger id="email-template" className="bg-background border-border text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {emailTemplates
                      .filter((t) => p.audience === "Todos" || t.audience === p.audience)
                      .map((t) => (
                        <SelectItem key={t.id} value={t.id}>{t.title}</SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-3 rounded-xl border border-border p-4 bg-card">
              <h3 className="font-semibold text-foreground">2. Completa los datos</h3>
              <p className="text-xs text-muted-foreground">
                Todos los datos son opcionales. El correo solo incluirá los que completes.
              </p>
              <Label htmlFor="email-provider" className="text-foreground">Usar contacto del directorio</Label>
              <Select
                value={p.providerId || "__manual__"}
                onValueChange={(id) => p.onProvider(id === "__manual__" ? "" : id)}
              >
                <SelectTrigger id="email-provider" className="bg-background border-border text-foreground">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__manual__">Completar manualmente / equipo interno</SelectItem>
                  {p.leads.map((l) => (
                    <SelectItem key={l.id} value={l.id}>{l.company}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <div className="grid gap-3 sm:grid-cols-2">
                {fields.map((key) => (
                  <div key={key} className={`space-y-1.5 ${key === "detalle" ? "sm:col-span-2" : ""}`}>
                    <Label htmlFor={"email-field-" + key} className="text-foreground">{fieldLabels[key]}</Label>
                    {key === "detalle" ? (
                      <Textarea
                        id={"email-field-" + key}
                        value={p.values[key] || ""}
                        rows={4}
                        onChange={(e) => p.onValue(key, e.target.value)}
                        className="bg-background border-border text-foreground"
                      />
                    ) : (
                      <Input
                        id={"email-field-" + key}
                        value={p.values[key] || ""}
                        onChange={(e) => p.onValue(key, e.target.value)}
                        className="bg-background border-border text-foreground"
                      />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </section>
          <section className="space-y-3 rounded-xl border border-border p-4 bg-card">
            <h3 className="font-semibold text-foreground">3. Revisa y edita tu correo</h3>
            <p className="text-xs text-muted-foreground">
              Si cambias los datos o la plantilla, el texto se vuelve a generar.
            </p>
            {(["to", "cc", "subject"] as const).map((key) => (
              <div key={key} className="space-y-1.5">
                <Label htmlFor={"email-draft-" + key} className="text-foreground">
                  {key === "to" ? "Para" : key === "cc" ? "CC" : "Asunto"}
                </Label>
                <Input
                  id={"email-draft-" + key}
                  value={p.draft[key]}
                  onChange={(e) => p.onDraft({ ...p.draft, [key]: e.target.value })}
                  className="bg-background border-border text-foreground"
                />
              </div>
            ))}
            <div className="space-y-1.5">
              <Label htmlFor="email-draft-body" className="text-foreground">Mensaje</Label>
              <Textarea
                id="email-draft-body"
                rows={19}
                value={p.draft.body}
                onChange={(e) => p.onDraft({ ...p.draft, body: e.target.value })}
                className="bg-background border-border text-foreground"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={() => p.onCopy(`Asunto: ${p.draft.subject}\n\n${p.draft.body}`)}>
                <Copy className="mr-2 h-4 w-4" /> Copiar correo
              </Button>
              <Button variant="outline" onClick={() => p.onCopy(p.draft.subject)} className="border-border">Copiar asunto</Button>
              <Button variant="outline" onClick={() => p.onCopy(p.draft.body)} className="border-border">Copiar mensaje</Button>
              <Button asChild variant="outline" className="border-border">
                <a target="_blank" rel="noopener noreferrer" href={gmailComposeUrl(p.draft.to, p.draft.cc, p.draft.subject, p.draft.body)}>
                  <Mail className="mr-2 h-4 w-4" /> Abrir borrador en Gmail
                </a>
              </Button>
            </div>
            {p.notice && <p role="status" className="text-sm text-foreground">{p.notice}</p>}
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}