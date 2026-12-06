import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  CalendarCheck2,
  CalendarClock,
  CircleDollarSign,
  Clock3,
  MessageCircle,
  Plus,
  TrendingUp,
  UserPlus,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { AdminLiveRefresh } from "@/components/admin/admin-live-refresh";
import { MiniActionForm } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import {
  currentMonthInTimeZone,
  formatDateNumeric,
  formatDateWithWeekday,
  formatRelativeTime,
  isRecentInstant,
  minutesToTime,
  monthLabel,
  parseDateKey,
  todayKeyInTimeZone,
} from "@/lib/time";
import {
  formatCurrency,
  formatPhone,
  STATUS_LABELS,
  STATUS_TONES,
  type AppointmentStatusValue,
} from "@/lib/utils";
import { approveRescheduleAction, rejectRescheduleAction } from "@/app/actions/admin";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Visão geral" };

export default async function AdminDashboardPage() {
  const { user, establishment } = await requireAdmin();
  const timezone = establishment.timezone;

  const todayKey = todayKeyInTimeZone(timezone);
  const todayDate = parseDateKey(todayKey);
  const { year, month } = currentMonthInTimeZone(timezone);
  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month, 1));
  const monthLabelText = monthLabel(year, month);

  const [
    todayAppointments,
    upcoming,
    pendingCount,
    monthAppointments,
    newCustomers,
    totalCustomers,
    activeServices,
    pendingRequests,
    recentAppointments,
    appointmentStats,
    topServicesRaw,
    serviceNames,
  ] = await Promise.all([
    prisma.appointment.findMany({
      where: { establishmentId: establishment.id, date: todayDate },
      include: { service: true, customer: true },
      orderBy: { startMinutes: "asc" },
    }),
    prisma.appointment.findMany({
      where: {
        establishmentId: establishment.id,
        date: { gte: todayDate },
        status: { in: ["PENDING", "CONFIRMED"] },
      },
      include: { service: true, customer: true },
      orderBy: [{ date: "asc" }, { startMinutes: "asc" }],
      take: 6,
    }),
    prisma.appointment.count({
      where: { establishmentId: establishment.id, status: "PENDING" },
    }),
    prisma.appointment.findMany({
      where: {
        establishmentId: establishment.id,
        date: { gte: monthStart, lt: monthEnd },
      },
      select: { status: true, priceCents: true, serviceId: true },
    }),
    prisma.customer.count({
      where: {
        establishmentId: establishment.id,
        createdAt: { gte: monthStart, lt: monthEnd },
      },
    }),
    prisma.customer.count({ where: { establishmentId: establishment.id } }),
    prisma.service.count({ where: { establishmentId: establishment.id, active: true } }),
    prisma.rescheduleRequest.findMany({
      where: { establishmentId: establishment.id, status: "PENDING" },
      include: { appointment: { include: { customer: true, service: true } } },
      orderBy: { createdAt: "asc" },
      take: 5,
    }),
    prisma.appointment.findMany({
      where: { establishmentId: establishment.id },
      include: { service: true, customer: true },
      orderBy: { createdAt: "desc" },
      take: 6,
    }),
    prisma.appointment.aggregate({
      where: { establishmentId: establishment.id },
      _count: { _all: true },
      _max: { createdAt: true, updatedAt: true },
    }),
    prisma.appointment.groupBy({
      by: ["serviceId"],
      where: {
        establishmentId: establishment.id,
        status: { in: ["PENDING", "CONFIRMED", "COMPLETED"] },
      },
      _count: { _all: true },
      orderBy: { _count: { serviceId: "desc" } },
      take: 5,
    }),
    prisma.service.findMany({
      where: { establishmentId: establishment.id },
      select: { id: true, name: true },
    }),
  ]);

  const todayActive = todayAppointments.filter(
    (item) => item.status === "PENDING" || item.status === "CONFIRMED",
  );
  const nextToday = todayActive.find((item) => item.startMinutes >= 0);
  const monthActive = monthAppointments.filter(
    (item) => item.status === "PENDING" || item.status === "CONFIRMED",
  );
  const monthRevenue = monthActive.reduce((total, item) => total + (item.priceCents ?? 0), 0);
  const completedMonth = monthAppointments.filter((item) => item.status === "COMPLETED").length;
  const canceledMonth = monthAppointments.filter((item) => item.status === "CANCELLED").length;
  const serviceNameById = new Map(serviceNames.map((item) => [item.id, item.name]));
  const topServices = topServicesRaw.map((item) => ({
    name: serviceNameById.get(item.serviceId) ?? "Serviço",
    count: item._count._all,
  }));
  const topServiceMax = Math.max(1, ...topServices.map((item) => item.count));

  const newestRecent = recentAppointments[0] ?? null;
  const showNewBookingAlert =
    newestRecent !== null && isRecentInstant(newestRecent.createdAt, 60);
  const liveSignature = [
    appointmentStats._count._all,
    appointmentStats._max.createdAt?.getTime() ?? 0,
    appointmentStats._max.updatedAt?.getTime() ?? 0,
  ].join(":");

  const firstName = user.name.split(" ")[0];

  return (
    <div>
      <AdminPageHeader
        title={`Olá, ${firstName}.`}
        subtitle={`${formatDateWithWeekday(todayKey)} · ${establishment.name}`}
        action={
          <Link href="/admin/agenda" className="btn-primary !h-10 !px-4 text-[12px]">
            <CalendarClock className="h-4 w-4" />
            Abrir agenda
          </Link>
        }
      />

      {newestRecent && showNewBookingAlert ? (
        <div className="-mt-1 mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-brand/25 bg-brand-soft/60 px-4 py-3">
          <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand text-white">
            <BellRing className="h-5 w-5" />
            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold text-ink">
              Novo agendamento: {newestRecent.customer.name}
            </p>
            <p className="text-[11.5px] text-muted">
              {newestRecent.service.name} ·{" "}
              {formatDateNumeric(newestRecent.date.toISOString().slice(0, 10))} às{" "}
              {minutesToTime(newestRecent.startMinutes)} · criado{" "}
              {formatRelativeTime(newestRecent.createdAt)}
            </p>
          </div>
          <Link href="/admin/agendamentos" className="btn-brand !h-9 !px-4 text-[12px]">
            Ver agendamentos
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          label="Hoje"
          value={`${todayActive.length} ${todayActive.length === 1 ? "reserva" : "reservas"}`}
          hint={nextToday ? `Próxima às ${minutesToTime(nextToday.startMinutes)}` : "Nenhum horário ativo"}
          icon={<CalendarCheck2 className="h-4 w-4" />}
          tone="brand"
        />
        <MetricCard
          label="Aguardando confirmação"
          value={String(pendingCount)}
          hint={pendingCount > 0 ? "Precisam da sua atenção" : "Tudo em dia"}
          icon={<Clock3 className="h-4 w-4" />}
          tone="amber"
          href="/admin/agendamentos?status=PENDING"
        />
        <MetricCard
          label={`Receita prevista · ${monthLabelText.split(" ")[0]}`}
          value={formatCurrency(monthRevenue) || "R$ 0,00"}
          hint={`${monthActive.length} reservas ativas no mês`}
          icon={<CircleDollarSign className="h-4 w-4" />}
          tone="emerald"
        />
        <MetricCard
          label="Novos clientes"
          value={String(newCustomers)}
          hint={`${totalCustomers} clientes na base`}
          icon={<UserPlus className="h-4 w-4" />}
          tone="sky"
          href="/admin/clientes"
        />
      </div>

      <section className="card mt-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="section-label">Tempo real</p>
            <h2 className="mt-1 font-display text-xl font-semibold">Agendamentos recentes</h2>
            <p className="mt-1 text-[12px] text-muted">
              Novos agendamentos aparecem aqui automaticamente.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <AdminLiveRefresh initialSignature={liveSignature} />
            <Link href="/admin/agendamentos" className="btn-ghost !h-9 text-brand">
              Ver todos
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {recentAppointments.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line bg-zinc-50/70 px-5 py-8 text-center">
            <CalendarCheck2 className="mx-auto h-7 w-7 text-zinc-300" />
            <p className="mt-2 text-[12.5px] font-semibold">Nenhum agendamento ainda</p>
            <p className="mt-1 text-[11.5px] text-muted">
              Assim que um cliente reservar, o registro aparece aqui em tempo real.
            </p>
          </div>
        ) : (
          <ul className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
            {recentAppointments.map((appointment) => {
              const isNew = isRecentInstant(appointment.createdAt, 60);
              return (
                <li
                  key={appointment.id}
                  className={`rounded-2xl border p-3.5 ${
                    isNew ? "border-brand/30 bg-brand-soft/40" : "border-line bg-white"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-bold">{appointment.customer.name}</p>
                      <p className="truncate text-[11px] text-muted">{appointment.service.name}</p>
                    </div>
                    {isNew ? (
                      <span className="shrink-0 rounded-full bg-brand px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                        Novo
                      </span>
                    ) : null}
                  </div>
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-ink">
                      <CalendarClock className="h-3.5 w-3.5 text-brand" />
                      {formatDateNumeric(appointment.date.toISOString().slice(0, 10))} ·{" "}
                      {minutesToTime(appointment.startMinutes)}
                    </span>
                    <span
                      className={`badge ${STATUS_TONES[appointment.status as AppointmentStatusValue]}`}
                    >
                      {STATUS_LABELS[appointment.status as AppointmentStatusValue]}
                    </span>
                  </div>
                  <p className="mt-1.5 text-[10px] text-zinc-400">
                    Criado {formatRelativeTime(appointment.createdAt)}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <section className="card p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="section-label">Agenda de hoje</p>
              <h2 className="mt-1 font-display text-xl font-semibold">
                {todayAppointments.length === 0
                  ? "Nenhum horário marcado"
                  : `${todayAppointments.length} horário${todayAppointments.length === 1 ? "" : "s"}`}
              </h2>
            </div>
            <Link href="/admin/agenda" className="btn-ghost !h-9 text-brand">
              Ver agenda
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {todayAppointments.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-line bg-zinc-50/70 px-5 py-10 text-center">
              <CalendarCheck2 className="mx-auto h-8 w-8 text-zinc-300" />
              <p className="mt-3 text-sm font-semibold">Dia livre por enquanto</p>
              <p className="mt-1 text-[12px] text-muted">
                Compartilhe seu link público para receber novos agendamentos.
              </p>
              <Link
                href={`/b/${establishment.slug}`}
                target="_blank"
                rel="noreferrer"
                className="btn-brand mt-4 !h-9 !px-4 text-[12px]"
              >
                Ver página pública
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {todayAppointments.slice(0, 6).map((appointment) => (
                <li key={appointment.id} className="flex items-center gap-3 py-3">
                  <div className="w-12 shrink-0 text-center">
                    <p className="font-display text-base font-semibold">
                      {minutesToTime(appointment.startMinutes)}
                    </p>
                    <p className="text-[10px] text-muted">{minutesToTime(appointment.endMinutes)}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-bold">{appointment.customer.name}</p>
                    <p className="truncate text-[11.5px] text-muted">
                      {appointment.service.name} · {formatPhone(appointment.customer.phone)}
                    </p>
                  </div>
                  <span className={`badge ${STATUS_TONES[appointment.status as AppointmentStatusValue]}`}>
                    {STATUS_LABELS[appointment.status as AppointmentStatusValue]}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card p-5 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="section-label">Próximos dias</p>
              <h2 className="mt-1 font-display text-xl font-semibold">Reservas futuras</h2>
            </div>
            <span className="badge bg-brand-soft text-brand ring-brand-soft">
              <TrendingUp className="h-3 w-3" />
              {upcoming.length}
            </span>
          </div>

          {upcoming.length === 0 ? (
            <p className="mt-5 rounded-2xl border border-dashed border-line bg-zinc-50/70 px-4 py-8 text-center text-[12px] text-muted">
              Nenhum agendamento futuro ativo.
            </p>
          ) : (
            <ul className="mt-4 grid gap-2.5">
              {upcoming.map((appointment) => {
                const dateKey = appointment.date.toISOString().slice(0, 10);
                return (
                  <li
                    key={appointment.id}
                    className="flex items-center gap-3 rounded-2xl border border-line bg-white px-3.5 py-2.5"
                  >
                    <div className="rounded-xl bg-canvas px-2.5 py-1.5 text-center">
                      <p className="text-[10px] font-bold uppercase text-muted">
                        {formatDateNumeric(dateKey).slice(0, 5)}
                      </p>
                      <p className="text-[12px] font-bold">{minutesToTime(appointment.startMinutes)}</p>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-bold">{appointment.customer.name}</p>
                      <p className="truncate text-[11px] text-muted">{appointment.service.name}</p>
                    </div>
                    <span
                      className={`badge ${STATUS_TONES[appointment.status as AppointmentStatusValue]}`}
                    >
                      {STATUS_LABELS[appointment.status as AppointmentStatusValue]}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <section className="card p-5 lg:col-span-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="section-label">Serviços mais procurados</p>
              <h2 className="mt-1 font-display text-xl font-semibold">Ranking</h2>
            </div>
            <Link href="/admin/servicos" className="btn-ghost !h-9 text-brand">
              Gerenciar
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {topServices.length === 0 ? (
            <p className="mt-5 text-[12px] text-muted">Ainda não há dados suficientes.</p>
          ) : (
            <ul className="mt-4 grid gap-3">
              {topServices.map((service) => (
                <li key={service.name}>
                  <div className="flex items-center justify-between text-[12px] font-semibold">
                    <span className="truncate">{service.name}</span>
                    <span className="text-muted">{service.count}</span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-zinc-100">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${Math.max(8, (service.count / topServiceMax) * 100)}%`,
                        background: `linear-gradient(90deg, ${establishment.primaryColor}, ${establishment.secondaryColor})`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
            <MiniStat label="Clientes" value={String(totalCustomers)} />
            <MiniStat label="Serviços" value={String(activeServices)} />
            <MiniStat label="Concluídos" value={String(completedMonth)} />
          </div>
          {canceledMonth > 0 ? (
            <p className="mt-3 text-[10.5px] text-muted">
              {canceledMonth} cancelamento{canceledMonth === 1 ? "" : "s"} em {monthLabelText}.
            </p>
          ) : null}
        </section>

        <section className="card p-5 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="section-label">Solicitações</p>
              <h2 className="mt-1 font-display text-xl font-semibold">Reagendamentos pendentes</h2>
            </div>
            <Link href="/admin/agenda" className="btn-ghost !h-9 text-brand">
              Abrir agenda
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {pendingRequests.length === 0 ? (
            <div className="mt-5 flex items-center gap-3 rounded-2xl border border-dashed border-line bg-zinc-50/70 px-4 py-6">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-50 text-emerald-600">
                <CalendarCheck2 className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[12.5px] font-semibold">Nenhuma solicitação pendente</p>
                <p className="text-[11px] text-muted">
                  Quando um cliente pedir um novo horário, ele aparece aqui.
                </p>
              </div>
            </div>
          ) : (
            <ul className="mt-4 grid gap-2.5">
              {pendingRequests.map((request) => (
                <li
                  key={request.id}
                  className="rounded-2xl border border-amber-200/70 bg-amber-50/50 p-3.5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[12.5px] font-bold">{request.appointment.customer.name}</p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        De {formatDateNumeric(request.appointment.date.toISOString().slice(0, 10))}{" "}
                        {minutesToTime(request.appointment.startMinutes)} para{" "}
                        <strong className="text-ink">
                          {formatDateNumeric(request.requestedDate.toISOString().slice(0, 10))}{" "}
                          {minutesToTime(request.requestedStartMinutes)}
                        </strong>
                      </p>
                      {request.message ? (
                        <p className="mt-1 line-clamp-2 text-[11px] italic text-muted">
                          “{request.message}”
                        </p>
                      ) : null}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <MiniActionForm
                        action={approveRescheduleAction}
                        fields={{ requestId: request.id }}
                        label="Aprovar"
                        tone="success"
                        icon={<CalendarCheck2 className="h-3.5 w-3.5" />}
                      />
                      <MiniActionForm
                        action={rejectRescheduleAction}
                        fields={{ requestId: request.id }}
                        label="Recusar"
                        tone="danger"
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-5 grid gap-2 border-t border-line pt-4 sm:grid-cols-3">
            <QuickLink href="/admin/servicos" icon={<Plus className="h-4 w-4" />} label="Novo serviço" />
            <QuickLink href="/admin/horarios" icon={<Clock3 className="h-4 w-4" />} label="Ajustar horários" />
            <QuickLink
              href="/admin/notificacoes"
              icon={<MessageCircle className="h-4 w-4" />}
              label="Notificações"
            />
          </div>
        </section>
      </div>
    </div>
  );
}

const TONES = {
  brand: "bg-brand-soft text-brand",
  amber: "bg-amber-50 text-amber-700",
  emerald: "bg-emerald-50 text-emerald-700",
  sky: "bg-sky-50 text-sky-700",
} as const;

function MetricCard({
  label,
  value,
  hint,
  icon,
  tone,
  href,
}: {
  label: string;
  value: string;
  hint: string;
  icon: React.ReactNode;
  tone: keyof typeof TONES;
  href?: string;
}) {
  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <span className={`grid h-9 w-9 place-items-center rounded-xl ${TONES[tone]}`}>{icon}</span>
        {href ? <ArrowUpRight className="h-3.5 w-3.5 text-zinc-300" /> : null}
      </div>
      <p className="mt-3 font-display text-2xl font-semibold leading-tight">{value}</p>
      <p className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 text-[10.5px] text-zinc-400">{hint}</p>
    </>
  );

  return href ? (
    <Link href={href} className="card p-4 transition hover:-translate-y-0.5 hover:shadow-soft">
      {content}
    </Link>
  ) : (
    <div className="card p-4">{content}</div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-display text-lg font-semibold">{value}</p>
      <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted">{label}</p>
    </div>
  );
}

function QuickLink({
  href,
  icon,
  label,
}: {
  href: string;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-2 rounded-xl border border-line bg-white px-3 py-2.5 text-[11.5px] font-semibold text-muted transition hover:border-zinc-300 hover:text-ink"
    >
      <span className="text-brand">{icon}</span>
      {label}
    </Link>
  );
}
