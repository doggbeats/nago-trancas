"use client";

import { useActionState, type ReactNode } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import type { FormActionState } from "@/app/actions/customer";
import { cn } from "@/lib/utils";

export type AdminFormAction = (
  state: FormActionState,
  formData: FormData,
) => Promise<FormActionState>;

type ActionFormProps = {
  action: AdminFormAction;
  children?: ReactNode;
  submitLabel: string;
  className?: string;
  buttonClassName?: string;
  pendingLabel?: string;
};

/** Formulário com feedback padronizado para as server actions do painel. */
export function ActionForm({
  action,
  children,
  submitLabel,
  className,
  buttonClassName,
  pendingLabel = "Salvando…",
}: ActionFormProps) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form action={formAction} className={className}>
      {children}

      {state.error ? (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-rose-50 px-3.5 py-2.5 text-[12px] font-medium text-rose-700"
        >
          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {state.error}
        </p>
      ) : null}

      {state.ok && state.message ? (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-emerald-50 px-3.5 py-2.5 text-[12px] font-medium text-emerald-700">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          {state.message}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={pending}
        className={cn("btn-brand mt-4 w-full", buttonClassName)}
      >
        {pending ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {pendingLabel}
          </>
        ) : (
          submitLabel
        )}
      </button>
    </form>
  );
}

type MiniActionFormProps = {
  action: AdminFormAction;
  fields: Record<string, string | number>;
  label: string;
  icon?: ReactNode;
  tone?: "neutral" | "brand" | "danger" | "success";
  className?: string;
  confirmMessage?: string;
};

const toneClasses = {
  neutral:
    "border-line bg-white text-ink hover:border-zinc-300 hover:bg-zinc-50",
  brand: "border-transparent bg-brand-soft text-brand hover:bg-brand/15",
  danger: "border-transparent bg-rose-50 text-rose-700 hover:bg-rose-100",
  success: "border-transparent bg-emerald-50 text-emerald-700 hover:bg-emerald-100",
};

/** Formulário compacto para ações rápidas em listas (ativar, cancelar, aprovar). */
export function MiniActionForm({
  action,
  fields,
  label,
  icon,
  tone = "neutral",
  className,
  confirmMessage,
}: MiniActionFormProps) {
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <form
      action={formAction}
      className={cn("inline-flex flex-col", className)}
      onSubmit={(event) => {
        if (confirmMessage && !window.confirm(confirmMessage)) {
          event.preventDefault();
        }
      }}
    >
      {Object.entries(fields).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={String(value)} />
      ))}
      <button
        type="submit"
        disabled={pending}
        className={cn(
          "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border px-3 text-[12px] font-semibold transition disabled:opacity-60",
          toneClasses[tone],
        )}
      >
        {pending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : icon}
        {label}
      </button>
      {state.error ? (
        <span className="mt-1 max-w-44 text-[10px] leading-tight text-rose-600">{state.error}</span>
      ) : null}
      {state.ok ? (
        <span className="mt-1 max-w-44 text-[10px] leading-tight text-emerald-600">
          {state.message}
        </span>
      ) : null}
    </form>
  );
}
