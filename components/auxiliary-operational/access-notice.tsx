import { LockKeyhole } from "lucide-react";
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function AuxiliaryAccessNotice() {
  return (
    <Card className="mx-auto my-8 w-full max-w-xl">
      <CardHeader className="items-center text-center">
        <span className="mb-2 grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
          <LockKeyhole size={20} aria-hidden="true" />
        </span>
        <CardTitle>No tienes acceso a Auxiliares operativos</CardTitle>
        <CardDescription>
          Tu cuenta no tiene permiso para ver este módulo.
        </CardDescription>
      </CardHeader>
    </Card>
  );
}
