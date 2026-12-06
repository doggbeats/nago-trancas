"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";
import { CalendarCheck2 } from "lucide-react";
import {
  LAST_BOOKING_COOKIE,
  LAST_BOOKING_EVENT,
  LAST_BOOKING_STORAGE_KEY,
} from "@/lib/last-booking";

function readCookie(name: string): string | null {
  const prefix = `${name}=`;
  const entry = document.cookie
    .split(";")
    .map((item) => item.trim())
    .find((item) => item.startsWith(prefix));

  if (!entry) return null;
  return decodeURIComponent(entry.slice(prefix.length)) || null;
}

function getSavedCode(): string | null {
  try {
    const stored = window.localStorage.getItem(LAST_BOOKING_STORAGE_KEY);
    if (stored) return stored;
  } catch {
    // storage bloqueado; usa o cookie como alternativa
  }

  return readCookie(LAST_BOOKING_COOKIE);
}

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(LAST_BOOKING_EVENT, callback);

  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(LAST_BOOKING_EVENT, callback);
  };
}

/**
 * Atalho flutuante para o último agendamento salvo neste dispositivo.
 * Permite consultar o atendimento sem estar logado, mesmo após sair da página.
 */
export function MyBookingLink() {
  const pathname = usePathname();
  const code = useSyncExternalStore(subscribe, getSavedCode, () => null);

  if (!code) return null;
  if (pathname.startsWith("/admin") || pathname.startsWith("/agendamento/")) {
    return null;
  }

  return (
    <Link
      href={`/agendamento/${code}`}
      className="fixed bottom-[calc(5rem_+_var(--safe-bottom))] right-4 z-30 inline-flex items-center gap-2 rounded-full border border-line bg-white/95 px-4 py-2.5 text-[12px] font-semibold text-ink shadow-float backdrop-blur transition hover:bg-white lg:bottom-6 lg:right-6"
    >
      <CalendarCheck2 className="h-4 w-4 text-brand" />
      Meu agendamento
    </Link>
  );
}
