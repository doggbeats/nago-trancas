"use client";

import Image from "next/image";
import { Check, Clock3 } from "lucide-react";
import { formatCurrency, cn } from "@/lib/utils";
import { formatDuration } from "@/lib/time";
import type { Service } from "@prisma/client";

type ServicePickerProps = {
  services: Service[];
  value: string;
  onChange: (id: string) => void;
  accentColor?: string;
  softColor?: string;
  disabled?: boolean;
};

export function ServicePicker({
  services,
  value,
  onChange,
  accentColor = "#7A5230",
  softColor = "#F3E9DD",
  disabled,
}: ServicePickerProps) {
  return (
    <section aria-label="Servi?os dispon?veis">
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-display text-[12px] font-semibold text-brand">01</span>
            <span className="h-px w-5 bg-brand/30" />
            <span className="section-label">Servi?o</span>
          </div>
          <h2 className="mt-2 font-display text-xl font-semibold">O que voc? vai fazer?</h2>
        </div>
        <span className="hidden text-xs text-muted sm:block">Toque para ver os hor?rios</span>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
        {services.map((service, index) => {
          const selected = service.id === value;
          return (
            <button
              key={service.id}
              type="button"
              onClick={() => onChange(service.id)}
              disabled={disabled}
              aria-pressed={selected}
              className={cn(
                "group relative flex w-full animate-fade-up items-stretch gap-3 overflow-hidden rounded-2xl border p-2.5 text-left transition-all duration-200 active:scale-[0.99] sm:block sm:p-3.5",
                "hover:-translate-y-0.5 hover:shadow-card",
                selected
                  ? "border-transparent bg-white shadow-card"
                  : "border-line bg-white hover:border-transparent",
              )}
              style={{
                animationDelay: `${Math.min(index * 70, 420)}ms`,
                ...( { ["--accent" as string]: accentColor, ["--soft" as string]: softColor } ),
                ...(selected ? { backgroundColor: "#FFFFFF", borderColor: accentColor } : {}),
              }}
            >
              <span
                aria-hidden
                className="pointer-events-none absolute inset-0 z-0 opacity-0 transition-opacity duration-200 group-hover:opacity-100"
                style={{ backgroundColor: accentColor }}
              />

              {service.imageUrl ? (
                <div className="relative z-[1] h-[108px] w-[84px] shrink-0 overflow-hidden rounded-xl bg-zinc-100 sm:-mx-3.5 sm:-mt-3.5 sm:mb-3 sm:h-auto sm:w-auto sm:aspect-[16/10] sm:rounded-none">
                  <Image
                    src={service.imageUrl}
                    alt={`Servi?o ${service.name}`}
                    fill
                    sizes="(max-width: 640px) 84px, (max-width: 1024px) 45vw, 270px"
                    className="object-cover object-top transition duration-500 group-hover:scale-[1.04] sm:object-[center_30%]"
                  />
                  <span className="pointer-events-none absolute inset-x-0 bottom-0 hidden h-10 bg-gradient-to-t from-black/25 to-transparent sm:block" />
                </div>
              ) : null}

              <div className="relative z-[1] flex min-w-0 flex-1 flex-col justify-center sm:block">
                <div className="flex items-start justify-between gap-2">
                  <p
                    className={cn(
                      "text-[14px] font-bold leading-snug transition-colors duration-200 group-hover:!text-white",
                      selected ? "" : "text-ink",
                    )}
                    style={selected ? { color: accentColor } : undefined}
                  >
                    {service.name}
                  </p>
                  <span
                    className={cn(
                      "mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border transition-all duration-200",
                      selected
                        ? "border-transparent text-white group-hover:bg-white/20 group-hover:ring-1 group-hover:ring-white/50"
                        : "border-zinc-200 text-transparent group-hover:border-white/50 group-hover:text-white",
                    )}
                    style={selected ? { backgroundColor: accentColor } : undefined}
                  >
                    <Check className="h-3 w-3" strokeWidth={3} />
                  </span>
                </div>

                {service.description ? (
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-muted transition-colors duration-200 group-hover:text-white/80">
                    {service.description}
                  </p>
                ) : null}

                <div className="mt-1.5 flex items-center gap-2 text-[11px] font-medium text-muted transition-colors duration-200 group-hover:text-white/85">
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="h-3 w-3" />
                    {formatDuration(service.durationMinutes)}
                  </span>
                  {service.priceCents ? (
                    <>
                      <span className="h-1 w-1 rounded-full bg-zinc-300 transition-colors duration-200 group-hover:bg-white/50" />
                      <span
                        className={cn(
                          "font-semibold transition-colors duration-200 group-hover:!text-white",
                          selected ? "" : "text-ink",
                        )}
                        style={selected ? { color: accentColor } : undefined}
                      >
                        {formatCurrency(service.priceCents)}
                      </span>
                    </>
                  ) : null}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
