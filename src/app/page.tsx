import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingExperience } from "@/components/booking/booking-experience";
import { PublicBottomNav } from "@/components/layout/public-bottom-nav";
import { PublicDesktopHeader, PublicFooter } from "@/components/layout/public-header";
import { buildPublicBookingData } from "@/lib/public-page";
import { getDefaultTenant } from "@/lib/tenant";
import { getAdminSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const tenant = await getDefaultTenant();
  if (!tenant) notFound();
  return {
    title: `${tenant.name} — Agendamento`,
    description: tenant.tagline,
  };
}

export default async function HomePage() {
  const tenant = await getDefaultTenant();
  if (!tenant) notFound();

  const data = await buildPublicBookingData(tenant);
  const basePath = `/b/${tenant.slug}`;
  const isAdmin = Boolean(await getAdminSession());
  const publicTenant = { ...data.tenant, isAdmin };

  return (
    <div className="min-h-dvh bg-wallpaper">
      <PublicDesktopHeader tenant={publicTenant} />
      <main className="bottom-nav-space lg:pb-0">
        <BookingExperience data={data} />
      </main>
      <PublicFooter tenant={publicTenant} />
      <PublicBottomNav basePath={basePath} />
    </div>
  );
}
