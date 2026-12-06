import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
  Clock3,
  History,
  LogOut,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { ClientAccessForm } from "@/components/client/client-access-form";
import {
  ClientAppointmentCard,
  type ClientAppointmentView,
} from "@/components/client/client-appointment-card";
import { StoreLogo } from "@/components/brand/store-logo";
import { logoutCustomerAction } from "@/app/actions/auth";
import { getAppointmentByCode, getCustomerAppointments } from "@/lib/bookings";
import { prisma } from "@/lib/db";
import { getCurrentCustomer, getLastBookingCode } from "@/lib/session";
import { getDefaultTenant } from "@/lib/tenant";
import { formatDateWithWeekday, todayKeyInTimeZone, zonedToUtc } from "@/lib/time";
import { formatPhone, initials, type AppointmentStatusValue } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Meus horários",
  description: "Consulte, cancele ou solicite reagendamento dos seus horários.",
};

export default async function MyAppointmentsPage() {
  const customer = await getCurrentCustomer();

  if (!customer) {
    const tenant = await getDefaultTenant();
    const showHints =
      process.env.NEXT_PUBLIC_SHOW_DEMO_HINTS === "true" && tenant?.slug === "studio-aurora";
    const demoAppointment = showHints
      ? await prisma.appointment.findFirst({
          where: { code: "AURORA01" },
          include: { customer: true },
        })
      : null;

    const lastBookingCode = await getLastBookingCode();
    const lastAppointment = lastBookingCode
      ? await getAppointmentByCode(lastBookingCode)
      : null;

    return (
      <div className="mx-auto w-full max-w-5xl px-4 pb-20 pt-6 sm:px-6 sm:pt-10">
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="card overflow-hidden p-5 sm:p-8">
            {tenant ? (
              <StoreLogo
                name={tenant.name}
                logoUrl={tenant.logoUrl}
                primaryColor={tenant.primaryColor}
                secondaryColor={tenant.secondaryColor}
                softColor={tenant.softColor}
                size="lg"
              />
            ) : null}
            <p className="mt-5 section-label">Área do cliente</p>
            <h1 className="mt-1 font-display text-3xl font-semibold leading-tight sm:text-4xl">
              Seus horários em um só lugar.
            </h1>
            <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted">
              Acesse com o WhatsApp cadastrado e o código do agendamento. Você vê apenas as suas
              reservas.
            </p>

            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-50 px-3 py-1.5 text-[11px] font-semibold text-muted">
                <CalendarClock className="h-3.5 w-3.5 text-brand" />
                Próximos e anteriores
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-zinc-50 px-3 py-1.5 text-[11px] font-semibold text-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-brand" />
                Acesso protegido
              </span>
            </div>

            {lastAppointment ? (
              <Link
                href={`/agendamento/${lastAppointment.code}`}
                className="mt-5 flex items-center gap-3 rounded-2xl border border-line bg-white p-3.5 text-left transition hover:border-zinc-300 hover:shadow-sm"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                  <CalendarCheck2 className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                    Salvo neste dispositivo
                  </span>
                  <span className="block truncate text-[13px] font-bold text-ink">
                    {lastAppointment.service.name} ·{" "}
                    {formatDateWithWeekday(lastAppointment.date.toISOString().slice(0, 10))}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
              </Link>
            ) : null}
          </div>

          <ClientAccessForm
            defaultCode={lastBookingCode}
            demoHint={
              demoAppointment
                ? { phone: demoAppointment.customer.phone, code: demoAppointment.code }
                : null
            }
          />
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          <MiniBenefit
            icon={<CalendarCheck2 className="h-4 w-4" />}
            title="Acompanhe tudo"
            text="Veja status, serviço, data e horário de cada reserva."
          />
          <MiniBenefit
            icon={<CalendarClock className="h-4 w-4" />}
            title="Remarque com facilidade"
            text="Envie uma solicitação de novo horário em segundos."
          />
          <MiniBenefit
            icon={<Clock3 className="h-4 w-4" />}
            title="Cancele"
            text="Respeitando a antecedência definida pelo estabelecimento."
          />
        </div>
      </div>
    );
  }

  const appointments = await getCustomerAppointments(customer.id);
  const todayKey = todayKeyInTimeZone(customer.establishment.timezone);
  const views = buildAppointmentViews(
    appointments,
    customer.establishment.cancellationWindowHours,
    todayKey,
  );

  const upcoming = views
    .filter((item) => item.isUpcoming)
    .sort((a, b) => (a.dateKey + a.startMinutes).localeCompare(b.dateKey + b.startMinutes));
  const past = views
    .filter((item) => !item.isUpcoming)
    .sort((a, b) => (b.dateKey + b.startMinutes).localeCompare(a.dateKey + a.startMinutes));
  const completed = views.filter((item) => item.status === "COMPLETED").length;
  const next = upcoming[0];

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-20 pt-6 sm:px-6 sm:pt-10">
      <section className="card relative overflow-hidden p-5 sm:p-7">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full opacity-70 blur-3xl"
          style={{ backgroundColor: customer.establishment.softColor }}
        />
        <div className="relative flex flex-wrap items-center gap-4">
          <div
            className="grid h-14 w-14 place-items-center rounded-2xl text-lg font-bold text-white shadow-md"
            style={{
              background: `linear-gradient(135deg, ${customer.establishment.primaryColor}, ${customer.establishment.secondaryColor})`,
            }}
          >
            {initials(customer.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="section-label">Área do cliente</p>
            <h1 className="mt-0.5 font-display text-2xl font-semibold leading-tight sm:text-3xl">
              Olá, {customer.name.split(" ")[0]}.
            </h1>
            <p className="mt-0.5 text-[12px] text-muted">{formatPhone(customer.phone)}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/perfil" className="btn-secondary !h-10 !px-3.5 text-[12px]">
              <UserRound className="h-4 w-4" />
              Perfil
            </Link>
            <form action={logoutCustomerAction}>
              <button
                type="submit"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl px-2.5 text-[12px] font-semibold text-muted transition hover:bg-zinc-100 hover:text-ink"
              >
                <LogOut className="h-4 w-4" />
                Sair
              </button>
            </form>
          </div>
        </div>

        <div className="relative mt-5 grid grid-cols-3 gap-2.5">
          <Stat label="Próximos" value={String(upcoming.length)} />
          <Stat label="Concluídos" value={String(completed)} />
          <Stat label="Total" value={String(views.length)} />
        </div>
      </section>

      {next ? (
        <section
          className="mt-4 overflow-hidden rounded-3xl border p-5 shadow-soft sm:p-6"
          style={{
            background: `linear-gradient(125deg, ${customer.establishment.softColor}, #ffffff 72%)`,
            borderColor: `${customer.establishment.primaryColor}22`,
          }}
        >
          <div className="flex flex-wrap items-center gap-4">
            <span
              className="grid h-12 w-12 place-items-center rounded-2xl text-white"
              style={{ backgroundColor: customer.establishment.primaryColor }}
            >
              <Sparkles className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                Próximo horário
              </p>
              <p className="mt-0.5 font-display text-xl font-semibold">
                {next.serviceName}
              </p>
              <p className="text-[12px] text-muted">
                {new Intl.DateTimeFormat("pt-BR", {
                  weekday: "long",
                  day: "2-digit",
                  month: "long",
                }).format(new Date(`${next.dateKey}T12:00:00Z`))}{" "}
                · {String(Math.floor(next.startMinutes / 60)).padStart(2, "0")}:
                {String(next.startMinutes % 60).padStart(2, "0")}
              </p>
            </div>
            <Link
              href={`/agendamento/${next.code}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-ink px-4 text-[12px] font-semibold text-white transition hover:bg-zinc-800"
            >
              Ver detalhes
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </section>
      ) : null}

      <section className="mt-6">
        <div className="mb-3 flex items-end justify-between gap-3">
          <div>
            <p className="section-label">Sua agenda</p>
            <h2 className="mt-1 font-display text-2xl font-semibold">Próximos agendamentos</h2>
          </div>
          <Link
            href={`/b/${customer.establishment.slug}#agendar`}
            className="btn-ghost !h-9 text-brand"
          >
            Agendar novo
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {upcoming.length === 0 ? (
          <div className="card px-5 py-12 text-center">
            <CalendarCheck2 className="mx-auto h-8 w-8 text-zinc-300" />
            <p className="mt-3 text-sm font-bold">Nenhum horário futuro</p>
            <p className="mt-1 text-[12px] text-muted">
              Que tal reservar seu próximo atendimento?
            </p>
            <Link
              href={`/b/${customer.establishment.slug}#agendar`}
              className="btn-brand mt-4 !h-10 !px-4 text-[12px]"
            >
              Escolher horário
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="grid gap-3">
            {upcoming.map((appointment) => (
              <ClientAppointmentCard key={appointment.id} appointment={appointment} />
            ))}
          </div>
        )}
      </section>

      <details className="group mt-6" open={upcoming.length === 0}>
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-2xl border border-line bg-white px-4 py-3.5">
          <span className="flex items-center gap-2.5">
            <History className="h-4 w-4 text-brand" />
            <span className="text-[13px] font-bold">Agendamentos anteriores</span>
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[10px] font-bold text-zinc-500">
              {past.length}
            </span>
          </span>
          <span className="text-[11px] font-semibold text-muted group-open:hidden">Ver histórico</span>
          <span className="hidden text-[11px] font-semibold text-muted group-open:inline">Recolher</span>
        </summary>

        <div className="mt-3 grid gap-3">
          {past.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line bg-white px-4 py-8 text-center text-[12px] text-muted">
              Você ainda não tem agendamentos anteriores.
            </p>
          ) : (
            past.map((appointment) => (
              <ClientAppointmentCard key={appointment.id} appointment={appointment} compact />
            ))
          )}
        </div>
      </details>

      <p className="mt-6 flex items-start gap-2 rounded-2xl bg-white px-4 py-3 text-[11px] leading-relaxed text-muted ring-1 ring-line">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
        Você está vendo apenas os agendamentos vinculados ao seu WhatsApp. Em conformidade com a
        LGPD, seus dados não são compartilhados com outros clientes.
      </p>
    </div>
  );
}

type CustomerAppointments = Awaited<ReturnType<typeof getCustomerAppointments>>;

function buildAppointmentViews(
  appointments: CustomerAppointments,
  cancellationWindowHours: number,
  todayKey: string,
): ClientAppointmentView[] {
  const now = Date.now();

  return appointments.map((appointment) => {
    const dateKey = appointment.date.toISOString().slice(0, 10);
    const active = appointment.status === "PENDING" || appointment.status === "CONFIRMED";
    const start = zonedToUtc(dateKey, appointment.startMinutes, appointment.establishment.timezone);
    const canCancel = active && start.getTime() - now >= cancellationWindowHours * 3600_000;
    const pendingRequest = appointment.rescheduleRequests.find((item) => item.status === "PENDING");

    return {
      id: appointment.id,
      code: appointment.code,
      dateKey,
      startMinutes: appointment.startMinutes,
      endMinutes: appointment.endMinutes,
      status: appointment.status as AppointmentStatusValue,
      priceCents: appointment.priceCents,
      serviceName: appointment.service.name,
      serviceDuration: appointment.service.durationMinutes,
      establishmentName: appointment.establishment.name,
      establishmentWhatsapp: appointment.establishment.whatsapp,
      cancellationWindowHours: appointment.establishment.cancellationWindowHours,
      canCancel,
      pendingRequest: pendingRequest
        ? {
            requestedDateKey: pendingRequest.requestedDate.toISOString().slice(0, 10),
            requestedStartMinutes: pendingRequest.requestedStartMinutes,
          }
        : null,
      isUpcoming: active && dateKey >= todayKey,
    };
  });
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/80 px-3 py-2.5 text-center ring-1 ring-line backdrop-blur">
      <p className="font-display text-xl font-semibold">{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-wide text-muted">{label}</p>
    </div>
  );
}

function MiniBenefit({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  return (
    <div className="card-flat p-4">
      <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-soft text-brand">
        {icon}
      </span>
      <p className="mt-2.5 text-[12.5px] font-bold">{title}</p>
      <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{text}</p>
    </div>
  );
}
