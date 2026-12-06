import type { Metadata } from "next";
import {
  CalendarOff,
  CalendarPlus,
  Clock3,
  Coffee,
  Info,
  Lock,
  Settings2,
  Trash2,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { ActionForm, MiniActionForm } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import {
  addBlockedDateAction,
  addBlockedSlotAction,
  removeBlockedDateAction,
  removeBlockedSlotAction,
  saveBookingRulesAction,
  saveBusinessHoursAction,
} from "@/app/actions/admin";
import {
  formatDateWithWeekday,
  minutesToTime,
  todayKeyInTimeZone,
  WEEKDAYS_LONG,
} from "@/lib/time";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Horários e regras" };

type HoursRow = {
  weekday: number;
  isOpen: boolean;
  openMinutes: number;
  closeMinutes: number;
  breakStartMinutes: number | null;
  breakEndMinutes: number | null;
};

export default async function AdminHoursPage() {
  const { establishment } = await requireAdmin();
  const todayKey = todayKeyInTimeZone(establishment.timezone);

  const [hoursRows, blockedDates, blockedSlots] = await Promise.all([
    prisma.businessHours.findMany({
      where: { establishmentId: establishment.id },
      orderBy: { weekday: "asc" },
    }),
    prisma.blockedDate.findMany({
      where: { establishmentId: establishment.id },
      orderBy: { date: "asc" },
    }),
    prisma.blockedSlot.findMany({
      where: { establishmentId: establishment.id },
      orderBy: [{ date: "asc" }, { startMinutes: "asc" }],
      take: 60,
    }),
  ]);

  const hours: HoursRow[] = Array.from({ length: 7 }, (_, weekday) => {
    const row = hoursRows.find((item) => item.weekday === weekday);
    return (
      row ?? {
        weekday,
        isOpen: weekday >= 1 && weekday <= 6,
        openMinutes: 540,
        closeMinutes: 1140,
        breakStartMinutes: null,
        breakEndMinutes: null,
      }
    );
  });

  return (
    <div>
      <AdminPageHeader
        title="Horários e regras"
        subtitle="Ajuste o funcionamento semanal, intervalos, bloqueios e regras de reserva."
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="card p-5 lg:col-span-7">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
              <Clock3 className="h-4 w-4" />
            </span>
            <div>
              <p className="section-label">Funcionamento</p>
              <h2 className="font-display text-lg font-semibold leading-tight">Horários da semana</h2>
            </div>
          </div>

          <ActionForm
            action={saveBusinessHoursAction}
            submitLabel="Salvar horários"
            className="mt-5"
          >
            <div className="grid gap-2.5">
              {hours.map((row) => (
                <div
                  key={row.weekday}
                  className={`rounded-2xl border p-3 transition ${
                    row.isOpen ? "border-line bg-white" : "border-line bg-zinc-50/70"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="flex cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        name={`isOpen-${row.weekday}`}
                        defaultChecked={row.isOpen}
                        className="h-4 w-4 rounded border-zinc-300 accent-brand"
                      />
                      <span className="text-[12.5px] font-bold">{WEEKDAYS_LONG[row.weekday]}</span>
                    </label>
                    <span
                      className={`text-[10px] font-bold uppercase tracking-wide ${
                        row.isOpen ? "text-emerald-600" : "text-zinc-400"
                      }`}
                    >
                      {row.isOpen ? "Aberto" : "Fechado"}
                    </span>
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <TimeField
                      label="Abre"
                      name={`open-${row.weekday}`}
                      defaultValue={minutesToTime(row.openMinutes)}
                      disabled={!row.isOpen}
                    />
                    <TimeField
                      label="Fecha"
                      name={`close-${row.weekday}`}
                      defaultValue={minutesToTime(row.closeMinutes)}
                      disabled={!row.isOpen}
                    />
                    <TimeField
                      label="Pausa início"
                      name={`breakStart-${row.weekday}`}
                      defaultValue={
                        row.breakStartMinutes !== null ? minutesToTime(row.breakStartMinutes) : ""
                      }
                      disabled={!row.isOpen}
                    />
                    <TimeField
                      label="Pausa fim"
                      name={`breakEnd-${row.weekday}`}
                      defaultValue={
                        row.breakEndMinutes !== null ? minutesToTime(row.breakEndMinutes) : ""
                      }
                      disabled={!row.isOpen}
                    />
                  </div>
                </div>
              ))}
            </div>

            <p className="mt-3 flex items-start gap-2 rounded-xl bg-canvas px-3.5 py-2.5 text-[10.5px] leading-relaxed text-muted">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
              A pausa é opcional e nunca gera horários durante o intervalo. Deixe os dois campos
              vazios se não houver pausa.
            </p>
          </ActionForm>
        </section>

        <section className="card p-5 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
              <Settings2 className="h-4 w-4" />
            </span>
            <div>
              <p className="section-label">Regras</p>
              <h2 className="font-display text-lg font-semibold leading-tight">Reservas</h2>
            </div>
          </div>

          <ActionForm action={saveBookingRulesAction} submitLabel="Salvar regras" className="mt-5 grid gap-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="rule-interval" className="label">
                  Intervalo entre horários
                </label>
                <select
                  id="rule-interval"
                  name="slotIntervalMinutes"
                  defaultValue={String(establishment.slotIntervalMinutes)}
                  className="field"
                >
                  {[15, 20, 30, 45, 60].map((value) => (
                    <option key={value} value={value}>
                      {value} min
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="rule-min-advance" className="label">
                  Antecedência mínima
                </label>
                <select
                  id="rule-min-advance"
                  name="minAdvanceMinutes"
                  defaultValue={String(establishment.minAdvanceMinutes)}
                  className="field"
                >
                  {[
                    { value: 0, label: "Sem mínimo" },
                    { value: 30, label: "30 minutos" },
                    { value: 60, label: "1 hora" },
                    { value: 120, label: "2 horas" },
                    { value: 180, label: "3 horas" },
                    { value: 720, label: "12 horas" },
                    { value: 1440, label: "24 horas" },
                  ].map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="rule-max-days" className="label">
                  Máximo de dias à frente
                </label>
                <input
                  id="rule-max-days"
                  name="maxAdvanceDays"
                  type="number"
                  min={1}
                  max={365}
                  defaultValue={establishment.maxAdvanceDays}
                  className="field"
                  required
                />
              </div>
              <div>
                <label htmlFor="rule-cancel" className="label">
                  Cancelar até (horas antes)
                </label>
                <input
                  id="rule-cancel"
                  name="cancellationWindowHours"
                  type="number"
                  min={0}
                  max={168}
                  defaultValue={establishment.cancellationWindowHours}
                  className="field"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="rule-reminder" className="label">
                Lembrete antes do horário (horas)
              </label>
              <input
                id="rule-reminder"
                name="reminderHoursBefore"
                type="number"
                min={1}
                max={168}
                defaultValue={establishment.reminderHoursBefore}
                className="field"
                required
              />
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white p-3.5">
              <input
                type="checkbox"
                name="autoConfirm"
                defaultChecked={establishment.autoConfirm}
                className="mt-0.5 h-4 w-4 rounded border-zinc-300 accent-brand"
              />
              <span className="text-[12px] font-semibold">
                Confirmar automaticamente
                <span className="block text-[10.5px] font-normal text-muted">
                  Quando desativado, cada reserva fica pendente até sua aprovação.
                </span>
              </span>
            </label>
          </ActionForm>
        </section>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <section className="card p-5 lg:col-span-6">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-rose-50 text-rose-600">
              <CalendarOff className="h-4 w-4" />
            </span>
            <div>
              <p className="section-label">Feriados e folgas</p>
              <h2 className="font-display text-lg font-semibold leading-tight">Dias bloqueados</h2>
            </div>
          </div>

          <ActionForm action={addBlockedDateAction} submitLabel="Bloquear dia" className="mt-4 grid gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="blocked-date" className="label">
                  Data
                </label>
                <input
                  id="blocked-date"
                  name="date"
                  type="date"
                  min={todayKey}
                  className="field"
                  required
                />
              </div>
              <div>
                <label htmlFor="blocked-date-reason" className="label">
                  Motivo
                </label>
                <input
                  id="blocked-date-reason"
                  name="reason"
                  className="field"
                  placeholder="Feriado, folga…"
                  maxLength={120}
                />
              </div>
            </div>
          </ActionForm>

          <ul className="mt-4 grid gap-2">
            {blockedDates.length === 0 ? (
              <li className="rounded-xl border border-dashed border-line bg-zinc-50/70 px-4 py-6 text-center text-[11.5px] text-muted">
                Nenhum dia bloqueado. A agenda segue o funcionamento semanal.
              </li>
            ) : (
              blockedDates.map((item) => {
                const dateKey = item.date.toISOString().slice(0, 10);
                const past = dateKey < todayKey;
                return (
                  <li
                    key={item.id}
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 ${
                      past ? "border-line bg-zinc-50/60 opacity-70" : "border-rose-100 bg-rose-50/40"
                    }`}
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-rose-500 ring-1 ring-rose-100">
                      <CalendarOff className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-bold">{formatDateWithWeekday(dateKey)}</p>
                      <p className="truncate text-[10.5px] text-muted">
                        {item.reason || "Dia bloqueado"}
                        {past ? " · já passou" : ""}
                      </p>
                    </div>
                    <MiniActionForm
                      action={removeBlockedDateAction}
                      fields={{ id: item.id }}
                      label="Remover"
                      tone="danger"
                      icon={<Trash2 className="h-3 w-3" />}
                    />
                  </li>
                );
              })
            )}
          </ul>
        </section>

        <section className="card p-5 lg:col-span-6">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-amber-50 text-amber-600">
              <Lock className="h-4 w-4" />
            </span>
            <div>
              <p className="section-label">Bloqueios pontuais</p>
              <h2 className="font-display text-lg font-semibold leading-tight">Horários específicos</h2>
            </div>
          </div>

          <ActionForm action={addBlockedSlotAction} submitLabel="Bloquear horário" className="mt-4 grid gap-3">
            <div>
              <label htmlFor="blocked-slot-date" className="label">
                Data
              </label>
              <input
                id="blocked-slot-date"
                name="date"
                type="date"
                min={todayKey}
                className="field"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="blocked-slot-start" className="label">
                  Início
                </label>
                <input
                  id="blocked-slot-start"
                  name="start"
                  type="time"
                  defaultValue="12:00"
                  className="field"
                  required
                />
              </div>
              <div>
                <label htmlFor="blocked-slot-end" className="label">
                  Fim
                </label>
                <input
                  id="blocked-slot-end"
                  name="end"
                  type="time"
                  defaultValue="13:00"
                  className="field"
                  required
                />
              </div>
            </div>
            <div>
              <label htmlFor="blocked-slot-reason" className="label">
                Motivo <span className="font-normal text-muted">(opcional)</span>
              </label>
              <input
                id="blocked-slot-reason"
                name="reason"
                className="field"
                placeholder="Compromisso, manutenção…"
                maxLength={120}
              />
            </div>
          </ActionForm>

          <ul className="mt-4 grid gap-2">
            {blockedSlots.length === 0 ? (
              <li className="rounded-xl border border-dashed border-line bg-zinc-50/70 px-4 py-6 text-center text-[11.5px] text-muted">
                Nenhum horário específico bloqueado.
              </li>
            ) : (
              blockedSlots.map((item) => {
                const dateKey = item.date.toISOString().slice(0, 10);
                const past = dateKey < todayKey;
                return (
                  <li
                    key={item.id}
                    className={`flex items-center gap-3 rounded-xl border px-3.5 py-2.5 ${
                      past ? "border-line bg-zinc-50/60 opacity-70" : "border-amber-100 bg-amber-50/40"
                    }`}
                  >
                    <span className="grid h-8 w-8 place-items-center rounded-full bg-white text-amber-600 ring-1 ring-amber-100">
                      <Lock className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-bold">
                        {minutesToTime(item.startMinutes)} – {minutesToTime(item.endMinutes)}
                      </p>
                      <p className="truncate text-[10.5px] text-muted">
                        {formatDateWithWeekday(dateKey)}
                        {item.reason ? ` · ${item.reason}` : ""}
                      </p>
                    </div>
                    <MiniActionForm
                      action={removeBlockedSlotAction}
                      fields={{ id: item.id }}
                      label="Remover"
                      tone="danger"
                      icon={<Trash2 className="h-3 w-3" />}
                    />
                  </li>
                );
              })
            )}
          </ul>
        </section>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl bg-white px-4 py-3 text-[10.5px] text-muted ring-1 ring-line">
        <Coffee className="h-3.5 w-3.5 text-brand" />
        O intervalo de pausa e os bloqueios reduzem os horários exibidos no link público em tempo real.
        <CalendarPlus className="ml-auto hidden h-3.5 w-3.5 sm:block" />
      </div>
    </div>
  );
}

function TimeField({
  label,
  name,
  defaultValue,
  disabled,
}: {
  label: string;
  name: string;
  defaultValue: string;
  disabled?: boolean;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[9.5px] font-bold uppercase tracking-wide text-muted">
        {label}
      </span>
      <input
        type="time"
        name={name}
        defaultValue={defaultValue}
        disabled={disabled}
        className="field !h-9 !rounded-xl !px-2 text-[11.5px]"
      />
    </label>
  );
}
