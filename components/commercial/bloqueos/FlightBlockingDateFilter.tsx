"use client";

import { useId, useState } from "react";
import { CalendarDays, RotateCcw } from "lucide-react";
import { es } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  calendarToFlightDate,
  flightDateToCalendar,
  formatFlightDate,
} from "@/lib/flight-blockings/dates";

function DateField({
  label,
  value,
  invalid,
  errorId,
  onChange,
}: {
  label: string;
  value: string;
  invalid: boolean;
  errorId: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const selected = flightDateToCalendar(value);

  return (
    <div className="grid w-full min-w-0 gap-1.5 sm:w-[180px]">
      <Label htmlFor={id}>{label}</Label>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            className="w-full justify-start font-normal"
            aria-label={`${label}: ${formatFlightDate(value, "dd/mm/aaaa")}`}
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? errorId : undefined}
          >
            <CalendarDays className="mr-2 size-4 shrink-0" aria-hidden="true" />
            <span className={value ? "" : "text-muted-foreground"}>
              {formatFlightDate(value, "dd/mm/aaaa")}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start" className="w-auto p-0">
          <Calendar
            mode="single"
            selected={selected}
            defaultMonth={selected}
            onSelect={(day) => {
              onChange(calendarToFlightDate(day));
              setOpen(false);
            }}
            locale={es}
            captionLayout="dropdown"
            startMonth={new Date(2020, 0, 1)}
            endMonth={new Date(new Date().getFullYear() + 10, 11, 1)}
            labels={{
              labelMonthDropdown: () => "Mes",
              labelYearDropdown: () => "Año",
            }}
            formatters={{
              formatMonthDropdown: (date) =>
                date.toLocaleString("es-CO", { month: "long" }),
            }}
          />
        </PopoverContent>
      </Popover>
    </div>
  );
}

export function FlightBlockingDateFilter({
  from,
  to,
  onChange,
}: {
  from: string;
  to: string;
  onChange: (range: { departureFrom: string; departureTo: string }) => void;
}) {
  const errorId = useId();
  const invalid = Boolean(from && to && from > to);

  return (
    <div
      role="group"
      aria-label="Filtrar por fecha de salida"
      className="flex w-full flex-wrap items-end gap-3 border-t border-border pt-3"
    >
      <DateField
        label="Salida desde"
        value={from}
        invalid={invalid}
        errorId={errorId}
        onChange={(departureFrom) =>
          onChange({ departureFrom, departureTo: to })
        }
      />
      <DateField
        label="Salida hasta"
        value={to}
        invalid={invalid}
        errorId={errorId}
        onChange={(departureTo) =>
          onChange({ departureFrom: from, departureTo })
        }
      />
      <Button
        type="button"
        variant="ghost"
        className="w-full sm:w-auto"
        disabled={!from && !to}
        onClick={() => onChange({ departureFrom: "", departureTo: "" })}
      >
        <RotateCcw className="mr-2 size-4" aria-hidden="true" />
        Limpiar fechas
      </Button>
      {invalid && (
        <p id={errorId} role="alert" className="w-full text-sm text-destructive">
          La fecha de salida desde debe ser anterior o igual a la fecha hasta.
        </p>
      )}
    </div>
  );
}
