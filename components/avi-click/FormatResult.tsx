"use client";

import { cn } from "@/lib/utils";
import { OrderPresentation } from "@/types/avi-click.types";

export function OrderResult({
  presentation,
  className = "",
}: {
  presentation: OrderPresentation;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere] text-sm leading-relaxed",
        className,
      )}
    >
      {presentation.lines.map((line, i) => (
        <div
          className={line.level ? "font-bold" : undefined}
          key={i}
          role={line.level ? "heading" : undefined}
          aria-level={line.level || undefined}
        >
          {line.parts.length ? (
            line.parts.map((part, j) =>
              part.style === "bold" ? (
                <strong className="font-bold" key={j}>
                  {part.text}
                </strong>
              ) : part.style === "italic" ? (
                <em key={j}>{part.text}</em>
              ) : (
                <span key={j}>{part.text}</span>
              ),
            )
          ) : (
            <br />
          )}
        </div>
      ))}
    </div>
  );
}
