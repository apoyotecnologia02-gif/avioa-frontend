"use client";

import { Cake, CheckCircle2, Clock, Eye } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { MonthBirthday } from "@/hooks/useBirthdayMonth";

interface Props {
  items: MonthBirthday[];
  onSelect: (item: MonthBirthday) => void;
}

export function BirthdayMonthList({ items, onSelect }: Props) {
  return (
    <div className="flex flex-col gap-2">
      {items.map((b) => (
        <button
          key={b.userId}
          type="button"
          onClick={() => onSelect(b)}
          className="text-left w-full rounded-lg border bg-card hover:border-primary/50 hover:bg-muted/30 transition-colors p-3 md:p-4 flex items-center gap-3 md:gap-4"
        >
          <Avatar className="h-10 w-10 md:h-12 md:w-12 shrink-0">
            <AvatarImage src={b.avatarUrl ?? undefined} alt={b.name} />
            <AvatarFallback>
              {getInitials(b.name)}
            </AvatarFallback>
          </Avatar>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-medium truncate">{b.name}</p>
              <StatusBadge birthday={b} />
            </div>
            <p className="text-xs md:text-sm text-muted-foreground truncate">
              Día {b.day}
              {b.department ? ` · ${b.department}` : ""}
              {b.position ? ` · ${b.position}` : ""}
            </p>
          </div>

          <div className="shrink-0 text-muted-foreground">
            {b.publishedPost ? (
              <Eye className="h-4 w-4" />
            ) : b.scheduledMessage ? (
              <CheckCircle2 className="h-4 w-4 text-amber-500" />
            ) : (
              <Clock className="h-4 w-4" />
            )}
          </div>
        </button>
      ))}
    </div>
  );
}

function StatusBadge({ birthday }: { birthday: MonthBirthday }) {
  if (birthday.publishedPost) {
    return (
      <Badge
        variant="outline"
        className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
      >
        Publicado
      </Badge>
    );
  }
  if (birthday.alreadyPassed) {
    return (
      <Badge
        variant="outline"
        className="border-destructive/40 text-destructive"
      >
        Ya pasó sin publicar
      </Badge>
    );
  }
  if (birthday.scheduledMessage) {
    return (
      <Badge
        variant="outline"
        className="border-amber-500/40 text-amber-600 dark:text-amber-400"
      >
        Preparado
      </Badge>
    );
  }
  return <Badge variant="secondary">Sin preparar</Badge>;
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase() ?? "")
    .join("");
}