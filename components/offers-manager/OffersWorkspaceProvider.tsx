"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useAuthStore } from "@/store/authStore";
import { offersWorkspaceApi } from "@/lib/offers-manager-native";
import { OffersWorkspaceStore } from "@/lib/offers-manager/workspace-store";
const Context = createContext<OffersWorkspaceStore | null>(null);
export function OffersWorkspaceProvider({ children }: { children: ReactNode }) {
  const [store] = useState(() => new OffersWorkspaceStore(offersWorkspaceApi));
  const user = useAuthStore((s) => s.user),
    loading = useAuthStore((s) => s.isLoading);
  useEffect(() => {
    if (!loading && user) void store.boot();
    return () => store.dispose();
  }, [store, loading, user?.id]);
  useEffect(() => {
    const timer = setInterval(() => {
      if (user && !loading) void store.pollRevision();
    }, 30000);
    const unload = (e: BeforeUnloadEvent) => {
      const v = store.getSnapshot();
      if (v.pending || (v.error && v.confirmed)) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", unload);
    return () => {
      clearInterval(timer);
      window.removeEventListener("beforeunload", unload);
    };
  }, [store, user, loading]);
  return <Context.Provider value={store}>{children}</Context.Provider>;
}
export function useOffersWorkspace() {
  const store = useContext(Context);
  if (!store) throw Error("OffersWorkspaceProvider requerido.");
  return {
    store,
    ...useSyncExternalStore(
      store.subscribe,
      store.getSnapshot,
      store.getSnapshot,
    ),
  };
}
