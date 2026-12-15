import { ExternalLink, UserRoundSearch } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const procuraduriaUrl =
  "https://www.procuraduria.gov.co/Pages/consulta-de-antecedentes.aspx";

export default function PassengerNameCheck() {
  return (
    <Card className="mb-5" aria-labelledby="name-check-title">
      <CardHeader>
        <CardTitle
          id="name-check-title"
          className="flex items-center gap-2 text-lg"
        >
          <UserRoundSearch size={21} /> Contrastar nombres sin foto
        </CardTitle>
        <CardDescription>
          Si solo tienes el número de cédula, consulta la fuente oficial y
          contrasta el nombre que aparece con el de la reserva. Esta revisión se
          completa fuera del portal.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Button variant="outline" asChild>
          <a
            href={procuraduriaUrl}
            target="_blank"
            rel="noopener noreferrer"
            referrerPolicy="no-referrer"
          >
            Consultar nombres en Procuraduría
            <ExternalLink size={15} />
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}
