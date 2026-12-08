"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  CalendarDays,
  Clock3,
  ExternalLink,
  Images,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Settings,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { logoutAdminAction } from "@/app/actions/auth";
import { StoreLogo } from "@/components/brand/store-logo";
import { cn, initials } from "@/lib/utils";

type AdminShellProps = {
  children: React.ReactNode;
  user: { name: string; email: string; role: string };
  tenant: {
    name: string;
    slug: string;
    logoUrl: string | null;
    primaryColor: string;
    secondaryColor: string;
    softColor: string;
    plan: string;
    planStatus: string;
  };
};

const NAV_ITEMS = [
  { label: "Visão geral", href: "/admin", icon: LayoutDashboard, exact: true },
  { label: "Agenda", href: "/admin/agenda", icon: CalendarDays },
  { label: "Agendamentos", href: "/admin/agendamentos", icon: CalendarCheck2 },
  { label: "Serviços", href: "/admin/servicos", icon: Sparkles },
  { label: "Galeria", href: "/admin/galeria", icon: Images },
  { label: "Horários", href: "/admin/horarios", icon: Clock3 },
  { label: "Clientes", href: "/admin/clientes", icon: Users },
  { label: "Notificações", href: "/admin/notificacoes", icon: MessageCircle },
  { label: "Configurações", href: "/admin/config", icon: Settings },
];

const PLAN_LABELS: Record<string, string> = {
  STARTER: "Starter",
  PRO: "Pro",
  SCALE: "Scale",
};

const PLAN_STATUS_LABELS: Record<string, string> = {
  TRIAL: "Teste",
  ACTIVE: "Ativo",
  PAST_DUE: "Pagamento pendente",
  CANCELED: "Cancelado",
};

const TITLES: Record<string, { title: string; subtitle: string }> = {
  "/admin": { title: "Visão geral", subtitle: "O pulso do seu negócio hoje." },
  "/admin/agenda": { title: "Agenda", subtitle: "Organize o dia, a semana e o mês." },
  "/admin/agendamentos": {
    title: "Agendamentos",
    subtitle: "Todos os horários e status em um só lugar.",
  },
  "/admin/servicos": { title: "Serviços", subtitle: "Duração, preço e disponibilidade." },
  "/admin/galeria": {
    title: "Galeria",
    subtitle: "Modelos de trança e fotos exibidas ao público.",
  },
  "/admin/horarios": {
    title: "Horários e regras",
    subtitle: "Funcionamento, intervalos e bloqueios.",
  },
  "/admin/clientes": { title: "Clientes", subtitle: "Histórico e contatos da sua base." },
  "/admin/notificacoes": {
    title: "Notificações",
    subtitle: "Avisos por WhatsApp e registros de envio.",
  },
  "/admin/config": { title: "Configurações", subtitle: "Identidade, contato e plano." },
};

