"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import type { MonthAvailability } from "@/lib/availability";
import {
  WEEKDAYS_LETTERS,
  daysInMonth,
  firstWeekdayOfMonth,
  monthLabel,
  type DateKey,
} from "@/lib/time";
import { cn } from "@/lib/utils";

type BookingCalendarProps = {
  year: number;
  month: number;
  availability: MonthAvailability;
  selectedDate: DateKey | null;
  todayKey: DateKey;
  maxDateKey: DateKey;
  minDateKey: DateKey;
  loading?: boolean;
  accentColor?: string;
  softColor?: string;
  onSelect: (dateKey: DateKey) => void;
  onMonthChange: (year: number, month: number) => void;
};

export function BookingCalendar({
  year,
  month,
  availability,
  selectedDate,
  todayKey,
  maxDateKey,
  minDateKey,
  loading = false,
  accentColor = "#7A5230",
  softColor = "#F3E9DD",
  onSelect,
  onMonthChange,
}: BookingCalendarProps) {
  const totalDays = daysInMonth(year, month);
  const offset = firstWeekdayOfMonth(year, month);
  const cells = Array.from({ length: offset + totalDays }, (_, index) => {
    if (index < offset) return null;
    const day = index - offset + 1;
    return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  });

  const currentMonthKey = `${year}-${String(month).padStart(2, "0")}`;
  const minMonthKey = minDateKey.slice(0, 7);
  const maxMonthKey = maxDateKey.slice(0, 7);
  const canPrev = currentMonthKey > minMonthKey;
  const canNext = currentMonthKey < maxMonthKey;

  function changeMonth(delta: number) {
    const date = new Date(Date.UTC(year, month - 1 + delta, 1));
    onMonthChange(date.getUTCFullYear(), date.getUTCMonth() + 1);
  }

  return (
    <section className="card overflow-hidden p-5 sm:p-6" aria-label="Calendário de disponibilidade">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-display text-[12px] font-semibold text-brand">02</span>
            <span className="h-px w-5 bg-brand/30" />
            <span className="section-label">Dia</span>
          </div>
          <h2 className="mt-2 font-display text-[1.35rem] font-semibold capitalize leading-tight">
            {monthLabel(year, month)}
          </h2>
          <p className="mt-0.5 text-[11.5px] text-muted">Toque em um dia com vaga.</p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            disabled={!canPrev || loading}
            aria-label="Mês anterior"
            className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-white text-ink transition active:scale-95 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => changeMonth(1)}
            disabled={!canNext || loading}
            aria-label="Próximo mês"
            className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-white text-ink transition active:scale-95 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-35"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS_LETTERS.map((label, index) => (
          <div
            key={`${label}-${index}`}
            className="pb-1 text-center text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400"
          >
            {label}
          </div>
        ))}

        {cells.map((dateKey, index) => {
          if (!dateKey) return <div key={`empty-${index}`} className="h-11 sm:h-12" />;

          const info = availability[dateKey];
          const available = Boolean(info?.availableCount && info.availableCount > 0);
          const isSelected = dateKey === selectedDate;
          const isToday = dateKey === todayKey;
          const inWindow = Boolean(info?.inWindow);
          const disabled = !available || !inWindow;
          const dayNumber = Number(dateKey.slice(-2));

          return (
            <button
              key={dateKey}
              type="button"
              onClick={() => onSelect(dateKey)}
              disabled={disabled || loading}
              aria-label={`Dia ${dayNumber}, ${
                available ? `${info.availableCount} horários disponíveis` : "sem disponibilidade"
              }${isSelected ? ", selecionado" : ""}`}
              aria-pressed={isSelected}
              className={cn(
                "relative flex h-11 flex-col items-center justify-center rounded-xl text-[13px] font-semibold transition-all duration-200 active:scale-95 sm:h-12 sm:text-sm",
                isSelected
                  ? "text-white shadow-[0_10px_20px_-10px_rgba(74,50,34,0.65)]"
                  : available
                    ? "text-ink hover:-translate-y-0.5 hover:bg-zinc-50 hover:shadow-sm"
                    : "cursor-not-allowed text-zinc-300",
                !isSelected && available && "bg-white",
                isToday && !isSelected && available && "ring-1 ring-inset ring-zinc-200",
              )}
              style={
                isSelected
                  ? { backgroundColor: accentColor }
                  : available
                    ? { backgroundColor: softColor }
                    : undefined
              }
            >
              <span className={cn(isToday && !isSelected && "underline decoration-zinc-300 underline-offset-4")}>
                {dayNumber}
              </span>
              {available && !isSelected ? (
                <span
                  aria-hidden
                  className="absolute bottom-1.5 h-1 w-1 rounded-full"
                  style={{ backgroundColor: accentColor }}
                />
              ) : null}
              {!available && inWindow ? (
                <span aria-hidden className="absolute bottom-1.5 h-1 w-1 rounded-full bg-zinc-200" />
              ) : null}
            </button>
          );
        })}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-line pt-4 text-[11px] font-medium text-muted sm:grid-cols-4">
        <LegendItem color={softColor} label="Disponível" dotColor={accentColor} />
        <LegendItem color={accentColor} label="Selecionado" />
        <LegendItem color="#F4F4F6" label="Indisponível" />
        <LegendItem color="#FFFFFF" label="Sem seleção" border />
      </div>

      {loading ? (
        <p className="mt-3 text-center text-xs font-medium text-muted">Atualizando agenda…</p>
      ) : null}
    </section>
  );
}

function LegendItem({
  color,
  label,
  dotColor,
  border,
}: {
  color: string;
  label: string;
  dotColor?: string;
  border?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={cn("relative h-3.5 w-3.5 rounded-[5px]", border && "ring-1 ring-line")}
        style={{ backgroundColor: color }}
      >
        {dotColor ? (
          <span
            className="absolute left-1/2 top-1/2 h-1 w-1 -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ backgroundColor: dotColor }}
          />
        ) : null}
      </span>
      {label}
    </span>
  );
}
