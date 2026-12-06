import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Filter, Search, X } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { AdminAppointmentCard } from "@/components/admin/appointment-card";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { formatDateNumeric, isValidDateKey, parseDateKey } from "@/lib/time";
import { STATUS_LABELS, type AppointmentStatusValue } from "@/lib/utils";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Agendamentos" };

type SearchParams = Promise<{
  q?: string;
  status?: string;
  serviceId?: string;
  from?: string;
  to?: string;
  page?: string;
}>;

const PAGE_SIZE = 20;
const STATUS_OPTIONS: AppointmentStatusValue[] = [
  "PENDING",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
];

export default async function AdminAppointmentsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { establishment } = await requireAdmin();
  const params = await searchParams;

  const q = (params.q ?? "").trim();
  const status =
    params.status && STATUS_OPTIONS.includes(params.status as AppointmentStatusValue)
      ? (params.status as AppointmentStatusValue)
      : undefined;
  const serviceId = params.serviceId?.trim() || undefined;
  const from = params.from && isValidDateKey(params.from) ? params.from : undefined;
  const to = params.to && isValidDateKey(params.to) ? params.to : undefined;
  const page = Math.max(1, Number(params.page) || 1);

  const where: Prisma.AppointmentWhereInput = { establishmentId: establishment.id };
  if (status) where.status = status;
  if (serviceId) where.serviceId = serviceId;
  if (from || to) {
    where.date = {
      ...(from ? { gte: parseDateKey(from) } : {}),
      ...(to ? { lte: parseDateKey(to) } : {}),
    };
  }
  if (q) {
    const digits = q.replace(/\D/g, "");
    where.OR = [
      { code: { contains: q.toUpperCase() } },
      { customer: { name: { contains: q, mode: "insensitive" } } },
      { customer: { email: { contains: q, mode: "insensitive" } } },
      ...(digits.length >= 3 ? [{ customer: { phone: { contains: digits } } }] : []),
    ];
  }

  const [total, appointments, statusCounts, services] = await Promise.all([
    prisma.appointment.count({ where }),
    prisma.appointment.findMany({
      where,
      include: { service: true, customer: true },
      orderBy: [{ date: "desc" }, { startMinutes: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.appointment.groupBy({
      by: ["status"],
      where: { establishmentId: establishment.id },
      _count: { _all: true },
    }),
    prisma.service.findMany({
      where: { establishmentId: establishment.id, active: true },
      select: { id: true, name: true, durationMinutes: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const countByStatus = new Map(statusCounts.map((item) => [item.status, item._count._all]));
  const activeFilters = [q, status, serviceId, from, to].filter(Boolean).length;

  function pageHref(target: number): string {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (status) query.set("status", status);
    if (serviceId) query.set("serviceId", serviceId);
    if (from) query.set("from", from);
    if (to) query.set("to", to);
    if (target > 1) query.set("page", String(target));
    const suffix = query.toString();
    return suffix ? `/admin/agendamentos?${suffix}` : "/admin/agendamentos";
  }

  return (
    <div>
      <AdminPageHeader
        title="Agendamentos"
        subtitle="Filtre por status, serviço, período ou cliente para encontrar qualquer reserva."
        action={
          <Link href="/admin/agenda" className="btn-primary !h-10 !px-4 text-[12px]">
            Ver agenda
          </Link>
        }
      />

      <div className="grid gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
        <SummaryPill label="Todos" value={statusCounts.reduce((sum, item) => sum + item._count._all, 0)} />
        <SummaryPill label="Pendentes" value={countByStatus.get("PENDING") ?? 0} tone="amber" />
        <SummaryPill label="Confirmados" value={countByStatus.get("CONFIRMED") ?? 0} tone="emerald" />
        <SummaryPill label="Concluídos" value={countByStatus.get("COMPLETED") ?? 0} tone="sky" />
        <SummaryPill label="Cancelados" value={countByStatus.get("CANCELLED") ?? 0} tone="rose" />
      </div>

      <section className="card mt-4 p-4 sm:p-5">
        <form method="get" className="grid gap-3 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <label htmlFor="filter-q" className="label">
              Buscar
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                id="filter-q"
                name="q"
                defaultValue={q}
                className="field pl-10"
                placeholder="Nome, telefone ou código"
              />
            </div>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="filter-status" className="label">
              Status
            </label>
            <select id="filter-status" name="status" defaultValue={status ?? ""} className="field">
              <option value="">Todos</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {STATUS_LABELS[option]}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="filter-service" className="label">
              Serviço
            </label>
            <select id="filter-service" name="serviceId" defaultValue={serviceId ?? ""} className="field">
              <option value="">Todos os serviços</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label htmlFor="filter-from" className="label">
              Período
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                id="filter-from"
                name="from"
                type="date"
                defaultValue={from ?? ""}
                className="field !px-2.5 text-[12px]"
                aria-label="Data inicial"
              />
              <input
                name="to"
                type="date"
                defaultValue={to ?? ""}
                className="field !px-2.5 text-[12px]"
                aria-label="Data final"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 lg:col-span-12">
            <button type="submit" className="btn-brand !h-10 !px-4 text-[12px]">
              <Filter className="h-4 w-4" />
              Aplicar filtros
            </button>
            {activeFilters > 0 ? (
              <Link href="/admin/agendamentos" className="btn-ghost !h-10 text-[12px]">
                <X className="h-3.5 w-3.5" />
                Limpar
              </Link>
            ) : null}
            <p className="ml-auto text-[11px] text-muted">
              {total} resultado{total === 1 ? "" : "s"}
              {activeFilters > 0 ? " com os filtros atuais" : ""}
            </p>
          </div>
        </form>
      </section>

      <section className="mt-4">
        {appointments.length === 0 ? (
          <div className="card px-5 py-14 text-center">
            <Search className="mx-auto h-8 w-8 text-zinc-300" />
            <p className="mt-3 text-sm font-semibold">Nenhum agendamento encontrado</p>
            <p className="mt-1 text-[12px] text-muted">
              Tente ajustar os filtros ou limpar a busca.
            </p>
          </div>
        ) : (
          <div className="grid gap-2.5">
            {appointments.map((appointment) => (
              <AdminAppointmentCard
                key={appointment.id}
                appointment={appointment}
                services={services}
                highlight={appointment.status === "PENDING"}
              />
            ))}
          </div>
        )}
      </section>

      {totalPages > 1 ? (
        <nav className="mt-5 flex items-center justify-between gap-3">
          <p className="text-[11px] text-muted">
            Página {page} de {totalPages}
          </p>
          <div className="flex items-center gap-2">
            {page > 1 ? (
              <Link href={pageHref(page - 1)} className="btn-secondary !h-9 !px-3 text-[11px]">
                <ChevronLeft className="h-3.5 w-3.5" />
                Anterior
              </Link>
            ) : null}
            {page < totalPages ? (
              <Link href={pageHref(page + 1)} className="btn-secondary !h-9 !px-3 text-[11px]">
                Próxima
                <ChevronRight className="h-3.5 w-3.5" />
              </Link>
            ) : null}
          </div>
        </nav>
      ) : null}

      {from || to ? (
        <p className="mt-4 text-[10.5px] text-muted">
          Período analisado: {from ? formatDateNumeric(from) : "início"} até{" "}
          {to ? formatDateNumeric(to) : "hoje"}.
        </p>
      ) : null}
    </div>
  );
}

const TONE_CLASSES = {
  neutral: "bg-white text-ink",
  amber: "bg-amber-50 text-amber-700",
  emerald: "bg-emerald-50 text-emerald-700",
  sky: "bg-sky-50 text-sky-700",
  rose: "bg-rose-50 text-rose-700",
} as const;

function SummaryPill({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: number;
  tone?: keyof typeof TONE_CLASSES;
}) {
  return (
    <div className={`rounded-2xl border border-line px-3.5 py-2.5 ${TONE_CLASSES[tone]}`}>
      <p className="font-display text-xl font-semibold leading-tight">{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-wide opacity-70">{label}</p>
    </div>
  );
}
