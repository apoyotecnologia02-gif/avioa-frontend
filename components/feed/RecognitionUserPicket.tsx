"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronsUpDown, Loader2, Search, Users, X } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/axios";
import { dedupeUsers, getInitials } from "@/lib/feed-recognition";
import { cn } from "@/lib/utils";
import type { FeedAuthor } from "@/types/feed.types";

const DIRECTORY_ENDPOINT = "/admin/users/directory";

interface DirectoryUser extends FeedAuthor {
  email?: string | null;
  department?: string | null;
  position?: string | null;
  area?: string | null;
}

interface Props {
  value: FeedAuthor[];
  onChange: (users: FeedAuthor[]) => void;
  disabled?: boolean;
  /** Renderiza los chips removibles debajo del selector (default: true). */
  showChips?: boolean;
  /** Activa modo modal en el Popover (útil dentro de un Dialog para permitir scroll). */
  inDialog?: boolean;
  placeholder?: string;
  className?: string;
}

// Cache a nivel de módulo → sobrevive remounts, se comparte entre instancias
let directoryCache: DirectoryUser[] | null = null;
let directoryPromise: Promise<DirectoryUser[]> | null = null;

async function loadDirectory(): Promise<DirectoryUser[]> {
  if (directoryCache) return directoryCache;
  if (directoryPromise) return directoryPromise;

  directoryPromise = api
    .get<DirectoryUser[]>(DIRECTORY_ENDPOINT, { skip401Redirect: true })
    .then(({ data }) => {
      directoryCache = Array.isArray(data) ? data : [];
      return directoryCache;
    })
    .catch((error) => {
      directoryPromise = null; // permite reintentar
      throw error;
    });

  return directoryPromise;
}

