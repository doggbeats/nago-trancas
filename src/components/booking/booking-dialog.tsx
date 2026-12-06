"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  Clock3,
  Loader2,
  MapPin,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import type { AvailabilitySlot } from "@/lib/availability";
import type { PublicTenantData } from "@/lib/tenant";
import {
  formatDateWithWeekday,
  formatDuration,
  formatMinutes,
} from "@/lib/time";
import { formatCurrency, formatPhone, normalizePhone } from "@/lib/utils";

type BookingDialogProps = {
  open: boolean;
  onClose: () => void;
  onConflict: () => void;
  tenant: PublicTenantData;
  serviceId: string;
  serviceName: string;
  serviceDuration: number;
  servicePrice: number | null;
  dateKey: string;
  slot: AvailabilitySlot;
};

export function BookingDialog({
  open,
  onClose,
  onConflict,
  tenant,
  serviceId,
  serviceName,
  serviceDuration,
  servicePrice,
  dateKey,
  slot,
}: BookingDialogProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (name.trim().length < 3) {
      setError("Informe seu nome completo.");
      return;
    }
    if (normalizePhone(phone).length < 10) {
      setError("Informe um WhatsApp válido com DDD.");
      return;
    }
    if (!consent) {
      setError("É necessário aceitar a política de privacidade.");
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: tenant.slug,
          serviceId,
          date: dateKey,
          startMinutes: slot.startMinutes,
          name: name.trim(),
          phone,
          email,
          notes,
          consent: true,
        }),
      });

      const payload = (await response.json().catch(() => null)) as
        | { code?: string; error?: string }
        | null;

      if (!response.ok) {
        setError(payload?.error ?? "Não foi possível concluir o agendamento.");
        if (response.status === 409) onConflict();
        setSubmitting(false);
        return;
      }

      if (!payload?.code) {
        setError("Resposta inesperada do servidor. Tente novamente.");
        setSubmitting(false);
        return;
      }

      router.push(`/agendamento/${payload.code}?novo=1`);
    } catch {
      setError("Falha de conexão. Verifique sua internet e tente novamente.");
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-dialog-title"
    >
      <button
        type="button"
        aria-label="Fechar"
        onClick={onClose}
        className="absolute inset-0 bg-ink/45 backdrop-blur-[3px] animate-fade-in"
      />

      <div className="relative flex max-h-[94dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[28px] bg-white shadow-float animate-slide-up sm:max-h-[90vh] sm:rounded-[28px]">
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 pb-4 pt-5 sm:px-7">
          <div>
            <p className="section-label">Confirmação</p>
            <h2 id="booking-dialog-title" className="mt-1 font-display text-2xl font-semibold">
              Finalize seu agendamento
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="grid h-9 w-9 place-items-center rounded-full bg-zinc-100 text-zinc-600 transition hover:bg-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-5 pb-5 sm:px-7 sm:pb-7">
          <div
            className="mt-4 rounded-2xl border border-brand/10 p-4"
            style={{ backgroundColor: tenant.softColor }}
          >
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-brand">
              Resumo do agendamento
            </p>
            <div className="flex items-start gap-3">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-brand shadow-sm">
                <Sparkles className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-ink">{serviceName}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] font-medium text-muted">
                  <span className="inline-flex items-center gap-1">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {formatDateWithWeekday(dateKey)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock3 className="h-3.5 w-3.5" />
                    {formatMinutes(slot.startMinutes)} · {formatDuration(serviceDuration)}
                  </span>
                </div>
                <div className="mt-2 flex items-center justify-between text-[12px]">
                  <span className="text-muted">{tenant.name}</span>
                  <span className="font-bold text-ink">
                    {servicePrice ? formatCurrency(servicePrice) : "A combinar"}
                  </span>
                </div>
                {tenant.address ? (
                  <p className="mt-1.5 flex items-start gap-1 text-[11px] text-muted">
                    <MapPin className="mt-0.5 h-3 w-3 shrink-0" />
                    {tenant.address}
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <div className="mt-5 grid gap-4">
            <div>
              <label htmlFor="booking-name" className="label">
                Nome completo
              </label>
              <input
                id="booking-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="field"
                placeholder="Como podemos te chamar?"
                autoComplete="name"
                maxLength={120}
                required
              />
            </div>

            <div>
              <label htmlFor="booking-phone" className="label">
                WhatsApp
              </label>
              <input
                id="booking-phone"
                value={phone}
                onChange={(event) => setPhone(formatPhone(event.target.value))}
                className="field"
                placeholder="(11) 99999-9999"
                inputMode="tel"
                autoComplete="tel"
                required
              />
              <p className="mt-1 text-[11px] text-muted">Usamos este número para lembretes do horário.</p>
            </div>

            <div>
              <label htmlFor="booking-email" className="label">
                E-mail <span className="font-normal text-muted">(opcional)</span>
              </label>
              <input
                id="booking-email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="field"
                placeholder="voce@email.com"
                type="email"
                autoComplete="email"
                maxLength={160}
              />
            </div>

            <div>
              <label htmlFor="booking-notes" className="label">
                Observações <span className="font-normal text-muted">(opcional)</span>
              </label>
              <textarea
                id="booking-notes"
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                className="field-area"
                placeholder="Alguma preferência ou informação importante?"
                maxLength={500}
              />
            </div>
          </div>

          {tenant.address ? (
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-zinc-50 px-3 py-2.5 text-[11px] text-muted">
              <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {tenant.address}
            </p>
          ) : null}

          <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white p-3.5">
            <input
              type="checkbox"
              checked={consent}
              onChange={(event) => setConsent(event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-zinc-300 accent-brand"
            />
            <span className="text-[12px] leading-relaxed text-muted">
              Concordo com o uso dos meus dados para gerenciar este agendamento, conforme a{" "}
              <a
                href="/privacidade"
                target="_blank"
                rel="noreferrer"
                className="font-semibold text-brand underline-offset-2 hover:underline"
              >
                política de privacidade
              </a>
              .
            </span>
          </label>

          {error ? (
            <p role="alert" className="mt-4 rounded-xl bg-rose-50 px-3.5 py-3 text-[12px] font-medium text-rose-700">
              {error}
            </p>
          ) : null}

          <button type="submit" disabled={submitting} className="btn-brand mt-5 w-full">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Confirmando…
              </>
            ) : (
              "Confirmar agendamento"
            )}
          </button>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-[10px] text-muted">
            <ShieldCheck className="h-3.5 w-3.5" />
            Conexão segura. Seus dados não são compartilhados.
          </p>
        </form>
      </div>
    </div>
  );
}
