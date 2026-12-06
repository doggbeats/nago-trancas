import Link from "next/link";
import { ArrowLeft, CalendarX2, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas px-4 py-16">
      <div className="w-full max-w-md text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-brand-soft text-brand">
          <CalendarX2 className="h-7 w-7" />
        </div>
        <p className="mt-5 text-[11px] font-bold uppercase tracking-[0.2em] text-muted">
          Erro 404
        </p>
        <h1 className="mt-1 font-display text-3xl font-semibold leading-tight">
          Esta página não existe.
        </h1>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          O endereço pode ter mudado ou o estabelecimento não está mais disponível. Volte para a
          página de agendamento para escolher um horário.
        </p>

        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          <Link href="/" className="btn-brand">
            <Home className="h-4 w-4" />
            Ir para o início
          </Link>
          <Link href="/minha-conta" className="btn-secondary">
            <ArrowLeft className="h-4 w-4" />
            Meus horários
          </Link>
        </div>
      </div>
    </div>
  );
}
