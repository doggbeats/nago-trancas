"use client";

import { useCallback, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import { ArrowDown, Camera, Clock3, MapPin, Sparkles } from "lucide-react";
import { StoreLogo } from "@/components/brand/store-logo";
import { BookingCalendar } from "@/components/booking/booking-calendar";
import { ServicePicker } from "@/components/booking/service-picker";
import { TimeSlotGrid } from "@/components/booking/time-slot-grid";
import type { AvailabilitySlot, MonthAvailability } from "@/lib/availability";
import type { PublicBookingData } from "@/lib/public-page";
import {
  WEEKDAYS_SHORT,
  addDaysKey,
  formatDateLong,
  formatDateShort,
  minutesToTime,
  type DateKey,
} from "@/lib/time";

const BookingDialog = dynamic(
  () => import("@/components/booking/booking-dialog").then((module) => module.BookingDialog),
  {
    loading: () => (
      <div
        role="status"
        aria-live="polite"
        className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 sm:items-center sm:p-6"
      >
        <div className="w-full max-w-xl rounded-t-[28px] bg-white px-6 py-8 text-center text-sm font-medium text-muted shadow-float sm:rounded-[28px]">
          Preparando confirmação…
        </div>
      </div>
    ),
  },
);

type BookingExperienceProps = {
  data: PublicBookingData;
};

export function BookingExperience({ data }: BookingExperienceProps) {
  const { tenant } = data;
  const [serviceId, setServiceId] = useState(data.initialServiceId);
  const [year, setYear] = useState(data.initialYear);
  const [month, setMonth] = useState(data.initialMonth);
  const [availability, setAvailability] = useState<MonthAvailability>(data.initialAvailability);
  const [selectedDate, setSelectedDate] = useState<DateKey | null>(data.initialDate);
  const [slots, setSlots] = useState<AvailabilitySlot[]>(data.initialSlots);
  const [selectedTime, setSelectedTime] = useState<number | null>(null);
  const [monthLoading, setMonthLoading] = useState(false);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const monthRequest = useRef(0);
  const slotRequest = useRef(0);

  const service = tenant.services.find((item) => item.id === serviceId) ?? tenant.services[0];
  const selectedSlot = slots.find((slot) => slot.startMinutes === selectedTime) ?? null;
  const maxDateKey = addDaysKey(data.todayKey, tenant.maxAdvanceDays);
  const minDateKey = data.todayKey;

  const fetchSlots = useCallback(
    async (nextServiceId: string, dateKey: DateKey) => {
      const requestId = ++slotRequest.current;
      setSlotsLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          slug: tenant.slug,
          serviceId: nextServiceId,
          date: dateKey,
        });
        const response = await fetch(`/api/availability?${params.toString()}`, {
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => null)) as
          | { slots?: AvailabilitySlot[]; error?: string }
          | null;
        if (requestId !== slotRequest.current) return;
        if (!response.ok || !payload?.slots) {
          setError(payload?.error ?? "Não foi possível carregar os horários.");
          setSlots([]);
          return;
        }
        setSlots(payload.slots);
        setSelectedTime((current) =>
          payload.slots?.some((slot) => slot.startMinutes === current && slot.available)
            ? current
            : null,
        );
      } catch {
        if (requestId !== slotRequest.current) return;
        setError("Falha ao carregar os horários. Tente novamente.");
        setSlots([]);
      } finally {
        if (requestId === slotRequest.current) setSlotsLoading(false);
      }
    },
    [tenant.slug],
  );

  const loadMonth = useCallback(
    async (
      nextServiceId: string,
      nextYear: number,
      nextMonth: number,
      behavior: "select-first" | "keep-selection",
    ) => {
      const requestId = ++monthRequest.current;
      setMonthLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          slug: tenant.slug,
          serviceId: nextServiceId,
          year: String(nextYear),
          month: String(nextMonth),
        });
        const response = await fetch(`/api/availability?${params.toString()}`, {
          cache: "no-store",
        });
        const payload = (await response.json().catch(() => null)) as
          | { days?: MonthAvailability; error?: string }
          | null;
        if (requestId !== monthRequest.current) return;
        if (!response.ok || !payload?.days) {
          setError(payload?.error ?? "Não foi possível carregar o calendário.");
          return;
        }

        setAvailability(payload.days);

        const firstAvailable = Object.entries(payload.days).find(
          ([, value]) => value.availableCount > 0,
        )?.[0] as DateKey | undefined;

        let nextDate: DateKey | null = null;
        if (behavior === "select-first") {
          nextDate = firstAvailable ?? null;
        } else if (selectedDate && payload.days[selectedDate]?.availableCount) {
          nextDate = selectedDate;
        } else {
          nextDate = firstAvailable ?? null;
        }

        setSelectedDate(nextDate);
        setSelectedTime(null);
        if (nextDate) {
          await fetchSlots(nextServiceId, nextDate);
        } else {
          setSlots([]);
        }
      } catch {
        if (requestId !== monthRequest.current) return;
        setError("Falha ao carregar o calendário. Tente novamente.");
      } finally {
        if (requestId === monthRequest.current) setMonthLoading(false);
      }
    },
    [fetchSlots, selectedDate, tenant.slug],
  );

  function handleServiceChange(nextServiceId: string) {
    if (nextServiceId === serviceId) return;
    setServiceId(nextServiceId);
    setSelectedTime(null);
    setSlots([]);
    setSelectedDate(null);
    setDialogOpen(false);
    void loadMonth(nextServiceId, year, month, "select-first");
  }

  function handleMonthChange(nextYear: number, nextMonth: number) {
    setYear(nextYear);
    setMonth(nextMonth);
    setSelectedTime(null);
    setSlots([]);
    setSelectedDate(null);
    void loadMonth(serviceId, nextYear, nextMonth, "select-first");
  }

  function handleDateSelect(dateKey: DateKey) {
    if (dateKey === selectedDate && slots.length > 0) return;
    setSelectedDate(dateKey);
    setSelectedTime(null);
    void fetchSlots(serviceId, dateKey);
  }

  function handleTimeSelect(startMinutes: number) {
    const slot = slots.find((item) => item.startMinutes === startMinutes);
    if (!slot?.available) return;
    setSelectedTime(startMinutes);
    setDialogOpen(true);
  }

  function handleConflict() {
    setDialogOpen(false);
    if (selectedDate) {
      void fetchSlots(serviceId, selectedDate);
      void loadMonth(serviceId, year, month, "keep-selection");
    }
  }

  const mapsUrl = tenant.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(tenant.address)}`
    : null;
  const instagramUrl = tenant.instagram
    ? `https://instagram.com/${tenant.instagram.replace("@", "")}`
    : null;
  const studioImage = tenant.services.find((item) => item.imageUrl)?.imageUrl ?? null;
  const hoursSummary = summarizeBusinessHours(tenant.businessHours);

  return (
    <div id="agendar" className="mx-auto w-full max-w-6xl px-4 pt-4 sm:px-6 sm:pt-7 lg:pt-10">
      <header className="relative animate-rise flex flex-col items-center overflow-hidden rounded-[30px] border border-line bg-white/85 px-5 pb-7 pt-7 text-center shadow-card backdrop-blur-sm sm:px-10 sm:pb-10 sm:pt-9">
        <div className="group relative animate-scale-in">
          <span
            aria-hidden
            className="absolute -inset-3 rounded-full border border-dashed border-brand/25 transition-all duration-500 ease-out group-hover:-inset-5 group-hover:rotate-12 group-hover:border-brand/40 sm:-inset-4 sm:group-hover:-inset-6"
          />
          <span
            aria-hidden
            className="absolute -inset-6 rounded-full border border-brand/10 transition-all duration-500 ease-out group-hover:-inset-8 group-hover:scale-105 group-hover:border-brand/25 group-hover:shadow-[0_0_0_10px_rgba(122,82,48,0.05)]"
          />
          <div className="transition-all duration-500 ease-out will-change-transform group-hover:scale-[1.06] group-hover:-rotate-3 group-hover:[filter:drop-shadow(0_18px_28px_rgba(74,45,22,0.22))]">
            <StoreLogo
              name={tenant.name}
              logoUrl={tenant.logoUrl}
              primaryColor={tenant.primaryColor}
              secondaryColor={tenant.secondaryColor}
              softColor={tenant.softColor}
              size="xl"
            />
          </div>
        </div>

        <h1
          className="mt-7 max-w-2xl text-balance animate-fade-up font-display text-[2.4rem] font-semibold leading-[1.02] tracking-tight sm:text-6xl"
          style={{ animationDelay: "140ms" }}
        >
          {tenant.name}
        </h1>
        <p
          className="mt-3 max-w-md text-pretty animate-fade-up text-[14px] leading-relaxed text-muted sm:text-base"
          style={{ animationDelay: "200ms" }}
        >
          {tenant.tagline}
        </p>

        <div
          className="mt-5 flex animate-fade-up flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11.5px] font-medium text-muted"
          style={{ animationDelay: "260ms" }}
        >
          {tenant.address && mapsUrl ? (
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition hover:text-ink"
            >
              <MapPin className="h-3.5 w-3.5 text-brand" />
              {tenant.address}
            </a>
          ) : null}
          {tenant.instagram && instagramUrl ? (
            <a
              href={instagramUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 transition hover:text-ink"
            >
              <Camera className="h-3.5 w-3.5 text-brand" />
              {tenant.instagram}
            </a>
          ) : null}
        </div>

        <a
          href="#servicos"
          className="mt-7 inline-flex animate-fade-in items-center gap-2 rounded-full px-4 py-2 text-[10.5px] font-bold uppercase tracking-[0.16em] text-white shadow-sm transition hover:opacity-90"
          style={{ animationDelay: "340ms", backgroundColor: tenant.primaryColor }}
        >
          Escolha o serviço
          <span className="grid h-6 w-6 place-items-center rounded-full bg-white/20">
            <ArrowDown className="h-3 w-3 animate-pulse-soft" />
          </span>
        </a>
      </header>

      <div id="servicos" className="mt-8 scroll-mt-24 animate-fade-up sm:mt-12" style={{ animationDelay: "180ms" }}>
        <ServicePicker
          services={tenant.services}
          value={service.id}
          onChange={handleServiceChange}
          accentColor={tenant.primaryColor}
          softColor={tenant.softColor}
          disabled={monthLoading || slotsLoading}
        />
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-4 rounded-2xl border border-rose-100 bg-rose-50 px-4 py-3 text-[12px] font-medium text-rose-700"
        >
          {error}
        </p>
      ) : null}

      <div id="horarios" className="mt-4 scroll-mt-24 grid animate-fade-up items-start gap-4 sm:mt-6 lg:grid-cols-12 lg:gap-5" style={{ animationDelay: "300ms" }}>
        <div className="lg:col-span-7">
          <BookingCalendar
            year={year}
            month={month}
            availability={availability}
            selectedDate={selectedDate}
            todayKey={data.todayKey}
            minDateKey={minDateKey}
            maxDateKey={maxDateKey}
            loading={monthLoading}
            accentColor={tenant.primaryColor}
            softColor={tenant.softColor}
            onSelect={handleDateSelect}
            onMonthChange={handleMonthChange}
          />
        </div>

        <div className="lg:sticky lg:top-24 lg:col-span-5">
          <TimeSlotGrid
            slots={slots}
            selectedTime={selectedTime}
            dateKey={selectedDate}
            loading={slotsLoading}
            accentColor={tenant.primaryColor}
            softColor={tenant.softColor}
            onSelect={handleTimeSelect}
          />

          {selectedDate ? (
            <div
              className="mt-3 flex items-center gap-3 rounded-2xl border border-line bg-white px-4 py-3"
              style={{ background: `linear-gradient(120deg, ${tenant.softColor}, #ffffff)` }}
            >
              <span
                className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-white"
                style={{ backgroundColor: tenant.primaryColor }}
              >
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                  Dia selecionado
                </p>
                <p className="truncate text-[13px] font-bold text-ink">
                  {formatDateLong(selectedDate)}
                </p>
              </div>
              <span className="hidden text-right text-[11px] font-medium text-muted sm:block">
                {service.name}
                <br />
                {formatDateShort(selectedDate)}
              </span>
            </div>
          ) : null}
        </div>
      </div>

      {selectedSlot && selectedDate && dialogOpen ? (
        <BookingDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          onConflict={handleConflict}
          tenant={tenant}
          serviceId={service.id}
          serviceName={service.name}
          serviceDuration={service.durationMinutes}
          servicePrice={service.priceCents}
          dateKey={selectedDate}
          slot={selectedSlot}
        />
      ) : null}

      <section className="mt-7 animate-rise overflow-hidden rounded-[30px] border border-line bg-white/80 shadow-card backdrop-blur-sm sm:mt-10" style={{ animationDelay: "420ms" }}>
        <div className="grid sm:grid-cols-[1.05fr_1fr]">
          <div className="relative min-h-[240px] overflow-hidden bg-brand-dark sm:min-h-[340px]">
            {studioImage ? (
              <Image
                src={studioImage}
                alt={`Trabalho de ${tenant.name}`}
                fill
                sizes="(max-width: 640px) 100vw, 440px"
                className="object-cover object-[center_35%] transition duration-700 hover:scale-[1.03]"
              />
            ) : (
              <div
                className="absolute inset-0 grid place-items-center"
                style={{
                  background: `linear-gradient(135deg, ${tenant.primaryColor}, ${tenant.secondaryColor})`,
                }}
              >
                <StoreLogo
                  name={tenant.name}
                  logoUrl={tenant.logoUrl}
                  primaryColor={tenant.primaryColor}
                  secondaryColor={tenant.secondaryColor}
                  softColor={tenant.softColor}
                  size="lg"
                />
              </div>
            )}
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-brand-dark/65 via-brand-dark/5 to-transparent"
            />
            <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.18em] text-brand-dark backdrop-blur">
              <Sparkles className="h-3 w-3" />
              Nosso espaço
            </span>
            <p className="absolute inset-x-4 bottom-4 font-display text-[15px] italic leading-snug text-white/95 sm:text-base">
              Atendimento individual, com hora marcada.
            </p>
          </div>

          <div className="p-6 sm:p-8">
            <h2 className="font-display text-[1.7rem] font-semibold leading-tight">
              O estúdio
            </h2>
            <p className="mt-3 text-pretty text-[13.5px] leading-relaxed text-muted">
              {tenant.description}
            </p>

            <dl className="mt-6 space-y-4 border-t border-line pt-5 text-[12.5px]">
              {tenant.address && mapsUrl ? (
                <div className="flex gap-3">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <div>
                    <dt className="font-bold text-ink">Onde ficamos</dt>
                    <dd className="mt-0.5 leading-relaxed text-muted">
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="transition hover:text-ink"
                      >
                        {tenant.address}
                      </a>
                    </dd>
                  </div>
                </div>
              ) : null}

              <div className="flex gap-3">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <div>
                  <dt className="font-bold text-ink">Horários</dt>
                  <dd className="mt-0.5 leading-relaxed text-muted">{hoursSummary}</dd>
                </div>
              </div>

              {tenant.instagram && instagramUrl ? (
                <div className="flex gap-3">
                  <Camera className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                  <div>
                    <dt className="font-bold text-ink">Instagram</dt>
                    <dd className="mt-0.5">
                      <a
                        href={instagramUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-brand underline decoration-brand/30 underline-offset-4 transition hover:decoration-brand"
                      >
                        {tenant.instagram}
                      </a>
                    </dd>
                  </div>
                </div>
              ) : null}
            </dl>

            <a
              href="#agendar"
              className="btn-brand mt-6 w-full sm:w-auto"
            >
              Reservar meu horário
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

type BusinessHour = {
  weekday: number;
  isOpen: boolean;
  openMinutes: number;
  closeMinutes: number;
};

function summarizeBusinessHours(hours: BusinessHour[]): string {
  const open = hours
    .filter((hour) => hour.isOpen)
    .sort((a, b) => a.weekday - b.weekday);
  if (open.length === 0) return "Fechado no momento";

  const groups: { start: number; end: number; open: number; close: number }[] = [];
  for (const hour of open) {
    const last = groups[groups.length - 1];
    const continues =
      last && hour.weekday === last.end + 1 && last.open === hour.openMinutes && last.close === hour.closeMinutes;

    if (continues) {
      last.end = hour.weekday;
    } else {
      groups.push({
        start: hour.weekday,
        end: hour.weekday,
        open: hour.openMinutes,
        close: hour.closeMinutes,
      });
    }
  }

  return groups
    .map((group) => {
      const days =
        group.start === group.end
          ? WEEKDAYS_SHORT[group.start]
          : `${WEEKDAYS_SHORT[group.start]} a ${WEEKDAYS_SHORT[group.end]}`;
      return `${days}, ${minutesToTime(group.open)} às ${minutesToTime(group.close)}`;
    })
    .join(" · ");
}
