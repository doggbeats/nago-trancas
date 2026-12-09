import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  Clock3,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { StoreLogo } from "@/components/brand/store-logo";
import { RememberBooking } from "@/components/booking/remember-booking";
import { PublicBottomNav } from "@/components/layout/public-bottom-nav";
import { PublicDesktopHeader, PublicFooter } from "@/components/layout/public-header";
import { getAppointmentByCode } from "@/lib/bookings";
import {
  formatDateLong,
  formatDateWithWeekday,
  formatDuration,
  minutesToTime,
  zonedToUtc,
} from "@/lib/time";
import { formatCurrency, formatPhone, whatsappNumber } from "@/lib/utils";
import { getAdminSession } from "@/lib/session";

export const dynamic = "force-dynamic";

type Params = {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ novo?: string }>;
};

export async function generateMetadata(): Promise<Metadata> {
  return { title: "Agendamento" };
}

export default async function ConfirmationPage({ params, searchParams }: Params) {
  const [{ code }, { novo }] = await Promise.all([params, searchParams]);
  const [appointment, adminSession] = await Promise.all([
    getAppointmentByCode(code.toUpperCase()),
    getAdminSession(),
  ]);
  if (!appointment) notFound();

  const tenant = appointment.establishment;
  const dateKey = appointment.date.toISOString().slice(0, 10);
  const isNew = novo === "1";
  const isPending = appointment.status === "PENDING";
  const isCancelled = appointment.status === "CANCELLED";
  const isAdmin = Boolean(adminSession);

  const title = isCancelled
    ? "Agendamento cancelado"
    : isPending
      ? "Solicitação enviada!"
      : isNew
        ? "Agendamento confirmado!"
        : "Seu agendamento";

  const publicHeaderTenant = {
    name: tenant.name,
    slug: tenant.slug,
    logoUrl: tenant.logoUrl,
    primaryColor: tenant.primaryColor,
    secondaryColor: tenant.secondaryColor,
    softColor: tenant.softColor,
    isAdmin,
  };

  const whatsappText = encodeURIComponent(
    [
      `Olá! Quero confirmar meu agendamento na ${tenant.name}.`,
      "",
      `Serviço: ${appointment.service.name}`,
      `Data: ${formatDateWithWeekday(dateKey)}`,
      `Horário: ${minutesToTime(appointment.startMinutes)} às ${minutesToTime(
        appointment.endMinutes,
      )}`,
      `Duração: ${formatDuration(appointment.service.durationMinutes)}`,
      appointment.priceCents ? `Valor: ${formatCurrency(appointment.priceCents)}` : null,
      `Cliente: ${appointment.customer.name}`,
      `WhatsApp: ${formatPhone(appointment.customer.phone)}`,
      tenant.address ? `Local: ${tenant.address}` : null,
    ]
      .filter(Boolean)
      .join("\n"),
  );

  const startUtc = zonedToUtc(dateKey, appointment.startMinutes, tenant.timezone);
  const mapsUrl = tenant.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${tenant.name} ${tenant.address}`,
      )}`
    : null;

  return (
    <div className="min-h-dvh bg-wallpaper">
      <RememberBooking code={appointment.code} />
      <PublicDesktopHeader tenant={publicHeaderTenant} />
      <main className="mx-auto w-full max-w-3xl px-4 pb-28 pt-6 sm:px-6 sm:pt-10 lg:pb-16">
        <div className="card overflow-hidden">
          <div className="relative border-b border-line bg-white px-5 pb-7 pt-8 text-center sm:px-10">
            <div
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-40 opacity-70"
              style={{
                background: `radial-gradient(60% 100% at 50% 0%, ${tenant.softColor} 0%, transparent 100%)`,
              }}
            />
            <div className="relative mx-auto flex w-fit flex-col items-center">
              <div className="relative">
                <span
                  className={`absolute inset-0 -m-3 rounded-full ${
                    isCancelled ? "bg-rose-100" : isPending ? "bg-amber-100" : "bg-emerald-100"
                  } opacity-60 animate-pulse-soft`}
                />
                <span
                  className={`relative grid h-16 w-16 place-items-center rounded-full text-white shadow-lg ${
                    isCancelled
                      ? "bg-rose-500"
                      : isPending
                        ? "bg-amber-500"
                        : "bg-emerald-500 shadow-emerald-500/20"
                  }`}
                >
                  {isCancelled ? (
                    <XCircle className="h-8 w-8" />
                  ) : isPending ? (
                    <Clock3 className="h-8 w-8" />
                  ) : (
                    <Check className="h-8 w-8" strokeWidth={3} />
                  )}
                </span>
              </div>

              <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
                {isCancelled ? "Reserva encerrada" : isPending ? "Aguardando confirmação" : "Tudo certo"}
              </p>
              <h1 className="mt-2 font-display text-[2rem] font-semibold leading-tight sm:text-4xl">
                {title}
              </h1>
              <p className="mt-2 max-w-md text-[13px] leading-relaxed text-muted sm:text-sm">
                {isCancelled
                  ? "Este horário não está mais reservado. Se precisar de ajuda, fale com o estabelecimento."
                  : isPending
                    ? "Recebemos seu pedido. O estabelecimento vai confirmar o horário e você poderá acompanhar em Meus horários."
                    : `${appointment.customer.name.split(" ")[0]}, seu horário está reservado. Acompanhe sua reserva em Meus horários.`}
              </p>
            </div>
          </div>

          <div className="px-5 py-6 sm:px-10">
            <div className="flex items-center gap-3 rounded-2xl border border-line bg-zinc-50/70 p-4">
              <StoreLogo
                name={tenant.name}
                logoUrl={tenant.logoUrl}
                primaryColor={tenant.primaryColor}
                secondaryColor={tenant.secondaryColor}
                softColor={tenant.softColor}
                size="md"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-lg font-semibold">{tenant.name}</p>
                {tenant.address ? (
                  <a
                    href={mapsUrl ?? undefined}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-0.5 block truncate text-[11.5px] text-muted hover:text-ink"
                  >
                    {tenant.address}
                  </a>
                ) : null}
              </div>
              <span
                className={`badge shrink-0 ${
                  isCancelled
                    ? "bg-rose-50 text-rose-700 ring-rose-200"
                    : isPending
                      ? "bg-amber-50 text-amber-700 ring-amber-200"
                      : "bg-emerald-50 text-emerald-700 ring-emerald-200"
                }`}
              >
                <BadgeCheck className="h-3 w-3" />
                {isCancelled ? "Cancelado" : isPending ? "Pendente" : "Confirmado"}
              </span>
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              <DetailRow
                icon={<Sparkles className="h-4 w-4" />}
                label="Serviço"
                value={appointment.service.name}
                hint={formatDuration(appointment.service.durationMinutes)}
              />
              <DetailRow
                icon={<CalendarDays className="h-4 w-4" />}
                label="Data"
                value={formatDateWithWeekday(dateKey)}
              />
              <DetailRow
                icon={<Clock3 className="h-4 w-4" />}
                label="Horário"
                value={`${minutesToTime(appointment.startMinutes)} — ${minutesToTime(
                  appointment.endMinutes,
                )}`}
                hint={tenant.timezone.replace("_", " ")}
              />
              <DetailRow
                icon={<BadgeCheck className="h-4 w-4" />}
                label="Valor"
                value={appointment.priceCents ? formatCurrency(appointment.priceCents) : "A combinar"}
                hint={`Cliente: ${appointment.customer.name}`}
              />
            </div>

            <div className="mt-5 grid gap-2.5">
              {tenant.whatsapp ? (
                <a
                  href={`https://wa.me/${whatsappNumber(tenant.whatsapp)}?text=${whatsappText}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-brand px-5 text-[15px] font-semibold text-white shadow-[0_14px_30px_-12px_rgba(122,82,48,0.85)] transition hover:bg-brand-dark active:scale-[0.99]"
                >
                  <MessageCircle className="h-5 w-5" />
                  Confirmar pelo WhatsApp
                </a>
              ) : null}

              <Link href="/minha-conta" className="btn-secondary">
                Consultar meus agendamentos
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-6 grid gap-3 rounded-2xl bg-zinc-50 p-4 text-[11.5px] text-muted sm:grid-cols-3">
              <Step number="01" text="Acesse Meus horários para consultar sua reserva a qualquer momento." />
              <Step number="02" text="Chegue com alguns minutos de antecedência." />
              <Step number="03" text="Precisa remarcar? Use Meus horários ou fale com a loja." />
            </div>

            <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-[10px] text-muted">
              <ShieldCheck className="h-3.5 w-3.5" />
              Reserva registrada com segurança · {formatDateLong(dateKey)} ·{" "}
              {startUtc.toLocaleDateString("pt-BR")}
            </p>
          </div>
        </div>

        <Link
          href={`/b/${tenant.slug}`}
          className="mx-auto mt-5 flex w-fit items-center gap-1.5 text-[12px] font-semibold text-muted transition hover:text-ink"
        >
          Voltar para a agenda
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </main>
      <PublicFooter tenant={publicHeaderTenant} />
      <PublicBottomNav basePath={`/b/${tenant.slug}`} />
    </div>
  );
}

function DetailRow({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl border border-line bg-white p-3.5">
      <div className="flex items-center gap-2 text-muted">
        <span className="text-brand">{icon}</span>
        <p className="text-[10px] font-bold uppercase tracking-[0.14em]">{label}</p>
      </div>
      <p className="mt-2 text-[13.5px] font-bold leading-snug text-ink">{value}</p>
      {hint ? <p className="mt-0.5 text-[10.5px] text-muted">{hint}</p> : null}
    </div>
  );
}

function Step({ number, text }: { number: string; text: string }) {
  return (
    <div>
      <span className="font-mono text-[10px] font-bold text-brand">{number}</span>
      <p className="mt-1 leading-relaxed">{text}</p>
    </div>
  );
}
