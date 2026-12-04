"use client";

import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";
import { VaultImportDialog } from "./vault-import-dialog";

interface VaultHeaderProps {
  scope: "own" | "shared";
  onCreateNew: () => void;
  onScopeChange: (scope: "own" | "shared") => void;
  importDisabled: boolean;
  onImported: () => void | Promise<void>;
}

export function VaultHeader({
  scope,
  onCreateNew,
  onScopeChange,
  importDisabled,
  onImported,
}: VaultHeaderProps) {
  return (
    <div className="flex flex-col gap-3 border-b bg-card px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 space-y-2">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">Contraseñas</h1>
          <p className="text-xs text-muted-foreground">
            Gestiona tus credenciales de forma segura
          </p>
        </div>
        <Tabs
          value={scope}
          onValueChange={(v) => onScopeChange(v as "own" | "shared")}
        >
          <TabsList className="h-8">
            <TabsTrigger value="own" className="text-xs">
              Mis contraseñas
            </TabsTrigger>
            <TabsTrigger value="shared" className="text-xs">
              Compartidas conmigo
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
        {scope === "own" && (
          <VaultImportDialog disabled={importDisabled} onImported={onImported} />
        )}
        <Button
          size="sm"
          className="w-full gap-2 sm:w-auto"
          onClick={onCreateNew}
        >
          <Plus className="h-4 w-4" />
          Nueva contraseña
        </Button>
      </div>
    </div>
  );
}
