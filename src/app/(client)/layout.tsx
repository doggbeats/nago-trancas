import { PublicBottomNav } from "@/components/layout/public-bottom-nav";
import { PublicDesktopHeader, PublicFooter } from "@/components/layout/public-header";
import { getAdminSession, getCurrentCustomer } from "@/lib/session";
import { getDefaultTenant, getTenantBySlug, toPublicTenant } from "@/lib/tenant";

export const dynamic = "force-dynamic";

export default async function ClientAreaLayout({ children }: { children: React.ReactNode }) {
  const customer = await getCurrentCustomer();
  const isAdmin = Boolean(await getAdminSession());
  const tenant = customer
    ? ((await getTenantBySlug(customer.establishment.slug)) ?? (await getDefaultTenant()))
    : await getDefaultTenant();
  if (!tenant) {
    return <div className="min-h-dvh bg-wallpaper">{children}</div>;
  }

  const publicTenant = { ...toPublicTenant(tenant), isAdmin };

  const basePath = `/b/${tenant.slug}`;

  return (
    <div className="min-h-dvh bg-wallpaper">
      <PublicDesktopHeader tenant={publicTenant} />
      <main className="bottom-nav-space lg:pb-0">{children}</main>
      <PublicFooter tenant={publicTenant} />
      <PublicBottomNav basePath={basePath} />
    </div>
  );
}
