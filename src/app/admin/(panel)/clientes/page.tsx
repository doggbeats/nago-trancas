import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, MessageCircle, Search, UserPlus, Users } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { currentMonthInTimeZone, formatDateNumeric, minutesToTime } from "@/lib/time";
import {
  formatCurrency,
  formatPhone,
  initials,
  whatsappNumber,
} from "@/lib/utils";
import type { Prisma } from "@prisma/client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Clientes" };

type SearchParams = Promise<{ q?: string; page?: string }>;

const PAGE_SIZE = 20;

export default async function AdminClientsPage({ searchParams }: { searchParams: SearchParams }) {
  const { establishment } = await requireAdmin();
  const params = await searchParams;
  const q = (params.q ?? "").trim();
  const page = Math.max(1, Number(params.page) || 1);

  const where: Prisma.CustomerWhereInput = { establishmentId: establishment.id };
  if (q) {
    const digits = q.replace(/\D/g, "");
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      ...(digits.length >= 3 ? [{ phone: { contains: digits } }] : []),
    ];
  }

  const { year, month } = currentMonthInTimeZone(establishment.timezone);
  const monthStart = new Date(Date.UTC(year, month - 1, 1));
  const monthEnd = new Date(Date.UTC(year, month, 1));

  const [total, customers, totalClients, newThisMonth, spentByCustomer, recurringCount] =
    await Promise.all([
      prisma.customer.count({ where }),
      prisma.customer.findMany({
        where,
        include: {
          appointments: {
            select: { date: true, startMinutes: true, status: true, priceCents: true },
            orderBy: [{ date: "desc" }, { startMinutes: "desc" }],
            take: 1,
          },
          _count: { select: { appointments: true } },
        },
        orderBy: [{ name: "asc" }],
        skip: (page - 1) * PAGE_SIZE,
        take: PAGE_SIZE,
      }),
      prisma.customer.count({ where: { establishmentId: establishment.id } }),
      prisma.customer.count({
        where: {
          establishmentId: establishment.id,
          createdAt: { gte: monthStart, lt: monthEnd },
        },
      }),
      prisma.appointment.groupBy({
        by: ["customerId"],
        where: { establishmentId: establishment.id, status: "COMPLETED" },
        _sum: { priceCents: true },
      }),
      prisma.customer.count({
        where: {
          establishmentId: establishment.id,
          appointments: { some: { status: { in: ["PENDING", "CONFIRMED", "COMPLETED"] } } },
        },
      }),
    ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const spentMap = new Map(
    spentByCustomer.map((item) => [item.customerId, item._sum.priceCents ?? 0]),
  );
  const totalRevenue = spentByCustomer.reduce((sum, item) => sum + (item._sum.priceCents ?? 0), 0);
  const averageTicket = recurringCount > 0 ? Math.round(totalRevenue / recurringCount) : 0;

  function pageHref(target: number): string {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (target > 1) query.set("page", String(target));
    const suffix = query.toString();
    return suffix ? `/admin/clientes?${suffix}` : "/admin/clientes";
  }

  return (
    <div>
      <AdminPageHeader
        title="Clientes"
        subtitle="Contatos, histórico e valor gerado por cada pessoa atendida."
        action={
          <span className="badge bg-brand-soft text-brand ring-brand-soft">
            <Users className="h-3 w-3" />
            {totalClients} na base
          </span>
        }
      />

      <div className="grid gap-2.5 sm:grid-cols-3">
        <Metric label="Clientes cadastrados" value={String(totalClients)} />
        <Metric label="Novos neste mês" value={String(newThisMonth)} tone="brand" />
        <Metric label="Ticket médio" value={formatCurrency(averageTicket) || "R$ 0,00"} tone="emerald" />
      </div>

      <section className="card mt-4 p-4 sm:p-5">
        <form method="get" className="flex flex-wrap items-end gap-2.5">
          <div className="min-w-0 flex-1">
            <label htmlFor="client-search" className="label">
              Buscar cliente
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
              <input
                id="client-search"
                name="q"
                defaultValue={q}
                className="field pl-10"
                placeholder="Nome, WhatsApp ou e-mail"
              />
            </div>
          </div>
          <button type="submit" className="btn-brand !h-10 !px-4 text-[12px]">
            Buscar
          </button>
          {q ? (
            <Link href="/admin/clientes" className="btn-ghost !h-10 text-[12px]">
              Limpar
            </Link>
          ) : null}
          <span className="ml-auto text-[11px] text-muted">
            {total} resultado{total === 1 ? "" : "s"}
          </span>
        </form>
      </section>

      <section className="mt-4">
        {customers.length === 0 ? (
          <div className="card px-5 py-14 text-center">
            <UserPlus className="mx-auto h-8 w-8 text-zinc-300" />
            <p className="mt-3 text-sm font-semibold">Nenhum cliente encontrado</p>
            <p className="mt-1 text-[12px] text-muted">
              Clientes aparecem aqui após o primeiro agendamento.
            </p>
          </div>
        ) : (
          <div className="card overflow-hidden">
            <div className="hidden grid-cols-12 gap-3 border-b border-line bg-canvas px-5 py-2.5 text-[10px] font-bold uppercase tracking-wide text-muted md:grid">
              <span className="col-span-4">Cliente</span>
              <span className="col-span-3">Contato</span>
              <span className="col-span-2">Última visita</span>
              <span className="col-span-1 text-center">Reservas</span>
              <span className="col-span-2 text-right">Total gasto</span>
            </div>

            <ul className="divide-y divide-line">
              {customers.map((customer) => {
                const last = customer.appointments[0];
                const lastDateKey = last?.date.toISOString().slice(0, 10);
                const spent = spentMap.get(customer.id) ?? 0;
                return (
                  <li
                    key={customer.id}
                    className="grid gap-2.5 px-4 py-3.5 transition hover:bg-zinc-50/70 md:grid-cols-12 md:items-center md:gap-3 md:px-5"
                  >
                    <div className="col-span-4 flex items-center gap-3">
                      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-soft text-[12px] font-bold text-brand">
                        {initials(customer.name)}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-bold">{customer.name}</p>
                        <p className="text-[10.5px] text-muted">
                          Cliente desde {formatDateNumeric(customer.createdAt.toISOString().slice(0, 10))}
                        </p>
                      </div>
                    </div>

                    <div className="col-span-3 min-w-0">
                      <p className="truncate text-[11.5px] font-medium">{formatPhone(customer.phone)}</p>
                      <a
                        href={`https://wa.me/${whatsappNumber(customer.phone)}`}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-0.5 inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-600 hover:underline"
                      >
                        <MessageCircle className="h-3 w-3" />
                        Abrir WhatsApp
                      </a>
                      {customer.email ? (
                        <p className="truncate text-[10px] text-muted">{customer.email}</p>
                      ) : null}
                    </div>

                    <div className="col-span-2">
                      {last && lastDateKey ? (
                        <>
                          <p className="text-[11.5px] font-semibold">{formatDateNumeric(lastDateKey)}</p>
                          <p className="text-[10px] text-muted">{minutesToTime(last.startMinutes)}</p>
                        </>
                      ) : (
                        <p className="text-[11px] text-muted">Sem visitas</p>
                      )}
                    </div>

                    <div className="col-span-1 text-left md:text-center">
                      <p className="font-display text-base font-semibold">{customer._count.appointments}</p>
                    </div>

                    <div className="col-span-2 flex items-center justify-between gap-2 md:justify-end">
                      <span className="text-[12px] font-bold">{formatCurrency(spent) || "—"}</span>
                      <Link
                        href={`/admin/agendamentos?q=${encodeURIComponent(customer.name)}`}
                        className="rounded-lg border border-line px-2 py-1 text-[10px] font-semibold text-muted transition hover:text-ink"
                      >
                        Ver reservas
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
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
    </div>
  );
}

function Metric({
  label,
  value,
  tone = "neutral",
}: {
  label: string;
  value: string;
  tone?: "neutral" | "brand" | "emerald";
}) {
  const tones = {
    neutral: "bg-white text-ink",
    brand: "bg-brand-soft text-brand",
    emerald: "bg-emerald-50 text-emerald-700",
  };
  return (
    <div className={`rounded-2xl border border-line px-4 py-3 ${tones[tone]}`}>
      <p className="font-display text-xl font-semibold leading-tight">{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-wide opacity-70">{label}</p>
    </div>
  );
}
