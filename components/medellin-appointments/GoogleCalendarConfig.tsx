"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/axios";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle2, XCircle, RefreshCw, ExternalLink } from "lucide-react";
import { useAuthStore } from "@/store/authStore";

export function GoogleCalendarConfig() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = user?.role === "ADMIN";

  const [status, setStatus] = useState<{ connected: boolean; email: string } | null>(null);
  const [loading, setLoading] = useState(true);

  const checkStatus = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/medellin-appointments/oauth/status");
      setStatus(data);
    } catch {
      toast.error("Error al consultar el estado de Google Calendar");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkStatus();
  }, []);

  const handleConnect = async () => {
    try {
      const { data } = await api.get("/medellin-appointments/oauth/connect");
      window.location.href = data.url;
    } catch (error: any) {
      toast.error(error.response?.data?.message || "No se pudo iniciar la conexión con Google.");
    }
  };

  // Si no es admin, no renderizamos nada (ni el botón ni la tarjeta)
  if (!isAdmin) return null;

  if (loading) {
    return (
      <Card className="max-w-2xl mx-auto mt-6">
        <CardContent className="p-6 text-center text-sm text-muted-foreground">
          Verificando conexión con Google Calendar...
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-2xl mx-auto mt-6">
      <CardHeader>
        <CardTitle>Integración con Google Calendar</CardTitle>
        <CardDescription>
          Conecta la cuenta organizadora para generar enlaces de Google Meet automáticamente al crear citas virtuales.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center gap-3 p-4 border rounded-lg bg-muted/20">
          {status?.connected ? (
            <>
              <CheckCircle2 className="h-6 w-6 text-emerald-500" />
              <div>
                <p className="font-medium text-emerald-600 dark:text-emerald-400">Conectado</p>
                <p className="text-sm text-muted-foreground">Cuenta: {status.email}</p>
              </div>
            </>
          ) : (
            <>
              <XCircle className="h-6 w-6 text-destructive" />
              <div>
                <p className="font-medium text-destructive">No conectado</p>
                <p className="text-sm text-muted-foreground">
                  El sistema no puede generar links de Meet aún.
                </p>
              </div>
            </>
          )}
        </div>

        <div className="flex gap-2">
          <Button onClick={handleConnect} className="flex-1">
            <ExternalLink className="mr-2 h-4 w-4" />
            {status?.connected ? "Reconectar cuenta" : "Conectar Google Calendar"}
          </Button>
          <Button variant="outline" size="icon" onClick={checkStatus}>
            <RefreshCw className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}