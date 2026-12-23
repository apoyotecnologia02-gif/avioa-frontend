"use client";
import { useAreas } from "@/hooks/useAreas";

import { useMemo, useState, type ChangeEvent } from "react";
import { Upload } from "lucide-react";
import { api } from "@/lib/axios";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUserDirectory, type DirectoryUser } from "@/hooks/useUserDirectory";

function userDepartment(user: DirectoryUser) {
  return user.area?.trim() || "";
}

export function VaultImportDialog({
  disabled,
  onImported,
}: {
  disabled: boolean;
  onImported: () => void | Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [query, setQuery] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const {
    data: users = [],
    isLoading: usersLoading,
    error: usersError,
  } = useUserDirectory();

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

  function toggleValue(
    value: string,
    values: string[],
    setValues: (v: string[]) => void,
  ) {
    setValues(
      values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value],
    );
  }

  async function importFile() {
    if (!file || busy || disabled) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const body = new FormData();
      body.append("file", file);
      selectedUserIds.forEach((userId) => body.append("userIds", userId));
      selectedDepartments.forEach((department) =>
        body.append("departments", targetId(department)),
      );

      const { data } = await api.post("/password-vault/import", body, {
        skip401Redirect: true,
      });
      const imported = data?.imported ?? data?.created ?? data?.count;
      const skipped = data?.skipped;
      const targets = selectedUserIds.length + selectedDepartments.length;
      setMessage(
        `${typeof imported === "number" ? `${imported} contraseñas importadas` : "Importación completada"}${typeof skipped === "number" ? `, ${skipped} omitidas` : ""}${targets ? ` y compartidas con ${selectedUserIds.length} personas y ${selectedDepartments.length} áreas` : ""}.`,
      );
      setFile(null);
      setSelectedUserIds([]);
      setSelectedDepartments([]);
      await onImported();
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
          "No se pudo importar el archivo.",
      );
    } finally {
      setBusy(false);
    }
  }

  function selectFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    event.target.value = "";
    setError("");
    setMessage("");
    if (selected && !/\.xlsx$/i.test(selected.name)) {
      setFile(null);
      setError("Selecciona un archivo Excel .xlsx.");
      return;
    }
    if (selected && selected.size > 5 * 1024 * 1024) {
      setFile(null);
      setError("El archivo no puede superar los 5 MB.");
      return;
    }
    setFile(selected);
  }

  return (
    <div className="flex flex-col items-start gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-2"
        disabled={disabled || busy}
        aria-expanded={open}
        onClick={() => {
          setOpen((value) => !value);
          setError("");
        }}
      >
        <Upload className="h-4 w-4" /> Importar Excel
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="space-y-4 sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Importar contraseñas desde Excel</DialogTitle>
            <DialogDescription>
              Usa la primera hoja con las columnas MAYORISTA/PLATAFORMA,
              USUARIO, CLAVE y LINK. El enlace puede quedar vacío. Máximo 5 MB.
            </DialogDescription>
          </DialogHeader>

          <label className="block space-y-1.5 text-sm font-medium">
            Archivo Excel (.xlsx)
            <Input
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              disabled={busy || disabled}
              onChange={selectFile}
              className="h-auto cursor-pointer py-2 font-normal"
            />
          </label>
          {file && (
            <p className="-mt-3 text-xs text-muted-foreground">{file.name}</p>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <fieldset className="min-w-0 space-y-2" disabled={busy}>
              <legend className="text-sm font-medium">
                Compartir con áreas ({selectedDepartments.length})
              </legend>
              <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border p-2">
                {usersLoading ? (
                  <p className="text-xs text-muted-foreground">
                    Cargando áreas…
                  </p>
                ) : departments.length ? (
                  departments.map((department) => (
                    <label
                      key={department}
                      className="flex cursor-pointer items-center gap-2 rounded px-1.5 py-1 text-sm hover:bg-muted"
                    >
                      <input
                        type="checkbox"
                        checked={selectedDepartments.includes(department)}
                        onChange={() =>
                          toggleValue(
                            department,
                            selectedDepartments,
                            setSelectedDepartments,
                          )
                        }
                      />
                      <span>{department}</span>
                    </label>
                  ))
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No hay áreas disponibles.
                  </p>
                )}
              </div>
            </fieldset>

            <fieldset className="min-w-0 space-y-2" disabled={busy}>
              <legend className="text-sm font-medium">
                Compartir con personas ({selectedUserIds.length})
              </legend>
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por nombre o correo"
                aria-label="Buscar personas"
                className="h-8"
              />
              <div className="max-h-40 space-y-1 overflow-y-auto rounded-md border p-2">
                {usersLoading ? (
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
                        checked={selectedUserIds.includes(user.userId)}
                        onChange={() =>
                          toggleValue(
                            user.userId,
                            selectedUserIds,
                            setSelectedUserIds,
                          )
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

          {usersError && (
            <p className="text-xs text-amber-700" role="status">
              No fue posible cargar el directorio. Puedes importar sin asignar
              personas ni áreas.
            </p>
          )}
          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          {message && (
            <p className="text-sm text-green-700" role="status">
              {message}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={busy}
              onClick={() => setOpen(false)}
            >
              Cerrar
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={!file || busy || disabled || usersLoading}
              onClick={() => void importFile()}
            >
              {busy ? "Importando…" : "Importar y compartir"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
