"use client";

import { Mode } from "@/types/avi-click.types";
import { FileText, Icon, MessageSquare, Users } from "lucide-react";
import { Button } from "../ui/button";

const tabs = [
  { mode: "oc", label: "Plantilla correos / OC", icon: FileText },
  {
    mode: "clientes",
    label: "Plantilla datos clientes extensión",
    icon: Users,
  },
  { mode: "redactor", label: "Redactor de correos", icon: MessageSquare },
];

export function AviClickNavigation({
  mode,
  onChange,
  busy,
}: {
  mode: Mode;
  onChange: (mode: Mode) => void;
  busy: boolean;
}) {
  return (
    <nav
      aria-label="Formatos AVI-Click"
      className="flex flex-wrap gap-2 border-b p-3"
    >
      {tabs.map(({ mode: value, label, icon: Icon }) => (
        <Button
          key={value}
          type="button"
          variant={mode === value ? "default" : "outline"}
          aria-pressed={mode === value}
          disabled={busy}
          onClick={() => onChange(value as Mode)}
          className="h-auto whitespace-normal"
        >
          <Icon />
          {label}
        </Button>
      ))}
    </nav>
  );
}
