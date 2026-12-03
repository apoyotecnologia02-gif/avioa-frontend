"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Calendar,
  FileText,
  Gift,
  FileCheck,
  Sparkles,
  Plane,
} from "lucide-react";
import { AbsencesModal } from "@/components/leaves-container/page";
import { CertificatesModal } from "@/components/certficados/page";
import { FlightDeals } from "./FlightDeals";


interface FeedQuickActionsProps {
  onFlightDealsClick?: () => void;
}

export function FeedQuickActions({
  onFlightDealsClick,
}: FeedQuickActionsProps = {}) {
  const router = useRouter();
  const [isAbsencesOpen, setIsAbsencesOpen] = useState(false);
  const [isCertificatesOpen, setIsCertificatesOpen] = useState(false);

  const actions = [
    {
      icon: Calendar,
      label: "Solicitar Vacaciones",
      onClick: () => router.push("/leaves"),
    },
    {
      icon: FileText,
      label: "Ausencias",
      onClick: () => setIsAbsencesOpen(true),
    },
    // {
    //   icon: Gift,
    //   label: "Ver Beneficios",
    //   onClick: () => router.push("/points"),
    // },
    {
      icon: FileCheck,
      label: "Certificados laborales",
      onClick: () => router.push("/certificados"),
    },

    {
      icon: Plane,
      label: "Ofertas de vuelos",
      onClick: onFlightDealsClick,
    },
  ];

  return (
    <>
      <div className="h-full w-full bg-card rounded-2xl border border-border/50 shadow-sm p-5 flex flex-col">
        <h2 className="text-sm font-semibold text-foreground mb-4 flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-primary" />
          Acciones rápidas
        </h2>

        <div className="space-y-2 flex-1">
          {actions.map((action) => (
            <button
              key={action.label}
              onClick={action.onClick}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-muted/60 transition-colors text-sm text-muted-foreground group text-left"
            >
              <action.icon className="w-5 h-5 text-primary shrink-0" />
              <span className="group-hover:text-foreground transition-colors leading-tight">
                {action.label}
              </span>
            </button>
          ))}

          {/* Botón de Ofertas de vuelos — solo mobile */}
          {/* {onFlightDealsClick && (
            <button
              onClick={onFlightDealsClick}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-lg hover:bg-muted/60 transition-colors text-sm text-muted-foreground group text-left lg:hidden"
            >
              <Plane className="w-5 h-5 text-primary shrink-0" />
              <span className="group-hover:text-foreground transition-colors leading-tight">
                Ofertas de vuelos
              </span>
            </button>
          )} */}
        </div>
      </div>

      {/* Modales */}
      <AbsencesModal
        isOpen={isAbsencesOpen}
        onClose={() => setIsAbsencesOpen(false)}
      />
      <CertificatesModal
        isOpen={isCertificatesOpen}
        onClose={() => setIsCertificatesOpen(false)}
      />
    </>
  );
}
