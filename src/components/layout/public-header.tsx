import Link from "next/link";
import { Camera, Clock3, Home, Images, LayoutDashboard, LockKeyhole, Sparkles } from "lucide-react";
import { StoreLogo } from "@/components/brand/store-logo";

type PublicDesktopHeaderProps = {
  tenant: {
    name: string;
    slug: string;
    logoUrl: string | null;
    primaryColor: string;
    secondaryColor: string;
    softColor: string;
    instagram?: string | null;
    isAdmin?: boolean;
  };
};

export function PublicDesktopHeader({ tenant }: PublicDesktopHeaderProps) {
  const basePath = `/b/${tenant.slug}`;

  return (
    <header className="sticky top-0 z-30 hidden border-b border-line/80 bg-white/85 backdrop-blur-xl lg:block">
      <div className="mx-auto flex h-[74px] max-w-6xl items-center gap-8 px-6">
        <Link href={basePath} className="flex items-center gap-3">
          <StoreLogo name={tenant.name} logoUrl={tenant.logoUrl} primaryColor={tenant.primaryColor} secondaryColor={tenant.secondaryColor} softColor={tenant.softColor} size="md" />
          <span className="font-display text-lg font-semibold tracking-tight">{tenant.name}</span>
        </Link>
        <nav aria-label="Navegação principal" className="ml-auto flex items-center gap-1 text-sm font-semibold text-muted">
          <Link href={basePath} className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 transition hover:bg-zinc-100 hover:text-ink"><Home className="h-4 w-4" />Início</Link>
          <Link href={`${basePath}#servicos`} className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 transition hover:bg-zinc-100 hover:text-ink"><Sparkles className="h-4 w-4" />Serviços</Link>
          {tenant.slug === "studio-aurora" ? <Link href={`${basePath}/galeria`} className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 transition hover:bg-zinc-100 hover:text-ink"><Images className="h-4 w-4" />Galeria</Link> : null}
          <Link href={`${basePath}#horarios`} className="inline-flex items-center gap-2 rounded-xl px-3.5 py-2 transition hover:bg-zinc-100 hover:text-ink"><Clock3 className="h-4 w-4" />Horários</Link>
          <Link href="/admin" aria-label="Painel de admin" title="Painel de admin" className="grid h-10 w-10 place-items-center rounded-xl transition hover:bg-zinc-100 hover:text-ink"><LayoutDashboard className="h-5 w-5" /></Link>
        </nav>
      </div>
    </header>
  );
}

export function PublicFooter({ tenant }: PublicDesktopHeaderProps) {
  return (
    <footer className="mx-auto w-full max-w-6xl px-5 pb-28 pt-8 lg:px-6 lg:pb-12">
      <div className="flex flex-col gap-5 border-t border-line pt-7 text-sm text-muted sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Link href="/privacidade" className="transition hover:text-ink">Privacidade e LGPD</Link>
          <Link href="/admin/login" className="inline-flex items-center gap-1.5 transition hover:text-ink"><LockKeyhole className="h-3.5 w-3.5" />Área do estabelecimento</Link>
          {tenant.instagram ? <a href={`https://instagram.com/${tenant.instagram.replace("@", "")}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 transition hover:text-ink"><Camera className="h-3.5 w-3.5" />{tenant.instagram}</a> : null}
        </div>
        <p className="text-xs text-zinc-400">Agenda Studio · {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}
