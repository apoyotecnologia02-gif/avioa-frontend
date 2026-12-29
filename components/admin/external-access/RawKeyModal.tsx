"use client";

import { useState } from "react";
import { AlertTriangle, Check, Copy, KeyRound } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { CreateApiKeyResponse } from "@/types/external-access.types";

interface RawKeyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  keyData: CreateApiKeyResponse | null;
}

export function RawKeyModal({ open, onOpenChange, keyData }: RawKeyModalProps) {
  const [copied, setCopied] = useState(false);

  if (!keyData) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(keyData.rawKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setCopied(false);
        onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-[540px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary" />
            API Key generada: {keyData.apiKey.name}
          </DialogTitle>
          <DialogDescription>
            Copia y guarda esta clave en un lugar seguro ahora mismo.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>¡No se podrá volver a ver!</AlertTitle>
            <AlertDescription>
              {keyData.warning ||
                "Esta API Key solo se muestra una única vez. Si la pierdes, deberás revocarla y generar una nueva."}
            </AlertDescription>
          </Alert>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-muted-foreground">
              Clave secreta (API Key)
            </span>
            <div className="flex items-center gap-2 rounded-md border bg-muted/50 p-3">
              <code className="flex-1 break-all font-mono text-xs text-foreground">
                {keyData.rawKey}
              </code>
              <Button
                type="button"
                variant={copied ? "default" : "outline"}
                size="sm"
                className="shrink-0"
                onClick={handleCopy}
              >
                {copied ? (
                  <>
                    <Check className="mr-1.5 h-3.5 w-3.5" />
                    Copiada
                  </>
                ) : (
                  <>
                    <Copy className="mr-1.5 h-3.5 w-3.5" />
                    Copiar
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            Entendido, ya la guardé
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
