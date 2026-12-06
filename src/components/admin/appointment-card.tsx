import Link from "next/link";
import { CalendarDays, Clock3, MessageCircle, StickyNote } from "lucide-react";
import {
  AdminAppointmentActions,
  type AdminAppointmentView,
} from "@/components/admin/appointment-actions";
import {
  formatDateNumeric,
  formatDateWithWeekday,
  minutesToTime,
} from "@/lib/time";
import {
  formatCurrency,
  formatPhone,
  STATUS_LABELS,
  STATUS_TONES,
  whatsappNumber,
  type AppointmentStatusValue,
} from "@/lib/utils";

export type AdminAppointmentRecord = {
  id: string;
  code: string;
  date: Date;
  startMinutes: number;
  endMinutes: number;
  status: string;
  notes: string | null;
  priceCents: number | null;
  service: { id: string; name: string; durationMinutes: number };
  customer: { name: string; phone: string };
};

type AdminAppointmentCardProps = {
  appointment: AdminAppointmentRecord;
  services: { id: string; name: string; durationMinutes: number }[];
  showDate?: boolean;
  showActions?: boolean;
  highlight?: boolean;
};

export function AdminAppointmentCard({
  appointment,
  services,
  showDate = true,
  showActions = true,
  highlight = false,
}: AdminAppointmentCardProps) {
  const dateKey = appointment.date.toISOString().slice(0, 10);
  const status = appointment.status as AppointmentStatusValue;
  const view: AdminAppointmentView = {
    id: appointment.id,
    code: appointment.code,
    dateKey,
    startMinutes: appointment.startMinutes,
    endMinutes: appointment.endMinutes,
    status: appointment.status,
    serviceId: appointment.service.id,
    serviceName: appointment.service.name,
    customerName: appointment.customer.name,
    customerPhone: appointment.customer.phone,
    notes: appointment.notes,
  };

  return (
    <article
      className={`rounded-2xl border bg-white p-3.5 transition ${
        highlight ? "border-brand/25 shadow-card" : "border-line hover:border-zinc-200"
      }`}
    >
      <div className="flex flex-wrap items-start gap-3">
        <div className="min-w-[56px] rounded-xl bg-canvas px-2.5 py-2 text-center">
          <p className="font-display text-[15px] font-semibold leading-none">
            {minutesToTime(appointment.startMinutes)}
          </p>
          <p className="mt-1 text-[10px] text-muted">{minutesToTime(appointment.endMinutes)}</p>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className={`badge ${STATUS_TONES[status]}`}>{STATUS_LABELS[status]}</span>
            <span className="rounded-full bg-zinc-100 px-2 py-0.5 font-mono text-[9.5px] font-bold tracking-wider text-zinc-500">
              {appointment.code}
            </span>
            {appointment.priceCents ? (
              <span className="text-[10px] font-semibold text-muted">
                {formatCurrency(appointment.priceCents)}
              </span>
            ) : null}
          </div>

          <p className="mt-1.5 truncate text-[13.5px] font-bold leading-snug">
            {appointment.customer.name}
          </p>
          <p className="truncate text-[11.5px] text-muted">{appointment.service.name}</p>

          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted">
            {showDate ? (
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="h-3 w-3" />
                {formatDateNumeric(dateKey)}
              </span>
            ) : null}
            <span className="inline-flex items-center gap-1">
              <Clock3 className="h-3 w-3" />
              {appointment.service.durationMinutes} min
            </span>
            <span>{formatPhone(appointment.customer.phone)}</span>
            <a
              href={`https://wa.me/${whatsappNumber(appointment.customer.phone)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-emerald-600 hover:underline"
            >
              <MessageCircle className="h-3 w-3" />
              WhatsApp
            </a>
            <Link
              href={`/agendamento/${appointment.code}`}
              target="_blank"
              className="font-semibold text-brand hover:underline"
            >
              Detalhes
            </Link>
          </div>

          {appointment.notes ? (
            <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-amber-50/60 px-2.5 py-1.5 text-[10.5px] leading-relaxed text-amber-900">
              <StickyNote className="mt-0.5 h-3 w-3 shrink-0" />
              <span className="line-clamp-2">{appointment.notes}</span>
            </p>
          ) : null}
        </div>

        {showActions ? (
          <div className="w-full shrink-0 sm:w-auto">
            <AdminAppointmentActions appointment={view} services={services} compact />
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function appointmentDateLabel(appointment: AdminAppointmentRecord): string {
  return formatDateWithWeekday(appointment.date.toISOString().slice(0, 10));
}
