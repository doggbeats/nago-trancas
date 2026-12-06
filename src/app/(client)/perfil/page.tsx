import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  CalendarPlus,
  Camera,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { ProfileForm } from "@/components/client/profile-form";
import { StoreLogo } from "@/components/brand/store-logo";
import { logoutCustomerAction } from "@/app/actions/auth";
import { prisma } from "@/lib/db";
import { requireCustomer } from "@/lib/session";
import { formatPhone, initials, whatsappNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Meu perfil",
  description: "Atualize seus dados de contato e consulte suas preferências.",
};

const memberSinceFormatter = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
});

export default async function ProfilePage() {
  const customer = await requireCustomer();
  const establishment = customer.establishment;

  const [totalAppointments, completedAppointments, lastAppointment] = await Promise.all([
    prisma.appointment.count({
      where: { establishmentId: establishment.id, customerId: customer.id },
    }),
    prisma.appointment.count({
      where: {
        establishmentId: establishment.id,
        customerId: customer.id,
        status: "COMPLETED",
      },
    }),
    prisma.appointment.findFirst({
      where: { establishmentId: establishment.id, customerId: customer.id },
      orderBy: { date: "desc" },
      select: { date: true },
    }),
  ]);

  const lastVisit = lastAppointment
    ? new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }).format(new Date(`${lastAppointment.date.toISOString().slice(0, 10)}T12:00:00Z`))
    : null;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-20 pt-6 sm:px-6 sm:pt-10">
      <section className="card relative overflow-hidden p-5 sm:p-7">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full opacity-70 blur-3xl"
          style={{ backgroundColor: establishment.softColor }}
        />
        <div className="relative flex flex-wrap items-center gap-4">
          <div
            className="grid h-16 w-16 place-items-center rounded-3xl text-xl font-bold text-white shadow-md"
            style={{
              background: `linear-gradient(135deg, ${establishment.primaryColor}, ${establishment.secondaryColor})`,
            }}
          >
            {initials(customer.name)}
          </div>

          <div className="min-w-0 flex-1">
            <p className="section-label">Meu perfil</p>
            <h1 className="mt-0.5 font-display text-2xl font-semibold leading-tight sm:text-3xl">
              {customer.name}
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
              <span className="inline-flex items-center gap-1">
                <Phone className="h-3.5 w-3.5 text-brand" />
                {formatPhone(customer.phone)}
              </span>
              {customer.email ? (
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3.5 w-3.5 text-brand" />
                  {customer.email}
                </span>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/minha-conta" className="btn-secondary !h-10 !px-3.5 text-[12px]">
              <CalendarCheck2 className="h-4 w-4" />
              Meus horários
            </Link>
            <Link
              href={`/b/${establishment.slug}#agendar`}
              className="btn-brand !h-10 !px-3.5 text-[12px]"
            >
              <CalendarPlus className="h-4 w-4" />
              Agendar
            </Link>
          </div>
        </div>

        <div className="relative mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          <ProfileStat label="Agendamentos" value={String(totalAppointments)} />
          <ProfileStat label="Concluídos" value={String(completedAppointments)} />
          <ProfileStat label="Último" value={lastVisit ?? "—"} />
          <ProfileStat
            label="Cliente desde"
            value={memberSinceFormatter.format(customer.createdAt)}
          />
        </div>
      </section>

      <div className="mt-4 grid items-start gap-4 lg:grid-cols-12">
        <section className="card p-5 sm:p-6 lg:col-span-7">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
              <UserRound className="h-4 w-4" />
            </span>
            <div>
              <p className="section-label">Dados de contato</p>
              <h2 className="font-display text-lg font-semibold leading-tight">
                Mantenha tudo atualizado
              </h2>
            </div>
          </div>

          <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
            Seu nome e WhatsApp identificam suas reservas. Se trocar de número, atualize aqui e use
            o novo número para acessar a área do cliente.
          </p>

          <div className="mt-5">
            <ProfileForm
              name={customer.name}
              email={customer.email ?? ""}
              phone={customer.phone}
            />
          </div>

          <p className="mt-5 flex items-start gap-2 rounded-xl bg-canvas px-3.5 py-3 text-[10.5px] leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
            Seus dados não são vendidos nem compartilhados com outros clientes. O estabelecimento
            usa essas informações apenas para organizar os atendimentos.
          </p>
        </section>

        <div className="grid content-start gap-4 lg:col-span-5">
          <section className="card p-5">
            <div className="flex items-center gap-3">
              <StoreLogo
                name={establishment.name}
                logoUrl={establishment.logoUrl}
                primaryColor={establishment.primaryColor}
                secondaryColor={establishment.secondaryColor}
                softColor={establishment.softColor}
                size="sm"
              />
              <div className="min-w-0">
                <p className="section-label">Estabelecimento</p>
                <p className="truncate font-display text-base font-semibold leading-tight">
                  {establishment.name}
                </p>
              </div>
            </div>

            <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
              {establishment.description || establishment.tagline}
            </p>

            <ul className="mt-3 grid gap-2 text-[11.5px]">
              {establishment.phone ? (
                <ContactLine
                  icon={<Phone className="h-3.5 w-3.5" />}
                  value={formatPhone(establishment.phone)}
                />
              ) : null}
              {establishment.address ? (
                <ContactLine icon={<MapPin className="h-3.5 w-3.5" />} value={establishment.address} />
              ) : null}
              {establishment.instagram ? (
                <ContactLine
                  icon={<Camera className="h-3.5 w-3.5" />}
                  value={establishment.instagram}
                />
              ) : null}
            </ul>

            {establishment.whatsapp ? (
              <a
                href={`https://wa.me/${whatsappNumber(establishment.whatsapp)}`}
                target="_blank"
                rel="noreferrer"
                className="btn-secondary mt-4 !h-10 w-full !px-4 text-[12px]"
              >
                <MessageCircle className="h-4 w-4 text-brand" />
                Falar no WhatsApp
              </a>
            ) : null}
          </section>

          <section className="card p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <div>
                <p className="section-label">Privacidade</p>
                <h2 className="font-display text-base font-semibold leading-tight">
                  Você no controle
                </h2>
              </div>
            </div>

            <p className="mt-2.5 text-[11px] leading-relaxed text-muted">
              Você pode consultar, corrigir ou solicitar a exclusão dos seus dados. Saiba como
              tratamos suas informações.
            </p>

            <Link
              href="/privacidade"
              className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-brand hover:underline"
            >
              Política de privacidade e LGPD
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>

            <form action={logoutCustomerAction} className="mt-4 border-t border-line pt-3">
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-muted transition hover:text-ink"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sair deste dispositivo
              </button>
            </form>
          </section>

          <div className="flex items-start gap-2 rounded-2xl bg-white px-4 py-3 text-[10.5px] leading-relaxed text-muted ring-1 ring-line">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
            Quer remarcar ou cancelar? Abra “Meus horários” para ver as opções disponíveis para cada
            reserva.
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/80 px-3 py-2.5 text-center ring-1 ring-line backdrop-blur">
      <p className="truncate font-display text-sm font-semibold capitalize sm:text-base">{value}</p>
      <p className="text-[9.5px] font-semibold uppercase tracking-wide text-muted">{label}</p>
    </div>
  );
}

function ContactLine({ icon, value }: { icon: React.ReactNode; value: string }) {
  return (
    <li className="flex items-start gap-2 text-muted">
      <span className="mt-0.5 shrink-0 text-brand">{icon}</span>
      <span className="leading-snug">{value}</span>
    </li>
  );
}
