"use client";

import { CalendarX2, Check, Clock3 } from "lucide-react";
import type { AvailabilitySlot } from "@/lib/availability";
import { formatDateWithWeekday } from "@/lib/time";
import { cn } from "@/lib/utils";

type TimeSlotGridProps = {
  slots: AvailabilitySlot[];
  selectedTime: number | null;
  dateKey: string | null;
  loading?: boolean;
  accentColor?: string;
  softColor?: string;
  onSelect: (startMinutes: number) => void;
};

export function TimeSlotGrid({
  slots,
  selectedTime,
  dateKey,
  loading = false,
  accentColor = "#7A5230",
  softColor = "#F3E9DD",
  onSelect,
}: TimeSlotGridProps) {
  const availableCount = slots.filter((slot) => slot.available).length;

  return (
    <section id="horarios" className="card p-5 sm:p-6" aria-label="Horários disponíveis">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-display text-[12px] font-semibold text-brand">03</span>
            <span className="h-px w-5 bg-brand/30" />
            <span className="section-label">Horário</span>
          </div>
          <h2 className="mt-2 font-display text-[1.35rem] font-semibold leading-tight">
            {dateKey ? "Escolha seu horário" : "Selecione um dia"}
          </h2>
          {dateKey ? (
            <p className="mt-1 text-[13px] capitalize text-muted">{formatDateWithWeekday(dateKey)}</p>
          ) : null}
        </div>
        {slots.length > 0 ? (
          <span
            className="badge shrink-0 border-transparent"
            style={{ backgroundColor: softColor, color: accentColor }}
          >
            {availableCount} livre{availableCount === 1 ? "" : "s"}
          </span>
        ) : null}
      </div>

      {!dateKey ? (
        <div className="mt-6 rounded-2xl border border-dashed border-line bg-zinc-50/70 px-5 py-10 text-center">
          <CalendarX2 className="mx-auto h-7 w-7 text-zinc-300" />
          <p className="mt-3 text-sm font-semibold text-ink">Nenhum dia selecionado</p>
          <p className="mt-1 text-xs text-muted">Toque em um dia disponível no calendário.</p>
        </div>
      ) : loading ? (
        <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {Array.from({ length: 9 }).map((_, index) => (
            <div key={index} className="skeleton h-12 rounded-xl" />
          ))}
        </div>
      ) : slots.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-line bg-zinc-50/70 px-5 py-10 text-center">
          <CalendarX2 className="mx-auto h-7 w-7 text-zinc-300" />
          <p className="mt-3 text-sm font-semibold text-ink">Sem horários neste dia</p>
          <p className="mt-1 text-xs text-muted">
            Este dia está fechado ou não possui vagas. Escolha outra data.
          </p>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-3 gap-2 sm:grid-cols-4">
          {slots.map((slot) => {
            const selected = selectedTime === slot.startMinutes;
            return (
              <button
                key={slot.startMinutes}
                type="button"
                disabled={!slot.available}
                onClick={() => onSelect(slot.startMinutes)}
                aria-label={`${slot.time}${slot.available ? " disponível" : " indisponível"}`}
                aria-pressed={selected}
                className={cn(
                  "group relative flex h-12 items-center justify-center gap-1.5 rounded-xl border text-[14px] font-bold transition-all duration-200 active:scale-95",
                  selected
                    ? "border-transparent text-white shadow-[0_10px_24px_-12px_rgba(74,50,34,0.6)]"
                    : slot.available
                      ? "border-line bg-white text-ink hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-sm"
                      : "cursor-not-allowed border-transparent bg-zinc-50 text-zinc-300",
                )}
                style={
                  selected
                    ? { backgroundColor: accentColor }
                    : slot.available
                      ? undefined
                      : undefined
                }
              >
                {selected ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : null}
                <span className={cn(!slot.available && "line-through decoration-zinc-300")}>
                  {slot.time}
                </span>
                {slot.available && !selected ? (
                  <span
                    aria-hidden
                    className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full opacity-60"
                    style={{ backgroundColor: accentColor }}
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      )}

      {slots.length > 0 ? (
        <p className="mt-4 flex items-center gap-1.5 text-[11px] text-muted">
          <Clock3 className="h-3.5 w-3.5" />
          Horários riscados já estão ocupados. A disponibilidade é atualizada em tempo real.
        </p>
      ) : null}
    </section>
  );
}
