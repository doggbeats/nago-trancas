import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Camera,
  Clock3,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import { StoreLogo } from "@/components/brand/store-logo";
import { PublicBottomNav } from "@/components/layout/public-bottom-nav";
import { PublicDesktopHeader, PublicFooter } from "@/components/layout/public-header";
import { getTenantBySlug } from "@/lib/tenant";
import { WEEKDAYS_SHORT, minutesToTime } from "@/lib/time";
import { formatPhone, whatsappNumber } from "@/lib/utils";
import { getAdminSession } from "@/lib/session";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();
  return {
    title: `Contatos · ${tenant.name}`,
    description: `Fale com ${tenant.name}: WhatsApp, telefone, endereço e horários.`,
  };
}

export default async function ContactPage({ params }: Params) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();

  const basePath = `/b/${tenant.slug}`;
  const isAdmin = Boolean(await getAdminSession());
  const publicTenant = {
    name: tenant.name,
    slug: tenant.slug,
    logoUrl: tenant.logoUrl,
    primaryColor: tenant.primaryColor,
    secondaryColor: tenant.secondaryColor,
    softColor: tenant.softColor,
    instagram: tenant.instagram,
    isAdmin,
  };

  const mapsUrl = tenant.address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${tenant.name} ${tenant.address}`,
      )}`
    : null;
  const whatsappUrl = tenant.whatsapp
    ? `https://wa.me/${whatsappNumber(tenant.whatsapp)}`
    : null;
  const instagramUrl = tenant.instagram
    ? `https://instagram.com/${tenant.instagram.replace("@", "")}`
    : null;
  const hoursSummary = summarizeBusinessHours(tenant.businessHours);

  return (
    <div className="min-h-dvh bg-wallpaper">
      <PublicDesktopHeader tenant={publicTenant} />
      <main className="bottom-nav-space px-4 pb-8 pt-7 sm:px-6 sm:pt-10 lg:pb-12">
        <section className="mx-auto w-full max-w-3xl overflow-hidden rounded-[28px] border border-line bg-white/85 p-5 shadow-card sm:rounded-[36px] sm:p-8">
          <div className="flex flex-col items-center text-center">
            <StoreLogo
              name={tenant.name}
              logoUrl={tenant.logoUrl}
              primaryColor={tenant.primaryColor}
              secondaryColor={tenant.secondaryColor}
              softColor={tenant.softColor}
              size="lg"
            />
            <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-brand/15 bg-white/70 px-3.5 py-1 text-[10px] font-bold uppercase tracking-[0.24em] text-brand">
              <span
                className="h-1.5 w-1.5 rounded-full bg-brand"
                style={{ backgroundColor: tenant.primaryColor }}
              />
              Contatos
            </p>
            <h1 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              {tenant.name}
            </h1>
            <p className="mt-2 max-w-md text-pretty text-[13.5px] leading-relaxed text-muted">
              {tenant.description || tenant.tagline}
            </p>
          </div>

          <div className="mt-7 grid gap-3">
            {whatsappUrl ? (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4 text-left transition hover:border-zinc-300 hover:shadow-sm"
              >
                <span
                  className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-white"
                  style={{ backgroundColor: tenant.primaryColor }}
                >
                  <MessageCircle className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                    WhatsApp
                  </span>
                  <span className="block truncate text-[14px] font-bold text-ink">
                    {formatPhone(tenant.whatsapp)}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
              </a>
            ) : null}

            {tenant.phone ? (
              <a
                href={`tel:${whatsappNumber(tenant.phone)}`}
                className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4 text-left transition hover:border-zinc-300 hover:shadow-sm"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                  <Phone className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                    Telefone
                  </span>
                  <span className="block truncate text-[14px] font-bold text-ink">
                    {formatPhone(tenant.phone)}
                  </span>
                </span>
              </a>
            ) : null}

            {tenant.address && mapsUrl ? (
              <a
                href={mapsUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4 text-left transition hover:border-zinc-300 hover:shadow-sm"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                  <MapPin className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                    Endereço
                  </span>
                  <span className="block text-[13.5px] font-bold leading-snug text-ink">
                    {tenant.address}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
              </a>
            ) : null}

            {instagramUrl ? (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-4 rounded-2xl border border-line bg-white p-4 text-left transition hover:border-zinc-300 hover:shadow-sm"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                  <Camera className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                    Instagram
                  </span>
                  <span className="block truncate text-[14px] font-bold text-ink">
                    {tenant.instagram}
                  </span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-muted" />
              </a>
            ) : null}

            <div className="flex items-start gap-4 rounded-2xl border border-line bg-white p-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-brand-soft text-brand">
                <Clock3 className="h-5 w-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-muted">
                  Horários
                </span>
                <span className="mt-0.5 block text-[13.5px] font-semibold leading-relaxed text-ink">
                  {hoursSummary}
                </span>
              </span>
            </div>
          </div>

          <Link href={`${basePath}#agendar`} className="btn-brand mt-6 w-full">
            Agendar meu horário
            <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </main>
      <PublicFooter tenant={publicTenant} />
      <PublicBottomNav basePath={basePath} />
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
      last &&
      hour.weekday === last.end + 1 &&
      last.open === hour.openMinutes &&
      last.close === hour.closeMinutes;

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
