"use client";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/axios";
import { useAreas, type MasterArea } from "@/hooks/useAreas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from "@/components/ui/dialog";
type Impact = {
  users: { userId: string; name: string; status: string }[];
  exceptions: {
    exceptionId: string;
    user: { name: string };
    vault: { title: string };
    reason: string;
  }[];
  history: {
    id: string;
    createdAt: string;
    action: string;
    detail: { name?: string; isActive?: boolean };
  }[];
};
export function AreaManager({ refresh }: { refresh: () => void }) {
  const { data: areas = [], isError } = useAreas();
  const client = useQueryClient();
  const [selected, select] = useState<MasterArea>();
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const { data: impact, isError: failed } = useQuery({
    queryKey: ["area-impact", selected?.areaId],
    enabled: !!selected && open,
    queryFn: async () =>
      (await api.get<Impact>("/areas/" + selected!.areaId + "/impact")).data,
    gcTime: 0,
  });
  function choose(a?: MasterArea) {
    select(a);
    setName(a?.name ?? "");
    setError("");
  }
  async function change(task: () => Promise<unknown>, reset = true) {
    setBusy(true);
    setError("");
    try {
      await task();
      if (reset) choose();
      await client.invalidateQueries();
      refresh();
    } catch (e: any) {
      setError(e.response?.data?.message ?? "No se pudo guardar el cambio");
    } finally {
      setBusy(false);
    }
  }
  if (isError) return <span role="alert">Catálogo no disponible</span>;
  if (!areas.some((a) => a._count)) return null;
  return (
    <Dialog
      open={open}
      onOpenChange={(v) => {
        setOpen(v);
        choose();
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline">Áreas</Button>
      </DialogTrigger>
      <DialogContent className="max-h-[88vh] overflow-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Administrar áreas</DialogTitle>
          <DialogDescription>
            Los cambios de nombre conservan las asignaciones y las excepciones.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-5 md:grid-cols-[2fr_3fr]">
          <section className="space-y-1">
            <Button disabled={busy} className="w-full" onClick={() => choose()}>
              Nueva área
            </Button>
            {areas.map((a) => (
              <button
                key={a.areaId}
                disabled={busy}
                aria-pressed={selected?.areaId === a.areaId}
                onClick={() => choose(a)}
                className="flex w-full justify-between rounded-md p-2 text-left text-sm hover:bg-muted aria-pressed:bg-muted"
              >
                <span>
                  {a.name} {!a.isActive && "· Inactiva"}
                </span>
                <span>{a._count?.users}</span>
              </button>
            ))}
          </section>
          <section className="space-y-4">
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (name.trim() && !busy)
                  change(() =>
                    selected
                      ? api.patch("/areas/" + selected.areaId, { name })
                      : api.post("/areas", { name }),
                  );
              }}
            >
              <label htmlFor="areaName" className="font-medium">
                {selected ? "Nombre oficial" : "Crear área"}
              </label>
              <Input
                id="areaName"
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value.toUpperCase())}
              />
              <Button
                disabled={busy || !name.trim() || name === selected?.name}
              >
                Guardar
              </Button>
            </form>
            {error && (
              <p role="alert" className="text-destructive">
                {error}
              </p>
            )}
            {selected && (
              <>
                <p className="text-sm">
                  {selected._count?.users} colaboradores ·{" "}
                  {selected._count?.grants} permisos de bóveda ·{" "}
                  {selected._count?.requests} solicitudes de cesantías
                </p>
                <Button
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        "¿Cambiar el estado de " +
                          selected.name +
                          "? Se conservarán las asignaciones actuales.",
                      )
                    )
                      change(() =>
                        api.patch("/areas/" + selected.areaId, {
                          name: selected.name,
                          isActive: !selected.isActive,
                        }),
                      );
                  }}
                >
                  {selected.isActive ? "Desactivar" : "Activar"}
                </Button>
                {failed && <p role="alert">No se pudo consultar el detalle.</p>}
                {impact && (
                  <div className="space-y-4 text-sm">
                    <details>
                      <summary>Colaboradores ({impact.users.length})</summary>
                      {impact.users.map((u) => (
                        <p key={u.userId}>
                          {u.name} ·{" "}
                          {u.status === "ACTIVE" ? "Activo" : "Inactivo"}
                        </p>
                      ))}
                    </details>
                    <details>
                      <summary>
                        Excepciones de bóveda ({impact.exceptions.length})
                      </summary>
                      {impact.exceptions.map((e) => (
                        <div className="border-b py-3" key={e.exceptionId}>
                          <p>
                            {e.user.name} · {e.vault.title}
                          </p>
                          <p>{e.reason}</p>
                          <Button
                            disabled={busy}
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              if (
                                confirm(
                                  "¿Permitir que " +
                                    e.user.name +
                                    " herede los permisos de " +
                                    e.vault.title +
                                    "?",
                                )
                              )
                                change(
                                  () =>
                                    api.patch(
                                      "/areas/exceptions/" +
                                        e.exceptionId +
                                        "/revoke",
                                      {},
                                    ),
                                  false,
                                );
                            }}
                          >
                            Levantar excepción
                          </Button>
                        </div>
                      ))}
                    </details>
                    <details>
                      <summary>Historial</summary>
                      {impact.history.map((h) => (
                        <p key={h.id}>
                          {new Date(h.createdAt).toLocaleString("es-CO")} ·{" "}
                          {h.action === "REVOKE_EXCEPTION"
                            ? "Excepción levantada"
                            : (h.action === "CREATE"
                                ? "Creación"
                                : "Actualización") +
                              " · " +
                              (h.detail.name ?? "") +
                              (h.detail.isActive === false
                                ? " · Inactiva"
                                : "")}
                        </p>
                      ))}
                    </details>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}
