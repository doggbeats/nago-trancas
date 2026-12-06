"use client";

import { useActionState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Save } from "lucide-react";
import { updateProfileAction, type FormActionState } from "@/app/actions/customer";
import { formatPhone } from "@/lib/utils";

const initialState: FormActionState = {};

export function ProfileForm({
  name,
  email,
  phone,
}: {
  name: string;
  email: string;
  phone: string;
}) {
  const [state, formAction, pending] = useActionState(updateProfileAction, initialState);

  return (
    <form action={formAction} className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="profile-name" className="label">
            Nome completo
          </label>
          <input
            id="profile-name"
            name="name"
            defaultValue={name}
            className="field"
            autoComplete="name"
            maxLength={120}
            required
          />
        </div>
        <div>
          <label htmlFor="profile-phone" className="label">
            WhatsApp
          </label>
          <input
            id="profile-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            defaultValue={formatPhone(phone)}
            className="field"
            autoComplete="tel-national"
            placeholder="(11) 99999-9999"
            required
          />
          <p className="mt-1 text-[10.5px] text-muted">
            Usado para acessar seus agendamentos.
          </p>
        </div>
        <div>
          <label htmlFor="profile-email" className="label">
            E-mail <span className="font-normal text-muted">(opcional)</span>
          </label>
          <input
            id="profile-email"
            name="email"
            type="email"
            defaultValue={email}
            className="field"
            autoComplete="email"
            placeholder="voce@email.com"
            maxLength={160}
          />
        </div>
      </div>

      {state.error ? (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-[12px] font-medium text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {state.error}
        </p>
      ) : null}

      {state.ok && state.message ? (
        <p className="flex items-start gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-[12px] font-medium text-emerald-700">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {state.message}
        </p>
      ) : null}

      <button type="submit" disabled={pending} className="btn-brand w-full sm:w-auto">
        {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
        {pending ? "Salvando…" : "Salvar alterações"}
      </button>
    </form>
  );
}
