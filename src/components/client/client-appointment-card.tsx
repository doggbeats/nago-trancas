"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Download,
  Loader2,
  MessageCircle,
  RotateCcw,
  X,
} from "lucide-react";
import { useActionState } from "react";
import {
  cancelMyAppointmentAction,
  requestRescheduleAction,
  type FormActionState,
} from "@/app/actions/customer";
import {
  formatDateWithWeekday,
  formatDuration,
  minutesToTime,
} from "@/lib/time";
import {
  formatCurrency,
  STATUS_LABELS,
  STATUS_TONES,
  whatsappNumber,
  type AppointmentStatusValue,
} from "@/lib/utils";

export type ClientAppointmentView = {
  id: string;
  code: string;
  dateKey: string;
  startMinutes: number;
  endMinutes: number;
  status: AppointmentStatusValue;
  priceCents: number | null;
  serviceName: string;
  serviceDuration: number;
  establishmentName: string;
  establishmentWhatsapp: string | null;
  cancellationWindowHours: number;
  canCancel: boolean;
  pendingRequest: {
    requestedDateKey: string;
    requestedStartMinutes: number;
  } | null;
  isUpcoming: boolean;
};

const initialActionState: FormActionState = {};

export function ClientAppointmentCard({
  appointment,
  compact = false,
}: {
  appointment: ClientAppointmentView;
  compact?: boolean;
}) {
  const [dialog, setDialog] = useState<"cancel" | "reschedule" | null>(null);
  const [cancelState, cancelAction, cancelPending] = useActionState(
    async (prevState: FormActionState, formData: FormData) => {
      const result = await cancelMyAppointmentAction(prevState, formData);
      if (result.ok) setDialog(null);
      return result;
    },
    initialActionState,
  );
  const [rescheduleState, rescheduleAction, reschedulePending] = useActionState(
    async (prevState: FormActionState, formData: FormData) => {
      const result = await requestRescheduleAction(prevState, formData);
      if (result.ok) setDialog(null);
      return result;
    },
    initialActionState,
  );

  const active = appointment.status === "PENDING" || appointment.status === "CONFIRMED";

  const whatsappText = encodeURIComponent(
    `Olá! Gostaria de falar sobre meu agendamento de ${appointment.serviceName} em ${formatDateWithWeekday(
      appointment.dateKey,
    )} às ${minutesToTime(appointment.startMinutes)}. Código: ${appointment.code}.`,
  );

  return (
    <article className={`card overflow-hidden ${compact ? "" : "sm:flex sm:items-stretch"}`}>
      <div className="flex-1 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className={`badge ${STATUS_TONES[appointment.status]}`}>
                {STATUS_LABELS[appointment.status]}
              </span>
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider text-zinc-500">
                {appointment.code}
              </span>
            </div>
            <h3 className="mt-2 text-[15px] font-bold leading-snug text-ink">
              {appointment.serviceName}
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-muted">
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3.5 w-3.5 text-brand" />
                {formatDateWithWeekday(appointment.dateKey)}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock3 className="h-3.5 w-3.5 text-brand" />
                {minutesToTime(appointment.startMinutes)} — {minutesToTime(appointment.endMinutes)}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-muted">
              <span>{formatDuration(appointment.serviceDuration)}</span>
              <span className="h-1 w-1 rounded-full bg-zinc-300" />
              <span>{appointment.establishmentName}</span>
              {appointment.priceCents ? (
                <>
                  <span className="h-1 w-1 rounded-full bg-zinc-300" />
                  <span className="font-semibold text-ink">{formatCurrency(appointment.priceCents)}</span>
                </>
              ) : null}
            </div>
          </div>
        </div>

        {appointment.pendingRequest ? (
          <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-[11px] text-amber-800">
            <RotateCcw className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <p>
              Reagendamento solicitado para{" "}
              <strong>
                {formatDateWithWeekday(appointment.pendingRequest.requestedDateKey)} às{" "}
                {minutesToTime(appointment.pendingRequest.requestedStartMinutes)}
              </strong>
              . Aguardando confirmação do estabelecimento.
            </p>
          </div>
        ) : null}

        {cancelState.ok || rescheduleState.ok ? (
          <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-700">
            <Check className="h-3.5 w-3.5" />
            {cancelState.message ?? rescheduleState.message}
          </p>
        ) : null}
        {cancelState.error || rescheduleState.error ? (
          <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
            {cancelState.error ?? rescheduleState.error}
          </p>
        ) : null}

        {appointment.isUpcoming && active ? (
          <div className="mt-4 flex flex-wrap gap-2">
            {appointment.canCancel ? (
              <button
                type="button"
                onClick={() => setDialog("cancel")}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[12px] font-semibold text-ink transition hover:bg-zinc-50"
              >
                <X className="h-3.5 w-3.5" />
                Cancelar
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => setDialog("reschedule")}
              disabled={Boolean(appointment.pendingRequest)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[12px] font-semibold text-ink transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarClock className="h-3.5 w-3.5" />
              Solicitar reagendamento
            </button>
            {appointment.establishmentWhatsapp ? (
              <a
                href={`https://wa.me/${whatsappNumber(
                  appointment.establishmentWhatsapp,
                )}?text=${whatsappText}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[12px] font-semibold text-ink transition hover:bg-zinc-50"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>
            ) : null}
            <Link
              href={`/agendamento/${appointment.code}`}
              className="inline-flex h-9 items-center gap-1 rounded-xl px-2 text-[12px] font-semibold text-brand transition hover:bg-brand-soft"
            >
              Detalhes
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href={`/agendamento/${appointment.code}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[12px] font-semibold text-ink transition hover:bg-zinc-50"
            >
              Ver detalhes
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
            <a
              href={`/api/bookings/${appointment.code}/calendar`}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2 text-[12px] font-semibold text-muted transition hover:bg-zinc-100 hover:text-ink"
            >
              <Download className="h-3.5 w-3.5" />
              Adicionar ao calendário
            </a>
          </div>
        )}

        {!appointment.canCancel && appointment.isUpcoming && active ? (
          <p className="mt-2 text-[10.5px] text-muted">
            Cancelamento disponível até {appointment.cancellationWindowHours}h antes do
            horário. Depois disso, fale com o estabelecimento.
          </p>
        ) : null}
      </div>

      {dialog === "cancel" ? (
        <DialogShell title="Cancelar agendamento" onClose={() => setDialog(null)}>
          <form action={cancelAction} className="grid gap-4">
            <input type="hidden" name="appointmentId" value={appointment.id} />
            <p className="text-[12.5px] leading-relaxed text-muted">
              Você está cancelando <strong className="text-ink">{appointment.serviceName}</strong> em{" "}
              <strong className="text-ink">{formatDateWithWeekday(appointment.dateKey)}</strong> às{" "}
              <strong className="text-ink">{minutesToTime(appointment.startMinutes)}</strong>.
            </p>
            <div>
              <label htmlFor={`reason-${appointment.id}`} className="label">
                Motivo <span className="font-normal text-muted">(opcional)</span>
              </label>
              <textarea
                id={`reason-${appointment.id}`}
                name="reason"
                className="field-area"
                maxLength={300}
                placeholder="Conte para o estabelecimento, se quiser."
              />
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setDialog(null)} className="btn-secondary">
                Voltar
              </button>
              <button type="submit" disabled={cancelPending} className="btn-primary">
                {cancelPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Confirmar cancelamento
              </button>
            </div>
          </form>
        </DialogShell>
      ) : null}

      {dialog === "reschedule" ? (
        <DialogShell title="Solicitar novo horário" onClose={() => setDialog(null)}>
          <form action={rescheduleAction} className="grid gap-4">
            <input type="hidden" name="appointmentId" value={appointment.id} />
            <p className="text-[12.5px] leading-relaxed text-muted">
              O estabelecimento vai analisar o novo horário e confirmar a alteração. Seu horário
              atual continua reservado até a resposta.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`date-${appointment.id}`} className="label">
                  Data desejada
                </label>
                <input
                  id={`date-${appointment.id}`}
                  name="requestedDate"
                  type="date"
                  className="field"
                  required
                />
              </div>
              <div>
                <label htmlFor={`time-${appointment.id}`} className="label">
                  Horário desejado
                </label>
                <input
                  id={`time-${appointment.id}`}
                  name="requestedTime"
                  type="time"
                  className="field"
                  required
                />
              </div>
            </div>
            <div>
              <label htmlFor={`message-${appointment.id}`} className="label">
                Observação <span className="font-normal text-muted">(opcional)</span>
              </label>
              <textarea
                id={`message-${appointment.id}`}
                name="message"
                className="field-area"
                maxLength={400}
                placeholder="Alguma preferência de dia ou período?"
              />
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setDialog(null)} className="btn-secondary">
                Voltar
              </button>
              <button type="submit" disabled={reschedulePending} className="btn-brand">
                {reschedulePending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Enviar solicitação
              </button>
            </div>
          </form>
        </DialogShell>
      ) : null}
    </article>
  );
}

function DialogShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <button
        type="button"
        aria-label="Fechar"
        onClick={onClose}
        className="absolute inset-0 bg-ink/45 backdrop-blur-[2px] animate-fade-in"
      />
      <div className="relative max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-[26px] bg-white p-5 shadow-float animate-slide-up sm:rounded-[26px] sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="grid h-8 w-8 place-items-center rounded-full bg-zinc-100 text-zinc-600"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
