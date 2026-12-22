"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  ChevronDown,
  Layers,
  Loader2,
  Save,
  Search,
  Shield,
  ShieldAlert,
  X,
} from "lucide-react";

import { api } from "@/lib/axios";
import { useToast } from "@/hooks/use-toast";
import {
  APP_MODULES,
  MODULE_CATEGORIES,
  getModuleActions,
  type AppModuleAction,
  type AppModuleKey,
  type ModuleCategory,
} from "@/lib/modules";
import { cn } from "@/lib/utils";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Role, User, UserStatus } from "@/types/user.types";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

// ─────────────────────────────────────────────────────────────────
// Tipos
// ─────────────────────────────────────────────────────────────────

type UsersResponse = {
  userId: string;
  modules: AppModuleKey[];
  actions?: Partial<Record<AppModuleKey, AppModuleAction[]>>;
};

type ModulePerms = Set<AppModuleAction>;

type BulkUpdateResponse = {
  updated: number;
  skippedAdmins: number;
  userIds: string[];
};

type SelectionMode =
  | { type: "none" }
  | { type: "single"; user: User }
  | { type: "multi"; users: User[] }
  | { type: "area"; area: string };

function areaKey(s: string) {
  return s
    .trim()
    .replace(/\s+/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function areaDisplay(s: string) {
  return s.trim().replace(/\s+/g, " ");
}

export default function AdminsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Búsqueda y dialogs
  const [userSearch, setUserSearch] = useState("");
  const [moduleSearch, setModuleSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [areaDialogOpen, setAreaDialogOpen] = useState(false);

  // Selección
  const [selectedUserIds, setSelectedUserIds] = useState<Set<string>>(
    new Set(),
  );
  const [areaInput, setAreaInput] = useState("");
  const [selectedArea, setSelectedArea] = useState<string>("");
  const [areas, setAreas] = useState<string[]>([]);

  // Editor de permisos
  const [selectedModules, setSelectedModules] = useState<Set<AppModuleKey>>(
    new Set(),
  );
  const [selectedActions, setSelectedActions] = useState<
    Map<AppModuleKey, ModulePerms>
  >(new Map());

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["admin-users"],
    queryFn: async () => {
      const { data } = await api.get<User[]>("/admin/users");
      return data;
    },
  });

  useEffect(() => {
    const groups = new Map<string, Map<string, number>>();

    for (const u of users) {
      const raw = (u as { area?: string }).area;

      if (!raw || !raw.trim()) continue;

      const display = areaDisplay(raw);
      const key = areaKey(raw);

      const variants = groups.get(key) ?? new Map<string, number>();
      variants.set(display, (variants.get(display) ?? 0) + 1);
      groups.set(key, variants);
    }

    const result = Array.from(groups.values()).map((variants) => {
      return [...variants.entries()].sort(([a, ca], [b, cb]) => {
        if (cb !== ca) return cb - ca;
        const aUpper = a === a.toUpperCase();
        const bUpper = b === b.toUpperCase();
        if (aUpper !== bUpper) return aUpper ? -1 : 1;
        return a.localeCompare(b);
      })[0][0];
    });

    result.sort((a, b) => a.localeCompare(b));
    setAreas(result);
  }, [users]);

  const selection: SelectionMode = useMemo(() => {
    if (areaInput.trim()) return { type: "area", area: areaInput.trim() };
    const ids = Array.from(selectedUserIds);
    if (ids.length === 0) return { type: "none" };
    const selected = users.filter((u) => selectedUserIds.has(u.userId));
    if (selected.length === 1) return { type: "single", user: selected[0] };
    return { type: "multi", users: selected };
  }, [areaInput, selectedUserIds, users]);

  const isBulkMode = selection.type === "multi" || selection.type === "area";
  const singleUserId =
    selection.type === "single" ? selection.user.userId : null;

  const bulkTargets = useMemo(() => {
    if (selection.type === "multi") return selection.users;
    if (selection.type === "area") {
      const selectedKey = areaKey(selection.area);
      return users.filter(
        (user) =>
          user.status === UserStatus.ACTIVE &&
          user.role !== Role.ADMIN &&
          !!user.area &&
          areaKey(user.area) === selectedKey,
      );
    }
    return [];
  }, [selection, users]);

   const bulkTargetIds = bulkTargets.map((user) => user.userId).sort();
  const {
    data: bulkPermsData,
    isFetching: loadingBulkPerms,
    isError: bulkPermsError,
  } = useQuery({
    queryKey: ["bulk-user-permissions", bulkTargetIds],
    enabled: dialogOpen && isBulkMode && bulkTargetIds.length > 0,
    queryFn: async () => {
      const results = await Promise.all(
        bulkTargetIds.map((userId) =>
          api.get<UsersResponse>(`/admin/users/${userId}/permissions`, {
            skip401Redirect: true,
          }),
        ),
      );
      return results;
    },
  });

  const { data: userPerms, isFetching: loadingPerms } = useQuery({
    queryKey: ["user-permissions", singleUserId],
    enabled: !!singleUserId && dialogOpen,
    queryFn: async () => {
      const { data } = await api.get<UsersResponse>(
        `/admin/users/${singleUserId}/permissions`,
        { skip401Redirect: true },
      );
      return data;
    },
  });

    useEffect(() => {
    if (!dialogOpen) return;

    if (singleUserId && userPerms) {
   
      setSelectedModules(new Set(userPerms.modules ?? []));
      const map = new Map<AppModuleKey, ModulePerms>();
      for (const [k, v] of Object.entries(userPerms.actions ?? {})) {
        if (Array.isArray(v) && v.length > 0) {
          map.set(k as AppModuleKey, new Set(v));
        }
      }
      setSelectedActions(map);
    } else if (isBulkMode && bulkPermsData) {
  
      const allModules = new Set<AppModuleKey>();
      const allActions = new Map<AppModuleKey, ModulePerms>();

      for (const res of bulkPermsData) {
        const data = res.data;
        for (const m of data.modules ?? []) {
          allModules.add(m);
        }
        for (const [k, v] of Object.entries(data.actions ?? {})) {
          if (Array.isArray(v) && v.length > 0) {
            const key = k as AppModuleKey;
            const current =
              allActions.get(key) ?? new Set<AppModuleAction>();
            for (const action of v) current.add(action);
            allActions.set(key, current);
          }
        }
      }

      setSelectedModules(allModules);
      setSelectedActions(allActions);
    } else if (isBulkMode) {

      setSelectedModules(new Set());
      setSelectedActions(new Map());
    }
  }, [dialogOpen, singleUserId, userPerms, isBulkMode, bulkPermsData]);

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (selection.type === "none") return;

      const actions: Record<string, AppModuleAction[]> = {};
      for (const [k, v] of selectedActions.entries()) {
        if (v.size > 0) actions[k] = Array.from(v);
      }

      const payload: {
        userIds?: string[];
        area?: string;
        modules: AppModuleKey[];
        actions: Record<string, AppModuleAction[]>;
      } = {
        modules: Array.from(selectedModules),
        actions,
      };

      if (selection.type === "area") {
        payload.area = selection.area;
      } else if (selection.type === "single") {
        payload.userIds = [selection.user.userId];
      } else if (selection.type === "multi") {
        payload.userIds = selection.users.map((u) => u.userId);
      }

      if (isBulkMode) {
        if (bulkPermsError) throw new Error("No se pudieron cargar permisos");

        const permissionsByUser = await Promise.all(
          bulkTargets.map(async (user) => {
            const { data } = await api.get<UsersResponse>(
              `/admin/users/${user.userId}/permissions`,
              { skip401Redirect: true },
            );
            const modules = new Set<AppModuleKey>(data.modules ?? []);
            selectedModules.forEach((module) => modules.add(module));
            const actions: Record<string, AppModuleAction[]> = {};
            const actionKeys = new Set([
              ...Object.keys(data.actions ?? {}),
              ...Array.from(selectedActions.keys()),
            ]);
            for (const key of actionKeys) {
              const merged = new Set<AppModuleAction>([
                ...(data.actions?.[key as AppModuleKey] ?? []),
                ...Array.from(selectedActions.get(key as AppModuleKey) ?? []),
              ]);
              if (merged.size) actions[key] = Array.from(merged);
            }
            return {
              userId: user.userId,
              modules: Array.from(modules),
              actions,
            };
          }),
        );

        // The bulk API replaces permissions. Group equal results so each user
        // keeps their own existing permissions while receiving the additions.
        const groups = new Map<string, typeof permissionsByUser>();
        for (const permissions of permissionsByUser) {
          const key = JSON.stringify({
            modules: [...permissions.modules].sort(),
            actions: Object.fromEntries(
              Object.entries(permissions.actions)
                .map(([module, values]) => [module, [...values].sort()])
                .sort(([a], [b]) => String(a).localeCompare(String(b))),
            ),
          });
          const group = groups.get(key) ?? [];
          group.push(permissions);
          groups.set(key, group);
        }
        const results = await Promise.all(
          Array.from(groups.values()).map(async (group) => {
            const first = group[0];
            const { data } = await api.put<BulkUpdateResponse>(
              "/admin/users/permissions/bulk",
              {
                userIds: group.map(({ userId }) => userId),
                modules: first.modules,
                actions: first.actions,
              },
            );
            return data;
          }),
        );
        return results.reduce<BulkUpdateResponse>(
          (total, result) => ({
            updated: total.updated + result.updated,
            skippedAdmins: total.skippedAdmins + result.skippedAdmins,
            userIds: [...total.userIds, ...result.userIds],
          }),
          { updated: 0, skippedAdmins: 0, userIds: [] },
        );
      }

      const { data } = await api.put<BulkUpdateResponse>(
        "/admin/users/permissions/bulk",
        payload,
      );
      return data;
    },
    onSuccess: (data) => {
      if (!data) return;

      if (data.updated === 0) {
        toast({
          title: "Sin cambios",
          description:
            data.skippedAdmins > 0
              ? `Los ${data.skippedAdmins} usuarios seleccionados son ADMIN y fueron omitidos.`
              : "No se actualizó ningún usuario.",
          variant: "destructive",
        });
      } else {
        const parts = [`${data.updated} actualizado(s)`];
        if (data.skippedAdmins > 0) {
          parts.push(`${data.skippedAdmins} admin(s) omitido(s)`);
        }
        toast({
          title: "Permisos actualizados",
          description: parts.join(" · "),
        });
      }

      queryClient.invalidateQueries({ queryKey: ["user-permissions"] });
      queryClient.invalidateQueries({ queryKey: ["bulk-user-permissions"] });
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      closeDialog();
    },
    onError: () => {
      toast({
        title: "Error al guardar",
        description: "No se pudieron actualizar los permisos",
        variant: "destructive",
      });
    },
  });

  const hasChanges = useMemo(() => {
    if (!singleUserId || !userPerms) return isBulkMode;

    const initialModules = new Set(userPerms.modules ?? []);
    if (initialModules.size !== selectedModules.size) return true;
    for (const m of initialModules) if (!selectedModules.has(m)) return true;

    const norm = (obj: Record<string, string[]>) =>
      JSON.stringify(
        Object.fromEntries(
          Object.entries(obj)
            .filter(([, v]) => v.length > 0)
            .map(([k, v]) => [k, [...v].sort()])
            .sort(([a], [b]) => String(a).localeCompare(String(b))),
        ),
      );

    const currentActions: Record<string, string[]> = {};
    for (const [k, v] of selectedActions.entries()) {
      if (v.size) currentActions[k] = Array.from(v);
    }
    const initialActions: Record<string, string[]> = {};
    for (const [k, v] of Object.entries(userPerms.actions ?? {})) {
      if (v?.length) initialActions[k] = [...v];
    }
    return norm(currentActions) !== norm(initialActions);
  }, [singleUserId, userPerms, selectedModules, selectedActions, isBulkMode]);

  function openDialogForSelection() {
    if (selection.type === "none") return;
    setDialogOpen(true);
  }

  function closeDialog() {
    setDialogOpen(false);
    setSelectedModules(new Set());
    setSelectedActions(new Map());
    setModuleSearch("");
    setSelectedUserIds(new Set());
    setAreaInput("");
  }

  function handleOpenChange(open: boolean) {
    if (open) return;
    if (!isBulkMode && hasChanges) {
      const ok = window.confirm(
        "Tienes cambios sin guardar. ¿Cerrar de todas formas?",
      );
      if (!ok) return;
    }
    closeDialog();
  }

  function handleSave() {
    if (isBulkMode && selectedModules.size === 0) return;
    saveMutation.mutate();
  }

  function toggleModule(key: AppModuleKey) {
    setSelectedModules((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
        setSelectedActions((a) => {
          const na = new Map(a);
          na.delete(key);
          return na;
        });
      } else {
        next.add(key);
      }
      return next;
    });
  }

  function toggleAction(module: AppModuleKey, action: AppModuleAction) {
    setSelectedActions((prev) => {
      const next = new Map(prev);
      const set = new Set(next.get(module) ?? []);
      if (set.has(action)) set.delete(action);
      else set.add(action);
      if (set.size === 0) next.delete(module);
      else next.set(module, set);
      return next;
    });
  }

  function toggleCategory(category: ModuleCategory) {
    const catMods = APP_MODULES.filter((m) => m.category === category);
    const allSelected = catMods.every((m) => selectedModules.has(m.key));

    setSelectedModules((prev) => {
      const next = new Set(prev);
      catMods.forEach((m) => {
        if (allSelected) next.delete(m.key);
        else next.add(m.key);
      });
      return next;
    });

    if (allSelected) {
      setSelectedActions((prev) => {
        const next = new Map(prev);
        catMods.forEach((m) => next.delete(m.key));
        return next;
      });
    }
  }

  function selectAll() {
    setSelectedModules(new Set(APP_MODULES.map((m) => m.key)));
  }

  function clearAll() {
    setSelectedModules(new Set());
    setSelectedActions(new Map());
  }

  function toggleUser(userId: string, role: Role) {
    if (role === Role.ADMIN) return;
    if (areaInput) setAreaInput("");
    setSelectedUserIds((prev) => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  }

  function clearSelection() {
    setSelectedUserIds(new Set());
    setAreaInput("");
  }

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) =>
        u.name?.toLowerCase().includes(q) ||
        u.email?.toLowerCase().includes(q) ||
        u.role?.toLowerCase().includes(q),
    );
  }, [users, userSearch]);

  const selectableFiltered = useMemo(
    () => filteredUsers.filter((u) => u.role !== Role.ADMIN),
    [filteredUsers],
  );

  const allFilteredSelected =
    selectableFiltered.length > 0 &&
    selectableFiltered.every((u) => selectedUserIds.has(u.userId));

  const groupedModules = useMemo(() => {
    const q = moduleSearch.trim().toLowerCase();
    const source = q
      ? APP_MODULES.filter(
          (m) =>
            m.label.toLowerCase().includes(q) ||
            m.description.toLowerCase().includes(q) ||
            m.key.toLowerCase().includes(q),
        )
      : APP_MODULES;

    const groups = new Map<ModuleCategory, (typeof APP_MODULES)[number][]>();
    for (const m of source) {
      const cat = m.category as ModuleCategory;
      const arr = groups.get(cat) ?? [];
      arr.push(m);
      groups.set(cat, arr);
    }

    return Array.from(groups.entries()).sort(
      ([a], [b]) => MODULE_CATEGORIES[a].order - MODULE_CATEGORIES[b].order,
    );
  }, [moduleSearch]);

  const allSelected = selectedModules.size === APP_MODULES.length;

  const selectionLabel = useMemo(() => {
    if (selection.type === "area") return `Área: ${selection.area}`;
    if (selection.type === "single")
      return `${selection.user.name} · ${selection.user.email}`;
    if (selection.type === "multi")
      return `${selection.users.length} usuarios seleccionados`;
    return "";
  }, [selection]);

  // ── Render ──────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-xl font-semibold">Permisos por módulo</h2>
          <p className="text-sm text-muted-foreground">
            Asigna acceso a módulos específicos a uno o varios usuarios, o a
            toda un área.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={() => {
            setSelectedArea("");
            setAreaDialogOpen(true);
          }}
        >
          <Layers className="mr-1.5 h-4 w-4" />
          Aplicar por área
        </Button>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Usuarios</CardTitle>
          <CardDescription>
            Selecciona uno o varios usuarios, o aplica permisos a toda un área.
          </CardDescription>
          <div className="relative mt-2 max-w-sm">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              className="pl-8"
              placeholder="Buscar por nombre, correo o rol..."
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
            />
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center gap-2 py-8 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" />
              Cargando usuarios...
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8">
                    <Checkbox
                      checked={allFilteredSelected}
                      onCheckedChange={(checked) => {
                        if (areaInput) setAreaInput("");
                        if (checked) {
                          setSelectedUserIds(
                            new Set(selectableFiltered.map((u) => u.userId)),
                          );
                        } else {
                          setSelectedUserIds(new Set());
                        }
                      }}
                      aria-label="Seleccionar todos"
                    />
                  </TableHead>
                  <TableHead>Nombre</TableHead>
                  <TableHead>Correo</TableHead>
                  <TableHead>Rol</TableHead>
                  <TableHead>Estado</TableHead>
                  <TableHead className="text-right">Acción</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => {
                  const isAdmin = user.role === Role.ADMIN;
                  return (
                    <TableRow key={user.userId}>
                      <TableCell>
                        <Checkbox
                          checked={selectedUserIds.has(user.userId)}
                          disabled={isAdmin}
                          onCheckedChange={() =>
                            toggleUser(user.userId, user.role)
                          }
                          aria-label={`Seleccionar ${user.name}`}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge variant="secondary">{user.role}</Badge>
                        {isAdmin && (
                          <Badge className="ml-1" variant="default">
                            acceso total
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            user.status === UserStatus.ACTIVE
                              ? "outline"
                              : "destructive"
                          }
                        >
                          {user.status}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isAdmin}
                          onClick={() => {
                            clearSelection();
                            setSelectedUserIds(new Set([user.userId]));
                            setDialogOpen(true);
                          }}
                        >
                          <Shield className="mr-1.5 h-3.5 w-3.5" />
                          Permisos
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {selectedUserIds.size > 0 && !dialogOpen && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 flex items-center gap-3 rounded-full border bg-background shadow-lg px-4 py-2">
          <span className="text-sm font-medium">
            {selectedUserIds.size} usuario(s) seleccionado(s)
          </span>
          <Button size="sm" onClick={openDialogForSelection}>
            <Shield className="mr-1.5 h-3.5 w-3.5" />
            Editar permisos
          </Button>
          <Button size="sm" variant="ghost" onClick={clearSelection}>
            <X className="mr-1.5 h-3.5 w-3.5" />
            Limpiar
          </Button>
        </div>
      )}

      <Dialog
        open={areaDialogOpen}
        onOpenChange={(open) => {
          setAreaDialogOpen(open);
          if (!open) setSelectedArea("");
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Layers className="h-4 w-4" /> Aplicar permisos por área
            </DialogTitle>
            <DialogDescription>
              Reemplaza los permisos de todos los usuarios <b>activos</b> del
              área seleccionada. Se excluyen ADMIN y usuarios de prueba.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 py-2">
            <Label htmlFor="area-select">Área</Label>
            <Select
              value={selectedArea}
              onValueChange={setSelectedArea}
              disabled={areas.length === 0}
            >
              <SelectTrigger id="area-select">
                <SelectValue
                  placeholder={
                    areas.length === 0
                      ? "No hay áreas disponibles"
                      : "Selecciona un área..."
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {areas.map((area) => (
                  <SelectItem key={area} value={area}>
                    {area}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {areas.length === 0 && (
              <p className="text-xs text-muted-foreground">
                No se encontraron áreas. Verifica que los usuarios tengan el
                campo <code className="font-mono">area</code> asignado.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button variant="ghost" onClick={() => setAreaDialogOpen(false)}>
              Cancelar
            </Button>
            <Button
              disabled={!selectedArea}
              onClick={() => {
                setAreaInput(selectedArea);
                setSelectedUserIds(new Set());
                setAreaDialogOpen(false);
                setDialogOpen(true);
              }}
            >
              <Shield className="mr-1.5 h-4 w-4" />
              Editar permisos
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Dialog de permisos ───────────────────────────────────── */}
      <Dialog open={dialogOpen} onOpenChange={handleOpenChange}>
        <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col p-0 gap-0">
          <DialogHeader className="px-6 pt-6 pb-4 border-b">
            <DialogTitle>
              {selection.type === "area"
                ? "Permisos por área"
                : selection.type === "multi"
                  ? "Permisos masivos"
                  : "Permisos de módulo"}
            </DialogTitle>
            <DialogDescription>{selectionLabel}</DialogDescription>
            {isBulkMode && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5 mt-2">
                Marca los permisos que quieres <b>agregar</b>. Cada usuario
                conservará sus permisos actuales; los ADMIN serán omitidos.
              </p>
            )}
          </DialogHeader>

          {/* Toolbar */}
          <div className="px-6 py-3 border-b flex flex-wrap items-center gap-2 bg-muted/30">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                className="pl-8 bg-background"
                placeholder="Buscar módulo..."
                value={moduleSearch}
                onChange={(e) => setModuleSearch(e.target.value)}
              />
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={selectAll}
              disabled={allSelected}
            >
              Marcar todos
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={clearAll}
              disabled={selectedModules.size === 0}
            >
              Limpiar
            </Button>
          </div>

          {/* Contenido scrollable */}
          <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6">
            {loadingPerms || (isBulkMode && loadingBulkPerms) ? (
              <div className="flex items-center gap-2 py-8 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                Cargando permisos...
              </div>
            ) : isBulkMode && bulkPermsError ? (
              <p className="text-sm text-destructive text-center py-8">
                No se pudieron cargar los permisos actuales. Intenta nuevamente.
              </p>
            ) : groupedModules.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-8">
                No hay módulos que coincidan con «{moduleSearch}»
              </p>
            ) : (
              groupedModules.map(([category, mods]) => (
                <CategoryBlock
                  key={category}
                  category={category}
                  modules={mods}
                  selectedModules={selectedModules}
                  selectedActions={selectedActions}
                  onToggleModule={toggleModule}
                  onToggleAction={toggleAction}
                  onToggleCategory={toggleCategory}
                />
              ))
            )}
          </div>

          <DialogFooter className="px-6 py-4 border-t flex-row justify-between sm:justify-between gap-2">
            <div className="text-xs text-muted-foreground self-center">
              {selectedModules.size} de {APP_MODULES.length} módulos
              {!isBulkMode && hasChanges && (
                <span className="ml-2 text-amber-600 font-medium">
                  • sin guardar
                </span>
              )}
              {isBulkMode && (
                <span className="ml-2 text-amber-600 font-medium">
                  • modo masivo
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button variant="ghost" onClick={() => handleOpenChange(false)}>
                Cancelar
              </Button>
              <Button
                onClick={handleSave}
                disabled={
                  saveMutation.isPending ||
                  loadingPerms ||
                  (isBulkMode &&
                    (loadingBulkPerms ||
                      bulkPermsError ||
                      bulkTargets.length === 0 ||
                      selectedModules.size === 0)) ||
                  (!isBulkMode && !hasChanges)
                }
              >
                {saveMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Save className="mr-2 h-4 w-4" />
                )}
                {isBulkMode ? "Guardar en lote" : "Guardar permisos"}
              </Button>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type ModDef = {
  key: AppModuleKey;
  label: string;
  description: string;
  kind: string;
  category: string;
  action?: readonly AppModuleAction[];
};

function CategoryBlock({
  category,
  modules,
  selectedModules,
  selectedActions,
  onToggleModule,
  onToggleAction,
  onToggleCategory,
}: {
  category: ModuleCategory;
  modules: readonly ModDef[];
  selectedModules: Set<AppModuleKey>;
  selectedActions: Map<AppModuleKey, ModulePerms>;
  onToggleModule: (key: AppModuleKey) => void;
  onToggleAction: (module: AppModuleKey, action: AppModuleAction) => void;
  onToggleCategory: (cat: ModuleCategory) => void;
}) {
  const meta = MODULE_CATEGORIES[category];
  const allSelected = modules.every((m) => selectedModules.has(m.key));

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          {meta?.sensitive && (
            <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
          )}
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            {meta.label}
          </h3>
          {meta?.sensitive && (
            <Badge
              variant="outline"
              className="text-[10px] border-amber-500 text-amber-700 py-0 h-4"
            >
              sensible
            </Badge>
          )}
        </div>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="h-7 text-xs"
          onClick={() => onToggleCategory(category)}
        >
          {allSelected ? "Quitar todos" : "Marcar todos"}
        </Button>
      </div>

      {meta?.sensitive && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
          Estas capacidades otorgan control sobre otros usuarios. Asígnalas con
          cuidado.
        </p>
      )}

      <div className="space-y-2">
        {modules.map((mod) => (
          <ModuleRow
            key={mod.key}
            mod={mod}
            checked={selectedModules.has(mod.key)}
            selectedActions={selectedActions.get(mod.key) ?? new Set()}
            onToggleModule={onToggleModule}
            onToggleAction={onToggleAction}
          />
        ))}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────
// Fila de módulo
// ─────────────────────────────────────────────────────────────────

function ModuleRow({
  mod,
  checked,
  selectedActions,
  onToggleModule,
  onToggleAction,
}: {
  mod: ModDef;
  checked: boolean;
  selectedActions: ModulePerms;
  onToggleModule: (key: AppModuleKey) => void;
  onToggleAction: (module: AppModuleKey, action: AppModuleAction) => void;
}) {
  const actions = getModuleActions(mod.key);
  const hasActions = actions.length > 0;
  const [expanded, setExpanded] = useState(false);
  const inputId = `mod-${mod.key}`;

  return (
    <div
      className={cn(
        "rounded-lg border p-3 transition-colors",
        checked ? "bg-primary/[0.04] border-primary/30" : "bg-background",
      )}
    >
      <div className="flex items-start gap-3">
        <Checkbox
          id={inputId}
          checked={checked}
          onCheckedChange={() => onToggleModule(mod.key)}
          className="mt-0.5"
        />
        <div className="flex-1 min-w-0 grid gap-0.5">
          <div className="flex items-center gap-2 flex-wrap">
            <Label
              htmlFor={inputId}
              className="cursor-pointer font-medium text-sm"
            >
              {mod.label}
            </Label>
            <code className="text-[10px] font-mono text-muted-foreground/70">
              {mod.key}
            </code>
          </div>
          <p className="text-xs text-muted-foreground">{mod.description}</p>
        </div>

        {hasActions && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0 shrink-0"
            onClick={() => setExpanded((e) => !e)}
            disabled={!checked}
            aria-label={expanded ? "Ocultar acciones" : "Mostrar acciones"}
            title={
              !checked ? "Marca el módulo para configurar acciones" : undefined
            }
          >
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform",
                expanded && "rotate-180",
              )}
            />
          </Button>
        )}
      </div>

      {hasActions && expanded && checked && (
        <div className="mt-3 ml-7 pt-3 border-t border-dashed">
          <p className="text-[11px] text-muted-foreground mb-2">
            Acciones adicionales · lectura incluida por defecto
          </p>
          <div className="flex flex-wrap gap-1.5">
            {actions.map((action) => {
              const on = selectedActions.has(action);
              return (
                <button
                  key={action}
                  type="button"
                  onClick={() => onToggleAction(mod.key, action)}
                  className={cn(
                    "inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium capitalize transition-colors",
                    on
                      ? "bg-primary text-primary-foreground border-primary"
                      : "bg-background hover:bg-muted",
                  )}
                >
                  {on && <Check className="h-3 w-3" />}
                  {action}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
