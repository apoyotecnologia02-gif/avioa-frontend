"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/axios";
import { hasModuleAccess, type UserWithModules } from "@/lib/permissions";
type Data = {
  protocol: number;
  id: string;
  day: string;
  items: { key: string; attention: boolean; expires: string }[];
};
const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
export function useOfferBadge(user: UserWithModules | null | undefined) {
  const id =
    user &&
    hasModuleAccess(user, "OFFERS") &&
    hasModuleAccess(user, "OFFERS_INTERNAL")
      ? user.id || user.userId
      : undefined;
  const [data, set] = useState<Data>();
  useEffect(() => {
    if (!id) return;
    const owner = id,
      controller = new AbortController();
    let working = false;
    async function update() {
      if (document.hidden || working) return;
      working = true;
      try {
        const { data } = await api.get<Omit<Data, "id">>(
          "/offers-manager/native/catalog/extraordinary",
          { params: { badge: 1 }, timeout: 45000, signal: controller.signal },
        );
        let seen: unknown = [];
        try {
          seen = JSON.parse(
            localStorage.getItem("avioa:extra:v6:" + owner) || "[]",
          );
        } catch {}
        const keys = new Set(Array.isArray(seen) ? seen : []);
        if (!controller.signal.aborted)
          set({
            protocol: data.protocol,
            id: owner,
            day: data.day,
            items: data.items.filter(
              (r) => typeof r.attention === "boolean" && !keys.has(r.key),
            ),
          });
      } catch {
        if (!controller.signal.aborted) set(undefined);
      } finally {
        working = false;
      }
    }
    void update();
    const interval = setInterval(update, 30000);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("avioa:extra", update);
    window.addEventListener("storage", update);
    return () => {
      controller.abort();
      clearInterval(interval);
      document.removeEventListener("visibilitychange", update);
      window.removeEventListener("avioa:extra", update);
      window.removeEventListener("storage", update);
    };
  }, [id]);
  const rows =
    data?.protocol === 63 && data.id === id && data.day === today()
      ? data.items.filter((x) => Date.parse(x.expires) > Date.now())
      : [];
  return { count: rows.length, warning: rows.some((r) => r.attention) };
}
export function OfferBadge({
  count,
  warning,
}: {
  count: number;
  warning: boolean;
}) {
  return count ? (
    <span
      role="status"
      title={
        "Ofertas desde 15 % sin ver" +
        (warning ? " · Hay tarifas por validar" : "")
      }
      className="ml-auto shrink-0 rounded-full bg-rose-700 px-2 text-xs font-bold text-white"
    >
      {count}
      {warning ? " !" : ""}
      <span className="sr-only"> ofertas destacadas sin ver</span>
    </span>
  ) : null;
}
