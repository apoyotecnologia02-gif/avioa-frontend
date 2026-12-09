import { AlertCircle, Building2, Clock3, Link2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { directoryStats } from "./selectors";

interface Props {
  stats: ReturnType<typeof directoryStats>;
  overdueSelected: boolean;
  onOverdue: () => void;
}

export function ResumenDirectorio({ stats: s, overdueSelected, onOverdue }: Props) {
  const items = [
    {
      label: "Proveedores registrados",
      value: s.total,
      sub: "Contactos comerciales",
      icon: Building2,
    },
    {
      label: "Conectados con tecnología",
      value: s.connected,
      sub: `${s.total - s.connected} por validar o conectar`,
      icon: Link2,
    },
    {
      label: "Seguimientos pendientes",
      value: s.pending,
      sub: `${s.highPriority} oportunidades de prioridad alta`,
      icon: Clock3,
    },
  ];

  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {items.map((item) => (
        <Card key={item.label} className="bg-card border-border shadow-sm">
          <CardContent className="p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-muted-foreground">
                {item.label}
              </p>
              <item.icon className="h-5 w-5 text-primary" />
            </div>
            <p className="mt-3 text-3xl font-bold text-foreground">{item.value}</p>
            <p className="text-xs text-muted-foreground">{item.sub}</p>
          </CardContent>
        </Card>
      ))}
      <Button
        variant="outline"
        onClick={onOverdue}
        className={`h-auto min-h-32 items-start justify-start whitespace-normal p-4 text-left border-border ${
          overdueSelected ? "ring-2 ring-rose-500" : ""
        }`}
      >
        <div>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <AlertCircle className="h-5 w-5 text-rose-500" />
            Vencidos · hoy
          </p>
          <p className="mt-3 text-3xl font-bold text-foreground">{s.overdue}</p>
          <p className="text-xs text-muted-foreground">
            {s.dueToday} para hacer hoy
          </p>
        </div>
      </Button>
    </section>
  );
}