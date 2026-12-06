import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingExperience } from "@/components/booking/booking-experience";
import { PublicBottomNav } from "@/components/layout/public-bottom-nav";
import { PublicDesktopHeader, PublicFooter } from "@/components/layout/public-header";
import { getPublicBookingPageData } from "@/lib/public-page";
import { getTenantBySlug } from "@/lib/tenant";
import { getAdminSession } from "@/lib/session";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();
  return {
    title: `${tenant.name} — Agendamento`,
    description: tenant.tagline,
  };
}

export default async function TenantBookingPage({ params }: Params) {
  const { slug } = await params;
  const data = await getPublicBookingPageData(slug);
  const isAdmin = Boolean(await getAdminSession());
  const publicTenant = { ...data.tenant, isAdmin };

  return (
    <div className="min-h-dvh bg-wallpaper">
      <PublicDesktopHeader tenant={publicTenant} />
      <main className="bottom-nav-space lg:pb-0">
        <BookingExperience data={data} />
      </main>
      <PublicFooter tenant={publicTenant} />
      <PublicBottomNav basePath={`/b/${data.tenant.slug}`} />
    </div>
  );
}
