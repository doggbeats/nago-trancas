"use client";

import { useActionState } from "react";
import { ArrowRight, KeyRound, Loader2, LockKeyhole, Phone } from "lucide-react";
import { customerAccessAction, type AuthActionState } from "@/app/actions/auth";
import { formatPhone } from "@/lib/utils";

const initialState: AuthActionState = {};

type ClientAccessFormProps = {
  demoHint?: { phone: string; code: string } | null;
  defaultCode?: string | null;
};

export function ClientAccessForm({ demoHint, defaultCode }: ClientAccessFormProps) {
  const [state, formAction, pending] = useActionState(customerAccessAction, initialState);

  return (
    <form action={formAction} className="card p-5 sm:p-7">
      <div className="flex items-center gap-3">
        <span className="grid h-11 w-11 place-items-center rounded-full bg-brand-soft text-brand">
          <LockKeyhole className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-display text-xl font-semibold">Acessar meus horários</h2>
          <p className="text-[12px] text-muted">Use o WhatsApp e o código da reserva.</p>
        </div>
      </div>

      <div className="mt-5 grid gap-4">
        <div>
          <label htmlFor="access-phone" className="label">
            WhatsApp
          </label>
          <div className="relative">
            <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              id="access-phone"
              name="phone"
              className="field pl-10"
              placeholder="(11) 98888-7777"
              inputMode="tel"
              autoComplete="tel"
              required
            />
          </div>
        </div>

        <div>
          <label htmlFor="access-code" className="label">
            Código do agendamento
          </label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              id="access-code"
              name="code"
              className="field pl-10 font-mono uppercase tracking-[0.12em]"
              placeholder="Ex.: AURORA01"
              autoCapitalize="characters"
              autoComplete="one-time-code"
              maxLength={20}
              defaultValue={defaultCode ?? ""}
              required
            />
          </div>
          <p className="mt-1.5 text-[11px] text-muted">
            O código aparece na tela de confirmação do agendamento.
          </p>
        </div>
      </div>

      {state.error ? (
        <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3.5 py-3 text-[12px] font-medium text-rose-700">
          {state.error}
        </p>
      ) : null}

      <button type="submit" disabled={pending} className="btn-brand mt-5 w-full">
        {pending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Verificando…
          </>
        ) : (
          <>
            Entrar na minha agenda
            <ArrowRight className="h-4 w-4" />
          </>
        )}
      </button>

      {demoHint ? (
        <div className="mt-4 rounded-xl border border-dashed border-brand/25 bg-brand-soft/60 px-3.5 py-3 text-[11px] leading-relaxed text-brand-dark">
          <p className="font-bold">Acesso de demonstração</p>
          <p className="mt-0.5">
            WhatsApp <strong>{formatPhone(demoHint.phone)}</strong> · código{" "}
            <strong className="font-mono">{demoHint.code}</strong>
          </p>
        </div>
      ) : null}
    </form>
  );
}
