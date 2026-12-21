import {
  Building2,
  Mail,
  MessageCircle,
  Pencil,
  Phone,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import type { Attachment, Credentials, FileActions, Lead } from "./types";
import { statusTone, whatsappUrl, websiteUrl, localDay } from "./selectors";
import { AccesosProveedor } from "./AccesosProveedor";
import { AdjuntosProveedor } from "./AdjuntosProveedor";
import {  useEffect, useState } from "react"
import { api } from "@/lib/axios";

interface Props {
  provider: Lead | null;
  readOnly: boolean;
  contactTab: "commercial" | "emergency";
  onContactTab: (tab: "commercial" | "emergency") => void;
  credentials: Credentials;
  showPassword: boolean;
  onTogglePassword: () => void;
  onEditCredentials: () => void;
  files: Attachment[];
  fileActions: FileActions;
  previewUrl?: (file: Attachment) => string | undefined;
  activityText: string;
  onActivityText: (value: string) => void;
  onAddActivity: () => void;
  onEdit: (lead: Lead) => void;
  onRemove: (lead: Lead) => void;
  onCompose: (lead: Lead) => void;
}
function Info({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardContent className="space-y-2 p-4">
        <h4 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          {label}
        </h4>
        <p className="whitespace-pre-line break-words text-sm">{value}</p>
      </CardContent>
    </Card>
  );
}
export function TarjetaProveedor(p: Props) {

const [perms, setPerms] = useState<{
  canEdit: boolean;
  canDelete: boolean;
} | null>(null);

useEffect(() => {
  api.get("/directorio/can-see-credentials")
    .then(({ data }) => setPerms({ canEdit: data.canEdit, canDelete: data.canDelete }))
    .catch(() => setPerms({ canEdit: false, canDelete: false }));
}, []);

  const r = p.provider;
  if (!r)
    return (
      <aside className="grid min-h-80 place-items-center p-8 text-center">
        <div>
          <Building2 className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
          <p className="font-semibold">Selecciona un proveedor</p>
          <p className="text-sm text-muted-foreground">
            Aquí verás contactos, productos y próximos pasos.
          </p>
        </div>
      </aside>
    );
  return (
    <aside className="min-w-0 space-y-3 bg-muted/20 p-4 lg:p-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <div className="mb-2 flex flex-wrap gap-2">
            <Badge variant="outline" className={statusTone(r.status)}>
              {r.status}
            </Badge>
            {r.priority === "Alta" && (
              <Badge variant="secondary">Prioridad alta</Badge>
            )}
          </div>
          <h3 className="text-2xl font-bold">{r.company}</h3>
          <p className="text-sm text-muted-foreground">
            {r.category} · {r.country}
          </p>
          {r.address && <p className="text-sm">Dirección: {r.address}</p>}
          {r.nit && <p className="text-sm">NIT: {r.nit}</p>}
        </div>
        {perms?.canEdit && (
        <Button
          size="icon"
          variant="outline"
          disabled={p.readOnly}
          aria-label="Editar ficha"
          onClick={() => p.onEdit(r)}
        >
          <Pencil className="h-4 w-4" />
        </Button>
        )}
      </header>
      <Button
        className="w-full"
        variant="outline"
        onClick={() => p.onCompose(r)}
      >
        <Mail className="mr-2 h-4 w-4" />
        Redactar correo a este proveedor
      </Button>
        <AccesosProveedor
          credentials={p.credentials}
          showPassword={p.showPassword}
          readOnly={p.readOnly}
          onToggle={p.onTogglePassword}
          onEdit={p.onEditCredentials}
        />
      <Card>
        <CardContent className="p-4">
          <Tabs
            value={p.contactTab}
            onValueChange={(tab) =>
              p.onContactTab(tab as "commercial" | "emergency")
            }
          >
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="commercial">Contacto principal</TabsTrigger>
              <TabsTrigger value="emergency">Emergencia</TabsTrigger>
            </TabsList>
            <TabsContent value="commercial" className="space-y-2 text-sm">
              {r.contact && (
                <p className="font-semibold">
                  {r.contact}
                  {r.role ? " · " + r.role : ""}
                </p>
              )}
              <p className="break-all">
                {r.email ? (
                  <a href={"mailto:" + r.email.split(";")[0].trim()}>
                    {r.email}
                  </a>
                ) : (
                  "Correo pendiente"
                )}
              </p>
              <p>
                <Phone className="mr-1 inline h-4 w-4" />
                {r.phone || "Teléfono pendiente"}
              </p>
              <p>
                {r.whatsapp ? (
                  <a
                    href={whatsappUrl(r.whatsapp)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    WhatsApp: {r.whatsapp}
                  </a>
                ) : (
                  "WhatsApp pendiente"
                )}
              </p>
              {r.website && (
                <a
                  className="block break-all text-primary"
                  href={websiteUrl(r.website)}
                  target="_blank"
                  rel="noreferrer"
                >
                  {r.website}
                </a>
              )}
            </TabsContent>
            <TabsContent value="emergency" className="space-y-2 text-sm">
              <p className="break-all">
                {r.emergencyEmail ? (
                  <a href={"mailto:" + r.emergencyEmail.split(";")[0].trim()}>
                    {r.emergencyEmail}
                  </a>
                ) : (
                  "Correo pendiente"
                )}
              </p>
              <p>{r.emergencyPhone || "Teléfono pendiente"}</p>
              <p>
                {r.emergencyWhatsapp ? (
                  <a
                    href={whatsappUrl(r.emergencyWhatsapp)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    WhatsApp: {r.emergencyWhatsapp}
                  </a>
                ) : (
                  "WhatsApp pendiente"
                )}
              </p>
              {r.emergencyAdditional && (
                <p className="whitespace-pre-line rounded-lg bg-muted p-3">
                  {r.emergencyAdditional}
                </p>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
      <Info
        label="Medios de pago"
        value={r.paymentMethods || "Pendiente por confirmar"}
      />
      <Info
        label="Condiciones comerciales"
        value={r.commercialConditions || "Pendiente por solicitar"}
      />
      <Info
        label="Crédito"
        value={
          (r.creditAvailable || "Por confirmar") +
          (r.creditAvailable === "Sí" && r.creditAmount
            ? " · " + r.creditAmount
            : "")
        }
      />
      <Info
        label="Conectividad"
        value={r.connectivity || "Plataformas pendientes de registrar"}
      />
      <Info
        label="Próximo seguimiento"
        value={
          (r.nextAction || "Sin seguimiento asignado") +
          (r.nextActionDate
            ? "\n" +
              new Date(r.nextActionDate + "T12:00:00").toLocaleDateString(
                "es-AR",
                { dateStyle: "medium" },
              ) +
              (r.status === "En proceso" && r.nextActionDate < localDay()
                ? " · vencido"
                : "")
            : "")
        }
      />
      {r.notes && <Info label="Observaciones" value={r.notes} />}
      <Card>
        <CardContent className="space-y-3 p-4">
          <Label htmlFor="provider-activity">Historial de interacciones</Label>
          <Textarea
            id="provider-activity"
            rows={2}
            value={p.activityText}
            onChange={(e) => p.onActivityText(e.target.value)}
            placeholder="Anota una llamada, email o acuerdo…"
          />
          <Button
            size="sm"
            variant="secondary"
            disabled={p.readOnly || !p.activityText.trim()}
            onClick={p.onAddActivity}
          >
            Agregar interacción
          </Button>
          {r.activityLog && (
            <div className="space-y-2 border-t pt-3">
              {r.activityLog
                .split("\n")
                .slice(0, 8)
                .map((line, i) => (
                  <p key={i} className="text-sm text-muted-foreground">
                    {line}
                  </p>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
      <AdjuntosProveedor
        files={p.files}
        readOnly={p.readOnly}
        previewUrl={p.previewUrl}
        {...p.fileActions}
      />
      <footer className="flex flex-wrap gap-2">
        {r.email && (
          <Button asChild>
            <a href={"mailto:" + r.email.split(";")[0].trim()}>
              <Mail className="mr-2 h-4 w-4" />
              Contactar
            </a>
          </Button>
        )}
        {(r.whatsapp || r.phone) && (
          <Button asChild variant="outline">
            <a
              href={whatsappUrl(r.whatsapp || r.phone)}
              target="_blank"
              rel="noreferrer"
            >
              <MessageCircle className="mr-2 h-4 w-4" />
              WhatsApp
            </a>
          </Button>
        )}
        {perms?.canDelete && (
        <Button
          variant="outline"
          size="icon"
          disabled={p.readOnly}
          onClick={() => p.onRemove(r)}
          aria-label="Eliminar proveedor"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
        )}
      </footer>
    </aside>
  );
}
