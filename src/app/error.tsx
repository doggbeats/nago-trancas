"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4 py-16">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-rose-50 text-rose-600">
          <AlertTriangle className="h-7 w-7" />
        </div>
        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.2em] text-muted">
          Algo deu errado
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold leading-tight">
          Não foi possível carregar esta página.
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          Pode ter sido uma falha temporária de conexão. Tente novamente. Se o problema continuar,
          fale com o estabelecimento.
        </p>

        {error.digest ? (
          <p className="mt-3 font-mono text-[10px] text-zinc-400">Ref. {error.digest}</p>
        ) : null}

        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <button type="button" onClick={reset} className="btn-brand">
            <RotateCcw className="h-4 w-4" />
            Tentar novamente
          </button>
          <Link href="/" className="btn-secondary">
            <Home className="h-4 w-4" />
            Ir para o início
          </Link>
        </div>
      </div>
    </div>
  );
}