export function AdminShell({ children, user, tenant }: AdminShellProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const pageTitle =
    TITLES[pathname] ??
    TITLES[
      Object.keys(TITLES)
        .filter((path) => path !== "/admin" && pathname.startsWith(path))
        .sort((a, b) => b.length - a.length)[0] ?? "/admin"
    ];

  useEffect(() => {
    if (!menuOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [menuOpen]);

  return (
    <div className="min-h-dvh bg-canvas">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] flex-col border-r border-line bg-white lg:flex">
        <SidebarContent pathname={pathname} tenant={tenant} user={user} />
      </aside>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Fechar menu"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-ink/45 backdrop-blur-[2px] animate-fade-in"
          />
          <aside className="absolute inset-y-0 left-0 flex w-[288px] max-w-[86vw] flex-col bg-white shadow-float animate-fade-in">
            <div className="absolute right-3 top-3 z-10">
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Fechar menu"
                className="grid h-9 w-9 place-items-center rounded-full bg-zinc-100 text-zinc-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <SidebarContent
              pathname={pathname}
              tenant={tenant}
              user={user}
              onNavigate={() => setMenuOpen(false)}
            />
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur-xl">
          <div className="flex h-[68px] items-center gap-3 px-4 sm:px-6">
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Abrir menu"
              className="grid h-10 w-10 place-items-center rounded-xl border border-line bg-white text-ink lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1">
              <h1 className="truncate font-display text-lg font-semibold leading-tight sm:text-xl">
                {pageTitle.title}
              </h1>
              <p className="hidden truncate text-[11.5px] text-muted sm:block">{pageTitle.subtitle}</p>
            </div>

            <Link
              href={`/b/${tenant.slug}`}
              target="_blank"
              rel="noreferrer"
              className="hidden h-9 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[12px] font-semibold text-muted transition hover:text-ink sm:inline-flex"
            >
              Ver página
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>

            <div className="flex items-center gap-2.5 rounded-2xl border border-line bg-white py-1.5 pl-1.5 pr-3">
              <span
                className="grid h-8 w-8 place-items-center rounded-xl text-[11px] font-bold text-white"
                style={{
                  background: `linear-gradient(135deg, ${tenant.primaryColor}, ${tenant.secondaryColor})`,
                }}
              >
                {initials(user.name)}
              </span>
              <div className="hidden min-w-0 sm:block">
                <p className="max-w-32 truncate text-[12px] font-bold leading-tight">{user.name}</p>
                <p className="text-[10px] text-muted">{tenant.name}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl px-4 pb-16 pt-5 sm:px-6 sm:pt-7">{children}</main>
      </div>
    </div>
  );
}

function SidebarContent({
  pathname,
  tenant,
  user,
  onNavigate,
}: {
  pathname: string;
  tenant: AdminShellProps["tenant"];
  user: AdminShellProps["user"];
  onNavigate?: () => void;
}) {
  return (
    <>
      <div className="flex items-center gap-3 border-b border-line px-5 py-5">
        <StoreLogo
          name={tenant.name}
          logoUrl={tenant.logoUrl}
          primaryColor={tenant.primaryColor}
          secondaryColor={tenant.secondaryColor}
          softColor={tenant.softColor}
          size="sm"
        />
        <div className="min-w-0">
          <p className="truncate font-display text-[15px] font-semibold leading-tight">
            {tenant.name}
          </p>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
            Painel do estabelecimento
          </p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-400">
          Gestão
        </p>
        <ul className="grid gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = item.exact
              ? pathname === item.href
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={onNavigate}
                  className={cn(
                    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition",
                    active
                      ? "bg-brand-soft text-brand"
                      : "text-muted hover:bg-zinc-50 hover:text-ink",
                  )}
                >
                  <Icon className="h-[17px] w-[17px]" strokeWidth={active ? 2.4 : 2} />
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="border-t border-line p-3">
        <div className="rounded-2xl bg-canvas p-3">
          <div className="flex items-center justify-between gap-2">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-muted">Plano</p>
            <span className="rounded-full bg-white px-2 py-0.5 text-[9px] font-bold uppercase text-brand ring-1 ring-line">
              {PLAN_STATUS_LABELS[tenant.planStatus] ?? tenant.planStatus}
            </span>
          </div>
          <p className="mt-1 font-display text-lg font-semibold">
            {PLAN_LABELS[tenant.plan] ?? tenant.plan}
          </p>
          <Link
            href="/admin/config#plano"
            onClick={onNavigate}
            className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-brand"
          >
            Detalhes do plano
          </Link>
        </div>

        <div className="mt-3 flex items-center gap-2.5 px-1">
          <span
            className="grid h-9 w-9 place-items-center rounded-xl text-[11px] font-bold text-white"
            style={{
              background: `linear-gradient(135deg, ${tenant.primaryColor}, ${tenant.secondaryColor})`,
            }}
          >
            {initials(user.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[12px] font-bold leading-tight">{user.name}</p>
            <p className="truncate text-[10px] text-muted">{user.email}</p>
          </div>
        </div>

        <form action={logoutAdminAction} className="mt-2">
          <button
            type="submit"
            className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-[12px] font-semibold text-muted transition hover:bg-zinc-100 hover:text-ink"
          >
            <LogOut className="h-4 w-4" />
            Sair do painel
          </button>
        </form>
      </div>
    </>
  );
}

export function AdminPageHeader({
  title,
  subtitle,
  action,
}: {
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h2 className="font-display text-2xl font-semibold leading-tight sm:text-3xl">{title}</h2>
        {subtitle ? <p className="mt-1 text-[12.5px] text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}
