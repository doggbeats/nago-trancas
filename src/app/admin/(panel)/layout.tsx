import { AdminShell } from "@/components/admin/admin-shell";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const { user, establishment } = await requireAdmin();

  return (
    <AdminShell
      user={{ name: user.name, email: user.email, role: user.role }}
      tenant={{
        name: establishment.name,
        slug: establishment.slug,
        logoUrl: establishment.logoUrl,
        primaryColor: establishment.primaryColor,
        secondaryColor: establishment.secondaryColor,
        softColor: establishment.softColor,
        plan: establishment.plan,
        planStatus: establishment.planStatus,
      }}
    >
      {children}
    </AdminShell>
  );
}
