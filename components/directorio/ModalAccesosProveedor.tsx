import { Eye, EyeOff, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import type { Credentials } from "./types";

interface Props {
  open: boolean;
  draft: Credentials;
  showPassword: boolean;
  readOnly: boolean;
  onChange: (draft: Credentials) => void;
  onToggle: () => void;
  onClose: () => void;
  onSave: () => void;
}

export function ModalAccesosProveedor(p: Props) {
  return (
    <Dialog open={p.open} onOpenChange={(open) => { if (!open) p.onClose(); }}>
      <DialogContent className="bg-background border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">Acceso al proveedor</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            Link, correo y contraseña del portal del proveedor.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-4" onSubmit={(e) => { e.preventDefault(); p.onSave(); }}>
          <div className="space-y-1.5">
            <Label htmlFor="credential-url" className="text-foreground">Link de acceso</Label>
            <Input
              id="credential-url"
              type="url"
              maxLength={2048}
              value={p.draft.portalUrl}
              onChange={(e) => p.onChange({ ...p.draft, portalUrl: e.target.value })}
              className="bg-background border-border text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="credential-email" className="text-foreground">Correo</Label>
            <Input
              id="credential-email"
              autoComplete="off"
              maxLength={320}
              value={p.draft.email}
              onChange={(e) => p.onChange({ ...p.draft, email: e.target.value })}
              className="bg-background border-border text-foreground"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="credential-password" className="text-foreground">Contraseña</Label>
            <div className="flex gap-2">
              <Input
                id="credential-password"
                type={p.showPassword ? "text" : "password"}
                autoComplete="new-password"
                maxLength={2048}
                value={p.draft.password}
                onChange={(e) => p.onChange({ ...p.draft, password: e.target.value })}
                className="bg-background border-border text-foreground"
              />
              <Button type="button" size="icon" variant="outline" onClick={p.onToggle} className="border-border">
                {p.showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </Button>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" type="button" onClick={p.onClose} className="border-border">Cancelar</Button>
            <Button disabled={p.readOnly} type="submit">
              <Save className="mr-2 h-4 w-4" /> Guardar accesos
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}