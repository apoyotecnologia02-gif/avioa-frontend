"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { isAdminRole } from "@/lib/roles";
import { Button } from "@/components/ui/button";
import { ExternalAccessView } from "@/components/admin/external-access/ExternalAccessView";

export default function AdminExternalAccessPage() {
  const { user, isLoading } = useAuth();

  if (isLoading) return null;

  if (!isAdminRole(user?.role)) {
    return (
      <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-6">
        <div className="mb-2 flex items-center gap-2 text-destructive">
          <ShieldAlert className="h-5 w-5" />
          <h2 className="text-lg font-semibold">Acceso restringido</h2>
        </div>
        <p className="mb-4 text-sm text-muted-foreground">
          Solo los usuarios con rol ADMIN pueden administrar agentes externos y
          API Keys.
        </p>
        <Button asChild variant="outline">
          <Link href="/dashboard">Volver al inicio</Link>
        </Button>
      </div>
    );
  }

  return <ExternalAccessView />;
}
