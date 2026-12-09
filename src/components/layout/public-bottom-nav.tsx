"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarPlus, Home, Images, MessageCircle, UserRound } from "lucide-react";
import { cn } from "@/lib/utils";

type PublicBottomNavProps = {
  basePath: string;
};

export function PublicBottomNav({ basePath }: PublicBottomNavProps) {
  const pathname = usePathname();
  const items = [
    {
      label: "Início",
      href: basePath,
      icon: Home,
      active: pathname === basePath || pathname === "/",
    },
    {
      label: "Galeria",
      href: `${basePath}/galeria`,
      icon: Images,
      active: pathname === `${basePath}/galeria`,
    },
    {
      label: "Agendar",
      href: basePath,
      icon: CalendarPlus,
      active: false,
      featured: true,
    },
    {
      label: "Contatos",
      href: `${basePath}/contato`,
      icon: MessageCircle,
      active: pathname === `${basePath}/contato`,
    },
    {
      label: "Entrar",
      href: "/admin",
      icon: UserRound,
      active: pathname.startsWith("/admin"),
    },
  ];

  return (
    <nav
      aria-label="Navegação principal"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line/80 bg-white/96 backdrop-blur-xl lg:hidden"
      style={{ paddingBottom: "var(--safe-bottom)" }}
    >
      <ul
        className="mx-auto grid max-w-lg items-end px-2 pb-1.5 pt-1.5"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((item) => {
          const Icon = item.icon;
          const featured = "featured" in item && item.featured;

          if (featured) {
            return (
              <li key={item.label} className="flex justify-center px-1">
                <Link
                  href={item.href}
                  aria-label={item.label}
                  className="-mt-5 flex w-full max-w-[76px] flex-col items-center justify-center gap-1 rounded-2xl bg-brand px-2 py-2.5 text-white shadow-[0_10px_24px_-10px_rgba(122,82,48,0.75)] ring-4 ring-white transition-transform duration-200 active:scale-95"
                >
                  <Icon className="h-[20px] w-[20px]" strokeWidth={2.1} />
                  <span className="whitespace-nowrap text-[clamp(10px,2.7vw,11px)] font-semibold leading-none tracking-[0.01em]">
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          }

          return (
            <li key={item.label}>
              <Link
                href={item.href}
                aria-label={item.label}
                aria-current={item.active ? "page" : undefined}
                className={cn(
                  "group mx-auto flex w-full max-w-[84px] flex-col items-center gap-1 rounded-2xl px-1 py-2 transition-colors duration-200",
                  item.active ? "text-brand" : "text-zinc-500 hover:text-ink",
                )}
              >
                <span
                  className={cn(
                    "relative grid h-9 w-12 place-items-center rounded-2xl transition-all duration-200",
                    item.active
                      ? "bg-brand-soft shadow-[inset_0_0_0_1px_rgba(122,82,48,0.10)]"
                      : "group-hover:bg-zinc-100",
                  )}
                >
                  <Icon
                    className={cn("h-[20px] w-[20px] transition-transform duration-200", item.active && "scale-[1.03]")}
                    strokeWidth={item.active ? 2.25 : 1.9}
                  />
                </span>
                <span
                  className={cn(
                    "whitespace-nowrap leading-none tracking-[0.01em] text-[clamp(10px,2.8vw,12px)]",
                    item.active ? "font-semibold" : "font-medium",
                  )}
                >
                  {item.label}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
