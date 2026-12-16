"use client";

import { useModulePermission } from "@/hooks/useModulePermission";
import { useAuthStore } from "@/store/authStore";
import { Mode } from "@/types/avi-click.types";
import { useEffect, useState } from "react";
import { Card, CardDescription, CardHeader, CardTitle } from "../ui/card";
import { AviClickNavigation } from "./AviClickNavigation";
import EmailRedactor from "./EmailRedactor";
import FormatConversation from "./FormatConversation";

export default function AviClickPage() {
  // const { } = useModulePermission("AVI_CLICK")
  const user = useAuthStore((state) => state.user);
  const [mode, setMode] = useState<Mode>("oc");
  const [busy, setBusy] = useState(false);
  const [lastFormat, setLastFormat] = useState<"oc" | "clientes">("oc");

  useEffect(() => {
    if (
      new URLSearchParams(window.location.search).get("formato") === "clientes"
    ) {
      setMode("clientes");
      setLastFormat("clientes");
    }
  }, []);

  if (!user) {
    return <p className="p-4 text-muted-foreground">Cargando sesión…</p>;
  }

  //   if (!canAccess)
  //     return (
  //       <p className="p-4 text-muted-foreground" role="alert">
  //         No tienes permiso para acceder a AVI-Click.
  //       </p>
  //     );

  const change = (value: Mode) => {
    if (value !== "redactor") setLastFormat(value);
    setMode(value);
  };

  return (
    <Card className="@container w-full min-w-0 gap-0 py-0">
      <CardHeader className="px-4 pt-4">
        <CardTitle className="text-xl">AVI-Click</CardTitle>
        <CardDescription>Asistente de formatos aVioa</CardDescription>
      </CardHeader>
      <AviClickNavigation mode={mode} onChange={change} busy={busy} />
      <div
        className={mode === "redactor" ? "hidden" : "min-w-0"}
        hidden={mode === "redactor"}
      >
        <FormatConversation mode={lastFormat} onBusy={setBusy} />
      </div>
      {mode === "redactor" && <EmailRedactor onBusy={setBusy} />}
    </Card>
  );
}
