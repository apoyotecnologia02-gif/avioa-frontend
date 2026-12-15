"use client";
import { useModulePermission } from "@/hooks/useModulePermission";
import EmailChat from "@/components/auxiliary-operational/email-chat";
import AuxiliaryAccessNotice from "@/components/auxiliary-operational/access-notice";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
export default function Page() {
  const permission = useModulePermission("AUXILIARY");
  if (!permission.canAccess) return <AuxiliaryAccessNotice />;

  return (
    <main className="mx-auto w-full max-w-7xl space-y-5">
      <Button variant="ghost" size="sm" asChild>
        <a href="/auxiliares">
          <ArrowLeft size={16} /> Volver a Auxiliares operativos
        </a>
      </Button>
      <header className="space-y-2 border-b border-border pb-5">
        <p className="m-0 text-sm font-medium text-muted-foreground">
          Auxiliares operativos
        </p>
        <h1 className="m-0 text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
          Redactar correos
        </h1>
        <p className="m-0 max-w-3xl text-sm leading-relaxed text-muted-foreground sm:text-base">
          Mensajes cercanos, cordiales y concisos para el equipo de aVioa. Firma:
          Equipo Auxiliares.
        </p>
      </header>
      <EmailChat module="auxiliary" />
    </main>
  );
}
