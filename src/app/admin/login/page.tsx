import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { prisma } from "@/lib/db";
import { getAdminSession } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Login admin",
  description: "Login administrativo do estabelecimento.",
};

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session?.role === "OWNER") {
    const activeOwner = await prisma.user.findFirst({
      where: {
        id: session.userId,
        establishmentId: session.establishmentId,
        role: "OWNER",
        active: true,
      },
      select: { id: true },
    });
    if (activeOwner) redirect("/admin");
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-8">
      <section className="card w-full max-w-md p-6 sm:p-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Voltar ao agendamento
        </Link>
        <h1 className="mt-4 font-display text-2xl font-semibold">Login admin</h1>
        <p className="mt-1 text-sm text-muted">Acesso restrito somente ao Administrador.</p>
        <div className="mt-6">
          <AdminLoginForm />
        </div>
      </section>
    </main>
  );
}
