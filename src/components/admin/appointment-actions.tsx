"use client";

import { useEffect, useState } from "react";
import { useActionState } from "react";
import {
  CalendarClock,
  Check,
  CheckCheck,
  CircleSlash,
  Loader2,
  RotateCcw,
  X,
} from "lucide-react";
import {
  cancelAppointmentAdminAction,
  rescheduleAppointmentAdminAction,
  updateAppointmentStatusAction,
} from "@/app/actions/admin";
import type { FormActionState } from "@/app/actions/customer";
import { minutesToTime } from "@/lib/time";
import { cn } from "@/lib/utils";

type ServiceOption = { id: string; name: string; durationMinutes: number };

export type AdminAppointmentView = {
  id: string;
  code: string;
  dateKey: string;
  startMinutes: number;
  endMinutes: number;
  status: string;
  serviceId: string;
  serviceName: string;
  customerName: string;
  customerPhone: string;
  notes: string | null;
};

const initialState: FormActionState = {};

export function AdminAppointmentActions({
  appointment,
  services,
  compact = false,
}: {
  appointment: AdminAppointmentView;
  services: ServiceOption[];
  compact?: boolean;
}) {
  const [dialog, setDialog] = useState<"cancel" | "reschedule" | null>(null);
  const [statusState, statusAction, statusPending] = useActionState(
    updateAppointmentStatusAction,
    initialState,
  );
  const [cancelState, cancelAction, cancelPending] = useActionState(
    async (prevState: FormActionState, formData: FormData) => {
      const result = await cancelAppointmentAdminAction(prevState, formData);
      if (result.ok) setDialog(null);
      return result;
    },
    initialState,
  );
  const [rescheduleState, rescheduleAction, reschedulePending] = useActionState(
    async (prevState: FormActionState, formData: FormData) => {
      const result = await rescheduleAppointmentAdminAction(prevState, formData);
      if (result.ok) setDialog(null);
      return result;
    },
    initialState,
  );

  const active = appointment.status === "PENDING" || appointment.status === "CONFIRMED";

  return (
    <div className="flex flex-col items-stretch gap-1.5">
      {active ? (
        <form action={statusAction} className="flex flex-wrap gap-1.5">
          <input type="hidden" name="appointmentId" value={appointment.id} />
          {appointment.status === "PENDING" ? (
            <button
              type="submit"
              name="status"
              value="CONFIRMED"
              disabled={statusPending}
              className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
            >
              {statusPending ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Check className="h-3 w-3" />
              )}
              Confirmar
            </button>
          ) : null}

          {appointment.status === "CONFIRMED" ? (
            <>
              <button
                type="submit"
                name="status"
                value="COMPLETED"
                disabled={statusPending}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-sky-50 px-2.5 text-[11px] font-bold text-sky-700 transition hover:bg-sky-100 disabled:opacity-50"
              >
                {statusPending ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <CheckCheck className="h-3 w-3" />
                )}
                Concluir
              </button>
              <button
                type="submit"
                name="status"
                value="NO_SHOW"
                disabled={statusPending}
                className="inline-flex h-8 items-center gap-1 rounded-lg bg-zinc-100 px-2.5 text-[11px] font-bold text-zinc-600 transition hover:bg-zinc-200 disabled:opacity-50"
              >
                <CircleSlash className="h-3 w-3" />
                Faltou
              </button>
            </>
          ) : null}
        </form>
      ) : appointment.status !== "CANCELLED" ? (
        <form action={statusAction}>
          <input type="hidden" name="appointmentId" value={appointment.id} />
          <button
            type="submit"
            name="status"
            value="CONFIRMED"
            disabled={statusPending}
            className="inline-flex h-8 items-center gap-1 rounded-lg bg-emerald-50 px-2.5 text-[11px] font-bold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50"
          >
            <RotateCcw className="h-3 w-3" />
            Reabrir
          </button>
        </form>
      ) : null}

      {active ? (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setDialog("reschedule")}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-2.5 text-[11px] font-bold text-ink transition hover:bg-zinc-50"
          >
            <CalendarClock className="h-3 w-3" />
            Remarcar
          </button>
          <button
            type="button"
            onClick={() => setDialog("cancel")}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-2.5 text-[11px] font-bold text-rose-600 transition hover:bg-rose-50"
          >
            <X className="h-3 w-3" />
            Cancelar
          </button>
        </div>
      ) : null}

      {statusState.error ? (
        <p className="text-[10px] font-medium text-rose-600">{statusState.error}</p>
      ) : null}
      {statusState.ok ? (
        <p className="text-[10px] font-medium text-emerald-600">{statusState.message}</p>
      ) : null}

      {!compact && cancelState.ok ? (
        <p className="text-[10px] font-medium text-emerald-600">{cancelState.message}</p>
      ) : null}

      {dialog === "cancel" ? (
        <DialogShell title="Cancelar agendamento" onClose={() => setDialog(null)}>
          <form action={cancelAction} className="grid gap-4">
            <input type="hidden" name="appointmentId" value={appointment.id} />
            <p className="text-[12.5px] leading-relaxed text-muted">
              A reserva de <strong className="text-ink">{appointment.customerName}</strong> em{" "}
              <strong className="text-ink">
                {minutesToTime(appointment.startMinutes)} · {appointment.serviceName}
              </strong>{" "}
              será liberada na agenda.
            </p>
            <div>
              <label htmlFor={`admin-cancel-${appointment.id}`} className="label">
                Motivo <span className="font-normal text-muted">(opcional)</span>
              </label>
              <textarea
                id={`admin-cancel-${appointment.id}`}
                name="reason"
                className="field-area"
                maxLength={300}
                placeholder="Ex.: imprevisto no salão, cliente pediu por telefone…"
              />
            </div>
            {cancelState.error ? (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
                {cancelState.error}
              </p>
            ) : null}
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
        <DialogShell title="Remarcar agendamento" onClose={() => setDialog(null)}>
          <form action={rescheduleAction} className="grid gap-4">
            <input type="hidden" name="appointmentId" value={appointment.id} />
            <p className="text-[12.5px] leading-relaxed text-muted">
              Escolha o novo serviço, dia e horário. O sistema valida a disponibilidade antes de
              salvar.
            </p>
            <div>
              <label htmlFor={`admin-service-${appointment.id}`} className="label">
                Serviço
              </label>
              <select
                id={`admin-service-${appointment.id}`}
                name="serviceId"
                defaultValue={appointment.serviceId}
                className="field"
                required
              >
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    {service.name} · {service.durationMinutes} min
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`admin-date-${appointment.id}`} className="label">
                  Data
                </label>
                <input
                  id={`admin-date-${appointment.id}`}
                  name="date"
                  type="date"
                  defaultValue={appointment.dateKey}
                  className="field"
                  required
                />
              </div>
              <div>
                <label htmlFor={`admin-time-${appointment.id}`} className="label">
                  Horário
                </label>
                <input
                  id={`admin-time-${appointment.id}`}
                  name="time"
                  type="time"
                  defaultValue={minutesToTime(appointment.startMinutes)}
                  className="field"
                  step={300}
                  required
                />
              </div>
            </div>
            {rescheduleState.error ? (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-[11px] font-medium text-rose-700">
                {rescheduleState.error}
              </p>
            ) : null}
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setDialog(null)} className="btn-secondary">
                Voltar
              </button>
              <button type="submit" disabled={reschedulePending} className="btn-brand">
                {reschedulePending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
                Salvar novo horário
              </button>
            </div>
          </form>
        </DialogShell>
      ) : null}
    </div>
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
        className={cn("absolute inset-0 bg-ink/45 backdrop-blur-[2px] animate-fade-in")}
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
