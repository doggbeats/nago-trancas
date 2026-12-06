"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock3, Home, Images, LayoutDashboard, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

type PublicBottomNavProps = {
  basePath: string;
};

export function PublicBottomNav({ basePath }: PublicBottomNavProps) {
  const pathname = usePathname();
  const items = [
    { label: "Início", href: basePath, icon: Home, active: pathname === basePath || pathname === "/" },
    { label: "Serviços", href: `${basePath}#servicos`, icon: Sparkles, active: false },
    ...(basePath.endsWith("/studio-aurora")
      ? [{ label: "Galeria", href: `${basePath}/galeria`, icon: Images, active: pathname === `${basePath}/galeria` }]
      : []),
    { label: "Horários", href: `${basePath}#horarios`, icon: Clock3, active: false },
    { label: "Painel de admin", href: "/admin", icon: LayoutDashboard, active: pathname.startsWith("/admin") },
  ];

  return (
    <nav aria-label="Navegação principal" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur-xl lg:hidden" style={{ paddingBottom: "var(--safe-bottom)" }}>
      <ul className="mx-auto grid max-w-lg px-2" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <li key={item.label}>
              <Link href={item.href} aria-label={item.label} title={item.label} className={cn("group flex h-[62px] flex-col items-center justify-center gap-1 rounded-2xl text-[10px] font-semibold tracking-wide transition-colors", item.active ? "text-brand" : "text-zinc-500 hover:text-ink")}>
                <span className={cn("grid h-8 w-11 place-items-center rounded-full transition-all duration-300", item.active ? "bg-brand-soft" : "group-hover:bg-zinc-100")}>
                  <Icon className={cn("h-[19px] w-[19px] transition-transform", item.active && "scale-105")} strokeWidth={item.active ? 2.4 : 2} />
                </span>
                {item.label === "Painel de admin" ? null : <span>{item.label}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