export function RecognitionUserPicker({
  value,
  onChange,
  disabled = false,
  showChips = true,
  inDialog = false,
  placeholder = "Elige a quién reconocer",
  className,
}: Props) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<DirectoryUser[]>(directoryCache ?? []);
  const [loading, setLoading] = useState(!directoryCache);
  const [error, setError] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement>(null);

  const selectedUsers = useMemo(() => dedupeUsers(value), [value]);
  const selectedIds = useMemo(
    () => new Set(selectedUsers.map((u) => u.userId)),
    [selectedUsers],
  );

  useEffect(() => {
    if (!open || directoryCache) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    loadDirectory()
      .then((data) => {
        if (!cancelled) setUsers(data);
      })
      .catch((e) => {
        if (cancelled) return;
        console.error("Error cargando directorio:", e);
        setError("No se pudo cargar la lista");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return users.slice(0, 50);

    return users
      .filter((u) => {
        return (
          u.name?.toLowerCase().includes(q) ||
          u.email?.toLowerCase().includes(q) ||
          u.department?.toLowerCase().includes(q) ||
          u.area?.toLowerCase().includes(q) ||
          u.position?.toLowerCase().includes(q)
        );
      })
      .slice(0, 50);
  }, [users, query]);

  const toggleUser = (user: DirectoryUser) => {
    if (selectedIds.has(user.userId)) {
      onChange(selectedUsers.filter((u) => u.userId !== user.userId));
    } else {
      onChange(
        dedupeUsers([
          ...selectedUsers,
          {
            userId: user.userId,
            name: user.name,
            avatarUrl: user.avatarUrl ?? null,
            // role: user.role,
          },
        ]),
      );
    }
  };

  const removeUser = (userId: string) => {
    onChange(selectedUsers.filter((u) => u.userId !== userId));
  };

  const showEmpty = !loading && !error && filtered.length === 0;

  return (
    <div className={cn("space-y-2", className)}>
      <Popover open={open} onOpenChange={setOpen} modal={inDialog}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            disabled={disabled}
            className={cn(
              "h-9 w-full justify-between rounded-full border-border/60 bg-muted/40 px-4 text-xs font-medium",
              showChips ? "w-full" : "sm:w-[230px]",
            )}
          >
            {selectedUsers.length > 0 ? (
              <span className="flex items-center gap-2 truncate">
                <Users className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                <span className="truncate">
                  {selectedUsers.length === 1
                    ? "1 colaborador seleccionado"
                    : `${selectedUsers.length} colaboradores seleccionados`}
                </span>
              </span>
            ) : (
              <span className="flex items-center gap-2 truncate text-muted-foreground">
                <Users className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{placeholder}</span>
              </span>
            )}
            <ChevronsUpDown className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="start"
          className="w-80 p-0"
          onOpenAutoFocus={(e) => {
            e.preventDefault();
            inputRef.current?.focus();
          }}
        >
          <div className="flex items-center gap-2 border-b border-border/60 px-3 py-2">
            {loading ? (
              <Loader2 className="h-4 w-4 shrink-0 animate-spin text-muted-foreground" />
            ) : (
              <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
            <Input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar por nombre, área o cargo…"
              className="h-7 border-0 bg-transparent p-0 text-sm focus-visible:ring-0"
            />
            {query.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  inputRef.current?.focus();
                }}
                className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label="Limpiar búsqueda"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="max-h-72 overflow-y-auto p-1">
            {loading && (
              <div className="space-y-1 p-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-2 rounded-md px-2 py-1.5"
                  >
                    <div className="h-6 w-6 shrink-0 animate-pulse rounded-full bg-muted" />
                    <div className="h-3 flex-1 animate-pulse rounded bg-muted" />
                  </div>
                ))}
              </div>
            )}

            {error && !loading && (
              <div className="px-3 py-4 text-center text-xs text-destructive">
                {error}
              </div>
            )}

            {showEmpty && (
              <div className="px-3 py-6 text-center">
                <p className="text-xs text-muted-foreground">
                  Sin resultados para{" "}
                  <span className="font-medium">“{query}”</span>
                </p>
              </div>
            )}

            {!loading &&
              !error &&
              filtered.map((u) => {
                const selected = selectedIds.has(u.userId);
                return (
                  <button
                    key={u.userId}
                    type="button"
                    onClick={() => toggleUser(u)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-md px-2 py-2 text-left transition-colors",
                      "hover:bg-muted",
                      selected && "bg-amber-50/70 dark:bg-amber-950/30",
                    )}
                    aria-pressed={selected}
                  >
                    <span
                      className={cn(
                        "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors",
                        selected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-muted-foreground/40 bg-background",
                      )}
                    >
                      {selected && <Check className="h-3 w-3" />}
                    </span>
                    <Avatar className="h-7 w-7 shrink-0">
                      <AvatarImage src={u.avatarUrl ?? undefined} />
                      <AvatarFallback className="text-[10px]">
                        {getInitials(u.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{u.name}</p>
                      {(u.position || u.department) && (
                        <p className="truncate text-[11px] text-muted-foreground">
                          {[u.position, u.department]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border/60 px-3 py-1.5 text-[10px] text-muted-foreground">
            <span className="truncate">
              {selectedUsers.length > 0
                ? `${selectedUsers.length} seleccionado${selectedUsers.length === 1 ? "" : "s"}`
                : !loading && !error && users.length > 0
                  ? query
                    ? `${filtered.length} de ${users.length} usuarios`
                    : `${users.length} usuarios en el directorio`
                  : "Selecciona uno o más"}
            </span>
            <div className="flex shrink-0 items-center gap-1">
              {selectedUsers.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChange([])}
                  className="rounded px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  Limpiar
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded px-1.5 py-0.5 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/10"
              >
                Listo
              </button>
            </div>
          </div>
        </PopoverContent>
      </Popover>

      {showChips && selectedUsers.length > 0 && (
        <RecognizedUserChips
          users={selectedUsers}
          onRemove={removeUser}
          disabled={disabled}
        />
      )}
    </div>
  );
}

export function RecognizedUserChips({
  users,
  onRemove,
  disabled = false,
  className,
}: {
  users: FeedAuthor[];
  onRemove: (userId: string) => void;
  disabled?: boolean;
  className?: string;
}) {
  const uniqueUsers = useMemo(() => dedupeUsers(users), [users]);
  if (uniqueUsers.length === 0) return null;

  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {uniqueUsers.map((user) => (
        <span
          key={user.userId}
          className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50/80 py-1 pl-1 pr-2 text-xs font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
        >
          <Avatar className="h-5 w-5 shrink-0">
            <AvatarImage src={user.avatarUrl ?? undefined} />
            <AvatarFallback className="text-[9px]">
              {getInitials(user.name)}
            </AvatarFallback>
          </Avatar>
          <span className="truncate">{user.name}</span>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onRemove(user.userId)}
            className="rounded-full p-0.5 text-amber-700/80 transition-colors hover:bg-amber-200/60 hover:text-amber-950 disabled:cursor-not-allowed disabled:opacity-40 dark:text-amber-300/80 dark:hover:bg-amber-800/60 dark:hover:text-amber-100"
            aria-label={`Quitar a ${user.name}`}
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
    </div>
  );
}
