import { Mail, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
export default function EmailWriterLauncher({ href }: { href: string }) {
  return (
    <Button variant="outline" size="sm" asChild>
      <a
        href={href}
        aria-label="Redactar un correo con inteligencia artificial"
      >
        <Mail size={16} aria-hidden="true" />
        <span>Redactar correo con IA</span>
        <Sparkles size={14} aria-hidden="true" />
      </a>
    </Button>
  );
}
