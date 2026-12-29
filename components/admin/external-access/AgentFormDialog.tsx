"use client";

import { useEffect, useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Plus, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import type {
  CreateExternalAgentDto,
  ExternalAgent,
  UpdateExternalAgentDto,
} from "@/types/external-access.types";

const agentSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "El nombre debe tener al menos 2 caracteres")
    .max(120, "El nombre es demasiado largo"),
  description: z.string().trim().max(500).optional(),
  rateLimitPerMin: z.coerce
    .number({ invalid_type_error: "Ingresa un número válido" })
    .int("Debe ser un número entero")
    .min(1, "Mínimo 1 petición por minuto")
    .max(10000, "Máximo 10,000 peticiones por minuto"),
  isActive: z.boolean().default(true),
});

type AgentFormValues = z.infer<typeof agentSchema>;

interface AgentFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agent?: ExternalAgent | null;
  isSubmitting?: boolean;
  onSubmit: (
    data: CreateExternalAgentDto | UpdateExternalAgentDto,
  ) => Promise<void>;
}

export function AgentFormDialog({
  open,
  onOpenChange,
  agent,
  isSubmitting = false,
  onSubmit,
}: AgentFormDialogProps) {
  const isEditing = Boolean(agent);
  const [allowedIps, setAllowedIps] = useState<string[]>([]);
  const [ipInput, setIpInput] = useState("");
  const [ipError, setIpError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<AgentFormValues>({
    resolver: zodResolver(agentSchema),
    defaultValues: {
      name: "",
      description: "",
      rateLimitPerMin: 120,
      isActive: true,
    },
  });

  useEffect(() => {
    if (!open) return;
    if (agent) {
      reset({
        name: agent.name,
        description: agent.description ?? "",
        rateLimitPerMin: agent.rateLimitPerMin ?? 120,
        isActive: agent.isActive,
      });
      setAllowedIps(agent.allowedIps ?? []);
    } else {
      reset({
        name: "",
        description: "",
        rateLimitPerMin: 120,
        isActive: true,
      });
      setAllowedIps([]);
    }
    setIpInput("");
    setIpError(null);
  }, [open, agent, reset]);

  const handleAddIp = () => {
    const value = ipInput.trim();
    if (!value) return;
    if (/\s/.test(value)) {
      setIpError("La IP o CIDR no debe contener espacios");
      return;
    }
    if (allowedIps.includes(value)) {
      setIpError("Esta IP ya está en la lista");
      return;
    }
    setAllowedIps((prev) => [...prev, value]);
    setIpInput("");
    setIpError(null);
  };

  const handleRemoveIp = (ip: string) => {
    setAllowedIps((prev) => prev.filter((item) => item !== ip));
  };

  const handleFormSubmit = async (values: AgentFormValues) => {
    const basePayload = {
      name: values.name,
      description: values.description || undefined,
      rateLimitPerMin: values.rateLimitPerMin,
      allowedIps,
    };

    if (isEditing) {
      await onSubmit({
        ...basePayload,
        isActive: values.isActive,
      });
    } else {
      await onSubmit(basePayload);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle>
            {isEditing ? "Editar agente externo" : "Nuevo agente externo"}
          </DialogTitle>
          <DialogDescription>
            {isEditing
              ? "Actualiza la configuración, límite de peticiones y lista de IPs permitidas."
              : "Crea un agente externo para emitir API Keys y asignar permisos por módulo."}
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit(handleFormSubmit)}
          className="space-y-4 pt-2"
        >
          <div className="space-y-1.5">
            <Label htmlFor="agent-name">Nombre *</Label>
            <Input
              id="agent-name"
              placeholder="Ej. Integración ERP / N8N"
              {...register("name")}
            />
            {errors.name && (
              <p className="text-xs text-destructive">{errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="agent-description">Descripción</Label>
            <Textarea
              id="agent-description"
              placeholder="Describe el propósito de este agente externo..."
              rows={2}
              {...register("description")}
            />
            {errors.description && (
              <p className="text-xs text-destructive">
                {errors.description.message}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="agent-rate-limit">Límite (req/min) *</Label>
              <Input
                id="agent-rate-limit"
                type="number"
                min={1}
                max={10000}
                {...register("rateLimitPerMin")}
              />
              {errors.rateLimitPerMin && (
                <p className="text-xs text-destructive">
                  {errors.rateLimitPerMin.message}
                </p>
              )}
            </div>

            {isEditing && (
              <div className="flex flex-col justify-end pb-1">
                <div className="flex items-center justify-between rounded-md border px-3 py-2">
                  <Label htmlFor="agent-active" className="cursor-pointer">
                    Agente activo
                  </Label>
                  <Controller
                    name="isActive"
                    control={control}
                    render={({ field }) => (
                      <Switch
                        id="agent-active"
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    )}
                  />
                </div>
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="agent-ip-input">
              IPs permitidas (opcional)
            </Label>
            <div className="flex gap-2">
              <Input
                id="agent-ip-input"
                placeholder="Ej. 192.168.1.10 o 10.0.0.0/24"
                value={ipInput}
                onChange={(e) => {
                  setIpInput(e.target.value);
                  if (ipError) setIpError(null);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddIp();
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="shrink-0"
                onClick={handleAddIp}
              >
                <Plus className="mr-1 h-4 w-4" />
                Agregar
              </Button>
            </div>
            {ipError && <p className="text-xs text-destructive">{ipError}</p>}

            {allowedIps.length > 0 ? (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {allowedIps.map((ip) => (
                  <Badge
                    key={ip}
                    variant="secondary"
                    className="gap-1 font-mono text-xs"
                  >
                    {ip}
                    <button
                      type="button"
                      onClick={() => handleRemoveIp(ip)}
                      className="ml-0.5 rounded-full hover:text-destructive"
                      aria-label={`Quitar IP ${ip}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                Sin IPs configuradas: el agente podrá conectarse desde cualquier
                dirección IP.
              </p>
            )}
          </div>

          <DialogFooter className="pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              )}
              {isEditing ? "Guardar cambios" : "Crear agente"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
