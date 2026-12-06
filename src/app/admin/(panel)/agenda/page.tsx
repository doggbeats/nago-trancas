import type { Metadata } from "next";
import Link from "next/link";
import {
  CalendarDays,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  Filter,
  Lock,
  Sparkles,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { AdminAppointmentCard } from "@/components/admin/appointment-card";
import { MiniActionForm } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import {
  addDaysKey,
  daysInMonth,
  firstWeekdayOfMonth,
  formatDateNumeric,
  formatDateWithWeekday,
  formatMinutes,
  isValidDateKey,
  minutesToTime,
  monthDateKeys,
  monthLabel,
  parseDateKey,
  shiftMonth,
  todayKeyInTimeZone,
  WEEKDAYS_SHORT,
  weekdayOf,
  type DateKey,
} from "@/lib/time";
import { approveRescheduleAction, rejectRescheduleAction } from "@/app/actions/admin";
import {
  STATUS_LABELS,
  STATUS_TONES,
  type AppointmentStatusValue,
} from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Agenda" };

type SearchParams = Promise<{ view?: string; date?: string }>;
type ViewMode = "day" | "week" | "month";

const VIEW_LABELS: Record<ViewMode, string> = {
  day: "Dia",
  week: "Semana",
  month: "Mês",
};

export default async function AdminAgendaPage({ searchParams }: { searchParams: SearchParams }) {
  const { establishment } = await requireAdmin();
  const params = await searchParams;
  const timezone = establishment.timezone;
  const todayKey = todayKeyInTimeZone(timezone);
  const view: ViewMode =
    params.view === "week" || params.view === "month" || params.view === "day"
      ? params.view
      : "day";
  const dateKey: DateKey =
    params.date && isValidDateKey(params.date) ? params.date : todayKey;
  const dateObj = parseDateKey(dateKey);

  let rangeStartKey: DateKey;
  let rangeEndKey: DateKey;
  let prevKey: DateKey;
  let nextKey: DateKey;
  let rangeLabel: string;

  if (view === "day") {
    rangeStartKey = dateKey;
    rangeEndKey = dateKey;
    prevKey = addDaysKey(dateKey, -1);
    nextKey = addDaysKey(dateKey, 1);
    rangeLabel = formatDateWithWeekday(dateKey);
  } else if (view === "week") {
    const offset = weekdayOf(dateKey);
    rangeStartKey = addDaysKey(dateKey, -offset);
    rangeEndKey = addDaysKey(rangeStartKey, 6);
    prevKey = addDaysKey(dateKey, -7);
    nextKey = addDaysKey(dateKey, 7);
    rangeLabel = `${formatDateNumeric(rangeStartKey)} — ${formatDateNumeric(rangeEndKey)}`;
  } else {
    const first = new Date(Date.UTC(dateObj.getUTCFullYear(), dateObj.getUTCMonth(), 1));
    const last = new Date(Date.UTC(dateObj.getUTCFullYear(), dateObj.getUTCMonth() + 1, 0));
    rangeStartKey = first.toISOString().slice(0, 10);
    rangeEndKey = last.toISOString().slice(0, 10);
    const prev = shiftMonth(dateObj.getUTCFullYear(), dateObj.getUTCMonth() + 1, -1);
    const next = shiftMonth(dateObj.getUTCFullYear(), dateObj.getUTCMonth() + 1, 1);
    prevKey = `${prev.year}-${String(prev.month).padStart(2, "0")}-01`;
    nextKey = `${next.year}-${String(next.month).padStart(2, "0")}-01`;
    rangeLabel = monthLabel(dateObj.getUTCFullYear(), dateObj.getUTCMonth() + 1);
  }

  const [appointments, blockedDates, blockedSlots, services, businessHours, pendingRequests] =
    await Promise.all([
      prisma.appointment.findMany({
        where: {
          establishmentId: establishment.id,
          date: { gte: parseDateKey(rangeStartKey), lte: parseDateKey(rangeEndKey) },
        },
        include: { service: true, customer: true },
        orderBy: [{ date: "asc" }, { startMinutes: "asc" }],
      }),
      prisma.blockedDate.findMany({
        where: {
          establishmentId: establishment.id,
          date: { gte: parseDateKey(rangeStartKey), lte: parseDateKey(rangeEndKey) },
        },
        orderBy: { date: "asc" },
      }),
      prisma.blockedSlot.findMany({
        where: {
          establishmentId: establishment.id,
          date: { gte: parseDateKey(rangeStartKey), lte: parseDateKey(rangeEndKey) },
        },
        orderBy: [{ date: "asc" }, { startMinutes: "asc" }],
      }),
      prisma.service.findMany({
        where: { establishmentId: establishment.id, active: true },
        select: { id: true, name: true, durationMinutes: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      }),
      prisma.businessHours.findUnique({
        where: {
          establishmentId_weekday: {
            establishmentId: establishment.id,
            weekday: weekdayOf(dateKey),
          },
        },
      }),
      prisma.rescheduleRequest.findMany({
        where: {
          establishmentId: establishment.id,
          status: "PENDING",
          ...(view === "day" ? { requestedDate: dateObj } : {}),
        },
        include: { appointment: { include: { customer: true, service: true } } },
        orderBy: { createdAt: "asc" },
        take: 6,
      }),
    ]);

  const appointmentsByDate = new Map<string, typeof appointments>();
  for (const appointment of appointments) {
    const key = appointment.date.toISOString().slice(0, 10);
    const list = appointmentsByDate.get(key) ?? [];
    list.push(appointment);
    appointmentsByDate.set(key, list);
  }

  const blockedDateKeys = new Set(blockedDates.map((item) => item.date.toISOString().slice(0, 10)));
  const activeCount = appointments.filter(
    (item) => item.status === "PENDING" || item.status === "CONFIRMED",
  ).length;
  const pendingCount = appointments.filter((item) => item.status === "PENDING").length;

  const baseHref = (nextView: ViewMode, nextDate: DateKey) =>
    `/admin/agenda?view=${nextView}&date=${nextDate}`;

  return (
    <div>
      <AdminPageHeader
        title="Agenda"
        subtitle="Visualize por dia, semana ou mês e ajuste os horários com agilidade."
        action={
          <Link href="/admin/agendamentos" className="btn-secondary !h-10 !px-4 text-[12px]">
            <Filter className="h-4 w-4" />
            Filtrar agendamentos
          </Link>
        }
      />

      <section className="card p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 rounded-xl bg-canvas p-1">
            {(Object.keys(VIEW_LABELS) as ViewMode[]).map((mode) => (
              <Link
                key={mode}
                href={baseHref(mode, dateKey)}
                className={`rounded-lg px-3.5 py-2 text-[12px] font-bold transition ${
                  view === mode ? "bg-white text-ink shadow-sm" : "text-muted hover:text-ink"
                }`}
              >
                {VIEW_LABELS[mode]}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <Link
              href={baseHref(view, prevKey)}
              aria-label="Período anterior"
              className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-white text-ink transition hover:bg-zinc-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </Link>
            <Link
              href={baseHref(view, todayKey)}
              className="inline-flex h-10 items-center rounded-xl border border-line bg-white px-3.5 text-[12px] font-bold text-ink transition hover:bg-zinc-50"
            >
              Hoje
            </Link>
            <Link
              href={baseHref(view, nextKey)}
              aria-label="Próximo período"
              className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-white text-ink transition hover:bg-zinc-50"
            >
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="section-label">{VIEW_LABELS[view]}</p>
            <h2 className="mt-0.5 font-display text-2xl font-semibold capitalize leading-tight">
              {rangeLabel}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span className="rounded-full bg-zinc-100 px-2.5 py-1 text-zinc-600">
              {appointments.length} no total
            </span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-700">
              {activeCount} ativos
            </span>
            <span className="rounded-full bg-amber-50 px-2.5 py-1 text-amber-700">
              {pendingCount} pendentes
            </span>
          </div>
        </div>
      </section>

      {view === "day" ? (
        <div className="mt-4 grid gap-4 lg:grid-cols-12">
          <section className="card p-4 sm:p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 font-display text-lg font-semibold">
                <CalendarDays className="h-4 w-4 text-brand" />
                Horários do dia
              </h3>
              {businessHours?.isOpen ? (
                <p className="text-[11px] text-muted">
                  {formatMinutes(businessHours.openMinutes)} – {formatMinutes(businessHours.closeMinutes)}
                  {businessHours.breakStartMinutes !== null && businessHours.breakEndMinutes !== null ? (
                    <span className="text-zinc-400">
                      {" "}
                      · pausa {formatMinutes(businessHours.breakStartMinutes)}–
                      {formatMinutes(businessHours.breakEndMinutes)}
                    </span>
                  ) : null}
                </p>
              ) : (
                <span className="badge bg-zinc-100 text-zinc-500 ring-zinc-200">Fechado</span>
              )}
            </div>

            {blockedDateKeys.has(dateKey) ? (
              <p className="mt-3 flex items-center gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-[11.5px] font-medium text-rose-700">
                <CalendarX2 className="h-4 w-4" />
                Este dia está bloqueado
                {blockedDates.find((item) => item.date.toISOString().slice(0, 10) === dateKey)?.reason
                  ? `: ${
                      blockedDates.find(
                        (item) => item.date.toISOString().slice(0, 10) === dateKey,
                      )?.reason
                    }`
                  : "."}
              </p>
            ) : null}

            {blockedSlots.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {blockedSlots.map((slot) => (
                  <span
                    key={slot.id}
                    className="inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-[10px] font-semibold text-zinc-600"
                  >
                    <Lock className="h-3 w-3" />
                    {minutesToTime(slot.startMinutes)}–{minutesToTime(slot.endMinutes)}
                    {slot.reason ? ` · ${slot.reason}` : ""}
                  </span>
                ))}
              </div>
            ) : null}

            {appointments.length === 0 ? (
              <div className="mt-4 rounded-2xl border border-dashed border-line bg-zinc-50/70 px-5 py-12 text-center">
                <CalendarDays className="mx-auto h-8 w-8 text-zinc-300" />
                <p className="mt-3 text-sm font-semibold">Nenhum agendamento neste dia</p>
                <p className="mt-1 text-[11.5px] text-muted">
                  Compartilhe o link público ou ajuste os horários de funcionamento.
                </p>
              </div>
            ) : (
              <div className="mt-4 grid gap-2.5">
                {appointments.map((appointment) => (
                  <AdminAppointmentCard
                    key={appointment.id}
                    appointment={appointment}
                    services={services}
                    showDate={false}
                    highlight={appointment.status === "PENDING"}
                  />
                ))}
              </div>
            )}
          </section>

          <aside className="grid gap-4 lg:col-span-4">
            <section className="card p-5">
              <p className="section-label">Resumo do dia</p>
              <h3 className="mt-1 font-display text-lg font-semibold">Status</h3>
              <ul className="mt-3 grid gap-2">
                {(["PENDING", "CONFIRMED", "COMPLETED", "CANCELLED", "NO_SHOW"] as const).map(
                  (status) => {
                    const count = appointments.filter((item) => item.status === status).length;
                    return (
                      <li
                        key={status}
                        className="flex items-center justify-between rounded-xl bg-canvas px-3 py-2"
                      >
                        <span className={`badge ${STATUS_TONES[status]}`}>
                          {STATUS_LABELS[status]}
                        </span>
                        <span className="font-display text-base font-semibold">{count}</span>
                      </li>
                    );
                  },
                )}
              </ul>
            </section>

            <section className="card p-5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="section-label">Solicitações</p>
                  <h3 className="mt-1 font-display text-lg font-semibold">Reagendamentos</h3>
                </div>
                <Sparkles className="h-4 w-4 text-brand" />
              </div>

              {pendingRequests.length === 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-line bg-zinc-50/70 px-3.5 py-5 text-center text-[11.5px] text-muted">
                  Nenhuma solicitação para este dia.
                </p>
              ) : (
                <ul className="mt-3 grid gap-2.5">
                  {pendingRequests.map((request) => (
                    <li key={request.id} className="rounded-xl border border-amber-200/70 bg-amber-50/50 p-3">
                      <p className="text-[12px] font-bold">{request.appointment.customer.name}</p>
                      <p className="mt-0.5 text-[10.5px] leading-relaxed text-muted">
                        Novo horário:{" "}
                        <strong className="text-ink">
                          {minutesToTime(request.requestedStartMinutes)}
                        </strong>{" "}
                        em {formatDateNumeric(request.requestedDate.toISOString().slice(0, 10))}
                      </p>
                      <div className="mt-2 flex gap-1.5">
                        <MiniActionForm
                          action={approveRescheduleAction}
                          fields={{ requestId: request.id }}
                          label="Aprovar"
                          tone="success"
                          icon={<CalendarDays className="h-3 w-3" />}
                        />
                        <MiniActionForm
                          action={rejectRescheduleAction}
                          fields={{ requestId: request.id }}
                          label="Recusar"
                          tone="danger"
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </aside>
        </div>
      ) : null}

      {view === "week" ? (
        <section className="mt-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 7 }).map((_, index) => {
              const dayKey = addDaysKey(rangeStartKey, index);
              const dayAppointments = appointmentsByDate.get(dayKey) ?? [];
              const isToday = dayKey === todayKey;
              const blocked = blockedDateKeys.has(dayKey);
              const date = parseDateKey(dayKey);

              return (
                <div
                  key={dayKey}
                  className={`card overflow-hidden p-4 ${
                    isToday ? "ring-2 ring-brand/25" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">
                        {WEEKDAYS_SHORT[date.getUTCDay()]}
                      </p>
                      <p className="font-display text-xl font-semibold leading-tight">
                        {String(date.getUTCDate()).padStart(2, "0")}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        blocked
                          ? "bg-rose-50 text-rose-600"
                          : dayAppointments.length === 0
                            ? "bg-zinc-100 text-zinc-500"
                            : "bg-brand-soft text-brand"
                      }`}
                    >
                      {blocked ? "Bloqueado" : `${dayAppointments.length}`}
                    </span>
                  </div>

                  <div className="mt-3 grid gap-1.5">
                    {dayAppointments.slice(0, 3).map((appointment) => (
                      <div
                        key={appointment.id}
                        className="flex items-center gap-2 rounded-lg bg-canvas px-2 py-1.5"
                      >
                        <span className="text-[11px] font-bold">
                          {minutesToTime(appointment.startMinutes)}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[10.5px] text-muted">
                          {appointment.customer.name.split(" ")[0]}
                        </span>
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            appointment.status === "PENDING"
                              ? "bg-amber-400"
                              : appointment.status === "CONFIRMED"
                                ? "bg-emerald-500"
                                : appointment.status === "CANCELLED"
                                  ? "bg-rose-400"
                                  : "bg-sky-400"
                          }`}
                        />
                      </div>
                    ))}
                    {dayAppointments.length === 0 ? (
                      <p className="rounded-lg border border-dashed border-line px-2 py-4 text-center text-[10.5px] text-muted">
                        Livre
                      </p>
                    ) : null}
                    {dayAppointments.length > 3 ? (
                      <p className="text-[10px] font-semibold text-muted">
                        +{dayAppointments.length - 3} agendamento(s)
                      </p>
                    ) : null}
                  </div>

                  <Link
                    href={baseHref("day", dayKey)}
                    className="mt-3 flex h-8 items-center justify-center rounded-lg border border-line text-[10.5px] font-bold text-muted transition hover:bg-zinc-50 hover:text-ink"
                  >
                    Ver dia
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      {view === "month" ? (
        <MonthView
          year={dateObj.getUTCFullYear()}
          month={dateObj.getUTCMonth() + 1}
          appointmentsByDate={appointmentsByDate}
          blockedDateKeys={blockedDateKeys}
          todayKey={todayKey}
          baseHref={baseHref}
        />
      ) : null}
    </div>
  );
}

function MonthView({
  year,
  month,
  appointmentsByDate,
  blockedDateKeys,
  todayKey,
  baseHref,
}: {
  year: number;
  month: number;
  appointmentsByDate: Map<string, { id: string; status: string }[]>;
  blockedDateKeys: Set<string>;
  todayKey: string;
  baseHref: (view: ViewMode, date: string) => string;
}) {
  const totalDays = daysInMonth(year, month);
  const offset = firstWeekdayOfMonth(year, month);
  const cells = Array.from({ length: offset + totalDays }, (_, index) => {
    if (index < offset) return null;
    return index - offset + 1;
  });
  const keys = monthDateKeys(year, month);

  return (
    <section className="card mt-4 overflow-hidden p-4 sm:p-5">
      <div className="grid grid-cols-7 gap-1">
        {WEEKDAYS_SHORT.map((label) => (
          <div
            key={label}
            className="pb-2 text-center text-[10px] font-bold uppercase tracking-[0.12em] text-zinc-400"
          >
            {label}
          </div>
        ))}

        {cells.map((day, index) => {
          if (!day) return <div key={`empty-${index}`} className="min-h-20 rounded-xl" />;
          const key = keys[day - 1];
          const dayAppointments = appointmentsByDate.get(key) ?? [];
          const pending = dayAppointments.filter((item) => item.status === "PENDING").length;
          const blocked = blockedDateKeys.has(key);
          const isToday = key === todayKey;

          return (
            <Link
              key={key}
              href={baseHref("day", key)}
              className={`min-h-20 rounded-xl border p-2 transition sm:min-h-24 ${
                blocked
                  ? "border-rose-100 bg-rose-50/60"
                  : isToday
                    ? "border-brand/40 bg-brand-soft/60"
                    : "border-line bg-white hover:border-zinc-300 hover:shadow-sm"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold ${
                    isToday ? "bg-brand text-white" : "text-ink"
                  }`}
                >
                  {String(day).padStart(2, "0")}
                </span>
                {dayAppointments.length > 0 ? (
                  <span className="rounded-full bg-zinc-100 px-1.5 py-0.5 text-[9px] font-bold text-zinc-600">
                    {dayAppointments.length}
                  </span>
                ) : null}
              </div>

              <div className="mt-1.5 grid gap-0.5">
                {blocked ? (
                  <span className="text-[9.5px] font-bold text-rose-500">Bloqueado</span>
                ) : (
                  <>
                    {dayAppointments.slice(0, 2).map((appointment) => (
                      <span
                        key={appointment.id}
                        className="truncate rounded bg-canvas px-1 py-0.5 text-[9px] text-muted"
                      >
                        {appointment.status === "PENDING" ? "• " : ""}
                        {STATUS_LABELS[appointment.status as AppointmentStatusValue]}
                      </span>
                    ))}
                    {dayAppointments.length > 2 ? (
                      <span className="text-[9px] font-semibold text-muted">
                        +{dayAppointments.length - 2}
                      </span>
                    ) : null}
                    {pending > 0 ? (
                      <span className="text-[9px] font-bold text-amber-600">{pending} pendente(s)</span>
                    ) : null}
                  </>
                )}
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-line pt-3 text-[10.5px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-brand-soft ring-1 ring-brand/30" />
          Hoje
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-rose-50 ring-1 ring-rose-200" />
          Dia bloqueado
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded bg-white ring-1 ring-line" />
          Dia aberto
        </span>
      </div>
    </section>
  );
}
