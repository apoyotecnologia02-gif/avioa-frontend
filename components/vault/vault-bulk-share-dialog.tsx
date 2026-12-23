"use client";
import { useAreas } from "@/hooks/useAreas";

import { useMemo, useState } from "react";
import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/axios";
import { useUserDirectory, type DirectoryUser } from "@/hooks/useUserDirectory";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

function userDepartment(user: DirectoryUser) {
  return user.area?.trim() || "";
}

export function VaultBulkShareDialog({
  vaultIds,
  delegated = false,
  singleVaultId,
  disabled,
  onShared,
}: {
  vaultIds: string[];
  delegated?: boolean;
  singleVaultId?: string;
  disabled?: boolean;
  onShared: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [userIds, setUserIds] = useState<string[]>([]);
  const [departmentsSelected, setDepartmentsSelected] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [canView, setCanView] = useState(true);
  const [canEdit, setCanEdit] = useState(false);
  const [error, setError] = useState("");
  const { data: users = [], isLoading, error: usersError } = useUserDirectory();

  const { data: catalog = [] } = useAreas();
  const departments = catalog.filter((a) => a.isActive).map((a) => a.name);
  function targetId(name: string) {
    const a = catalog.find((x) => x.name === name && x.isActive);
    if (!a) throw new Error("El área cambió. Actualiza la selección.");
    return a.areaId;
  }
  const filteredUsers = useMemo(() => {
    const search = query.trim().toLocaleLowerCase();
    return users
      .filter((user) =>
        `${user.name} ${user.email} ${userDepartment(user)}`
          .toLocaleLowerCase()
          .includes(search),
      )
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [users, query]);

  function toggle(
    value: string,
    current: string[],
    update: (next: string[]) => void,
  ) {
    update(
      current.includes(value)
        ? current.filter((entry) => entry !== value)
        : [...current, value],
    );
  }

  async function share() {
    if (
      busy ||
      vaultIds.length === 0 ||
      (userIds.length === 0 && departmentsSelected.length === 0)
    )
      return;

    setBusy(true);
    setError("");
    try {
      const body = {
        ...(singleVaultId ? {} : { vaultIds }),
        ...(userIds.length ? { userIds } : {}),
        ...(departmentsSelected.length
          ? { departments: departmentsSelected.map(targetId) }
          : {}),
        canView,
        canEdit,
        ...(!delegated ? { canAdmin: false } : {}),
      };
      const { data } =
        delegated && singleVaultId
          ? await api.post(
              `/password-vault/sharing-delegated/${singleVaultId}`,
              body,
              { skip401Redirect: true },
            )
          : await api.post(
              delegated
                ? "/password-vault/bulk-sharing-delegated"
                : "/password-vault/bulk-sharing",
              body,
              { skip401Redirect: true },
            );
      if (delegated) {
        const shared = Number(data?.shared ?? 0);
        const unchanged = Number(data?.unchanged ?? 0);
        toast.success(
          `${shared} credencial${shared === 1 ? "" : "es"} compartida${shared === 1 ? "" : "s"}; ${unchanged} ya tenían acceso.`,
        );
      } else
        toast.success(
          `${vaultIds.length} credencial${vaultIds.length === 1 ? "" : "es"} compartida${vaultIds.length === 1 ? "" : "s"}.`,
        );
      setUserIds([]);
      setDepartmentsSelected([]);
      setQuery("");
      setOpen(false);
      await onShared();
    } catch (cause: unknown) {
      const e = cause as {
        response?: { data?: { message?: string | string[]; error?: string } };
        message?: string;
      };
      const responseMessage = e.response?.data?.message;
      setError(
        (Array.isArray(responseMessage)
          ? responseMessage.join(", ")
          : responseMessage) ||
          e.response?.data?.error ||
          e.message ||
          "No se pudieron compartir las credenciales.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <Button
        type="button"
        size="sm"
        className="gap-2"
        disabled={disabled || vaultIds.length === 0}
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        <Share2 className="h-4 w-4" /> Compartir ({vaultIds.length})
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="space-y-4 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Compartir credenciales seleccionadas</DialogTitle>
            <DialogDescription>
              {vaultIds.length} credenciales. Configura el acceso para las
              personas y áreas seleccionadas.
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 sm:grid-cols-2">
            <fieldset className="min-w-0 space-y-2" disabled={busy}>
              <legend className="text-sm font-medium">
                Áreas ({departmentsSelected.length})
              </legend>
              <div className="max-h-52 space-y-1 overflow-y-auto rounded-md border p-2">
                {isLoading ? (
                  <p className="text-xs text-muted-foreground">
                    Cargando áreas…
                  </p>
                ) : (
                  departments.map((department) => (
                    <label
                      key={department}
                      className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-sm hover:bg-muted"
                    >
                      <input
                        type="checkbox"
                        checked={departmentsSelected.includes(department)}
                        onChange={() =>
                          toggle(
                            department,
                            departmentsSelected,
                            setDepartmentsSelected,
                          )
                        }
                      />
                      {department}
                    </label>
                  ))
                )}
              </div>
            </fieldset>

            <fieldset className="min-w-0 space-y-2" disabled={busy}>
              <legend className="text-sm font-medium">
                Personas ({userIds.length})
              </legend>
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por nombre o correo"
                aria-label="Buscar personas"
                className="h-8"
              />
              <div className="max-h-52 space-y-1 overflow-y-auto rounded-md border p-2">
                {isLoading ? (
                  <p className="text-xs text-muted-foreground">
                    Cargando personas…
                  </p>
                ) : filteredUsers.length ? (
                  filteredUsers.map((user) => (
                    <label
                      key={user.userId}
                      className="flex cursor-pointer items-start gap-2 rounded px-1.5 py-1 hover:bg-muted"
                    >
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={userIds.includes(user.userId)}
                        onChange={() =>
                          toggle(user.userId, userIds, setUserIds)
                        }
                      />
                      <span className="min-w-0 text-sm">
                        <span className="block truncate">{user.name}</span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {user.email}
                        </span>
                      </span>
                    </label>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No se encontraron personas.
                  </p>
                )}
              </div>
            </fieldset>
          </div>

          {delegated && (
            <div className="flex gap-5 rounded-md border p-3 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={canView}
                  onChange={(e) => setCanView(e.target.checked)}
                />{" "}
                Puede ver
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={canEdit}
                  onChange={(e) => setCanEdit(e.target.checked)}
                />{" "}
                Puede editar
              </label>
            </div>
          )}

          {usersError && (
            <p className="text-sm text-destructive" role="alert">
              No fue posible cargar el directorio de personas y áreas.
            </p>
          )}
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              Cancelar
            </Button>
            <Button
              type="button"
              disabled={
                busy ||
                isLoading ||
                (!userIds.length && !departmentsSelected.length)
              }
              onClick={() => void share()}
            >
              {busy ? "Compartiendo…" : "Compartir credenciales"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
