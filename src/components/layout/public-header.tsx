import Link from "next/link";
import { Camera, LockKeyhole, UserRound } from "lucide-react";
import { StoreLogo } from "@/components/brand/store-logo";
import DirectionalMenu, { type DirectionalMenuItem } from "@/components/ui/directional-menu";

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

  const items: DirectionalMenuItem[] = [
    { label: "Início", href: basePath },
    { label: "Galeria", href: `${basePath}/galeria` },
    { label: "Horários", href: `${basePath}/contato` },
    { label: "Contatos", href: `${basePath}/contato` },
  ];

  const logo = (
    <Link href={basePath} className="flex items-center gap-3" aria-label={`Página inicial de ${tenant.name}`}>
      <StoreLogo
        name={tenant.name}
        logoUrl={tenant.logoUrl}
        primaryColor={tenant.primaryColor}
        secondaryColor={tenant.secondaryColor}
        softColor={tenant.softColor}
        size="sm"
      />
      <span className="font-display text-lg font-semibold tracking-tight text-ink">{tenant.name}</span>
    </Link>
  );

  const actions = (
    <Link
      href="/admin"
      aria-label="Entrar"
      title="Entrar"
      className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-muted transition hover:border-brand/30 hover:bg-brand-soft hover:text-brand"
    >
      <UserRound className="h-[18px] w-[18px]" />
    </Link>
  );

  return (
    <div className="hidden lg:block">
      <DirectionalMenu
        items={items}
        logo={logo}
        actions={actions}
        activeColor={tenant.primaryColor}
        inactiveColor="#6b7280"
        panelGap={16}
        className="border-line/80 bg-white/90 backdrop-blur-xl"
      />
    </div>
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
        <p className="text-xs text-zinc-400">Agenda Studio © {new Date().getFullYear()}</p>
      </div>
    </footer>
  );
}
