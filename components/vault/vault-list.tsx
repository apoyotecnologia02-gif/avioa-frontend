"use client";

import { VaultItem } from "@/types/password-vault.types";
import { ScrollArea } from "../ui/scroll-area";
import { VaultCard } from "./vault-card";
import { VaultSkeleton } from "./vault-skeleton";
import { VaultEmpty } from "./vault-empty";
import { VaultBulkShareDialog } from "./vault-bulk-share-dialog";
import { useEffect, useMemo, useState } from "react";
import { useModulePermission } from "@/hooks/useModulePermission";

interface VaultListProps {
  items: VaultItem[];
  isLoading: boolean;
  selectedId: string | null;
  onSelect: (item: VaultItem) => void;
  onCreateNew: () => void;
  onShared: () => void | Promise<void>;
}

export function VaultList({
  items,
  isLoading,
  selectedId,
  onSelect,
  onCreateNew,
  onShared,
}: VaultListProps) {
  const [selectedVaultIds, setSelectedVaultIds] = useState<string[]>([]);
  const canDelegateShare = useModulePermission("PASSWORD_VAULT").hasAction("share");
  const shareableItems = useMemo(
    () => items.filter((item) => item.canAdmin || canDelegateShare),
    [items, canDelegateShare],
  );
  const shareableIds = useMemo(
    () => shareableItems.map((item) => item.passwordVaultId),
    [shareableItems],
  );
  const allSelected =
    shareableIds.length > 0 &&
    shareableIds.every((id) => selectedVaultIds.includes(id));

  useEffect(() => {
    setSelectedVaultIds((current) =>
      current.filter((id) => shareableIds.includes(id)),
    );
  }, [shareableIds]);

  if (isLoading) {
    return (
      <div className="space-y-2 p-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <VaultSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return <VaultEmpty onCreateNew={onCreateNew} />;
  }

  return (
    <ScrollArea className="h-full">
      <div className="space-y-2 p-3">
        {shareableItems.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-card px-3 py-2">
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() =>
                  setSelectedVaultIds((current) =>
                    allSelected
                      ? current.filter((id) => !shareableIds.includes(id))
                      : Array.from(new Set([...current, ...shareableIds])),
                  )
                }
                aria-label="Seleccionar todas las credenciales"
                className="h-4 w-4 cursor-pointer accent-primary"
              />
              Seleccionar todas
            </label>
            {selectedVaultIds.length > 0 && (
              <VaultBulkShareDialog
                vaultIds={selectedVaultIds}
                delegated={canDelegateShare && selectedVaultIds.some((id) => !items.find((item) => item.passwordVaultId === id)?.canAdmin)}
                onShared={async () => {
                  setSelectedVaultIds([]);
                  await onShared();
                }}
              />
            )}
          </div>
        )}
        <div className="space-y-1">
          {items.map((item) => (
            <VaultCard
              key={item.passwordVaultId}
              item={item}
              selected={item.passwordVaultId === selectedId}
              onSelect={() => onSelect(item)}
              selectable={item.canAdmin || canDelegateShare}
              checked={selectedVaultIds.includes(item.passwordVaultId)}
              onToggleChecked={() =>
                setSelectedVaultIds((current) =>
                  current.includes(item.passwordVaultId)
                    ? current.filter((id) => id !== item.passwordVaultId)
                    : [...current, item.passwordVaultId],
                )
              }
            />
          ))}
        </div>
      </div>
    </ScrollArea>
  );
}
