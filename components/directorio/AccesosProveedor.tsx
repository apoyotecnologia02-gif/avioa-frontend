"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, Globe2, KeyRound, Mail, Pencil } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { api } from "@/lib/axios";
import type { Credentials } from "./types";

interface Props {
  credentials: Credentials;
  showPassword: boolean;
  readOnly: boolean;
  onToggle: () => void;
  onEdit: () => void;
}

export function AccesosProveedor(p: Props) {
  const [canSee, setCanSee] = useState<boolean | null>(null);

  useEffect(() => {
    api.get<{ canSee: boolean }>("/directorio/can-see-credentials")
      .then(({ data }) => setCanSee(data.canSee))
      .catch(() => setCanSee(false));
  }, []);

  // Mientras carga, no mostramos nada (o un skeleton)
  if (canSee === null) return null;

  // Si no tiene permiso, no se muestra nada
  if (!canSee) return null;

  const c = p.credentials;

  return (
    <Card>
      <CardContent className="space-y-3 p-4">
        <div className="flex items-center justify-between gap-2">
          <h4 className="flex items-center gap-2 text-sm font-semibold">
            <KeyRound className="h-4 w-4" />
            Accesos al proveedor
          </h4>
          <Button
            size="sm"
            variant="secondary"
            disabled={p.readOnly}
            onClick={p.onEdit}
          >
            <Pencil className="mr-1 h-3.5 w-3.5" />
            {c.portalUrl || c.email || c.password ? "Editar" : "Agregar"}
          </Button>
        </div>
        {!c.portalUrl && !c.email && !c.password ? (
          <p className="text-sm text-muted-foreground">
            Aún no hay datos de acceso guardados.
          </p>
        ) : (
          <div className="space-y-2 text-sm">
            {c.portalUrl && (
              <a
                href={c.portalUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-2 break-all text-primary"
              >
                <Globe2 className="h-4 w-4 shrink-0" />
                {c.portalUrl}
              </a>
            )}
            {c.email && (
              <p className="flex gap-2 break-all">
                <Mail className="h-4 w-4 shrink-0" />
                {c.email}
              </p>
            )}
            {c.password && (
              <div className="flex items-center gap-2">
                <span className="min-w-0 flex-1 break-all font-mono">
                  {p.showPassword ? c.password : "••••••••••••"}
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={p.showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                  onClick={p.onToggle}
                >
                  {p.showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}