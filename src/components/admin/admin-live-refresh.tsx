"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const POLL_INTERVAL = 6_000;

type LiveResponse = { signature?: string };

/**
 * Mantém a visão geral atualizada em tempo real. Consulta uma assinatura leve
 * da agenda e, quando algo muda, pede ao servidor para re-renderizar a página.
 */
export function AdminLiveRefresh({ initialSignature }: { initialSignature: string }) {
  const router = useRouter();
  const signatureRef = useRef(initialSignature);
  const [online, setOnline] = useState(true);

  useEffect(() => {
    let active = true;

    async function poll() {
      if (document.visibilityState === "hidden") return;

      try {
        const response = await fetch("/api/admin/live", { cache: "no-store" });
        if (!active) return;

        if (!response.ok) {
          setOnline(false);
          return;
        }

        const data = (await response.json()) as LiveResponse;
        if (!active) return;

        setOnline(true);
        if (data.signature && data.signature !== signatureRef.current) {
          signatureRef.current = data.signature;
          router.refresh();
        }
      } catch {
        if (active) setOnline(false);
      }
    }

    const timer = window.setInterval(poll, POLL_INTERVAL);

    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [router]);

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide ${
        online ? "bg-emerald-50 text-emerald-700" : "bg-zinc-100 text-zinc-500"
      }`}
      title={online ? "Atualizando automaticamente" : "Sem conexão com o servidor"}
    >
      <span className="relative flex h-2 w-2">
        {online ? (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        ) : null}
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${
            online ? "bg-emerald-500" : "bg-zinc-400"
          }`}
        />
      </span>
      {online ? "Ao vivo" : "Offline"}
    </span>
  );
}
