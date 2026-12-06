import type { Metadata } from "next";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  MessageCircle,
  Send,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { ActionForm } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { getWhatsAppConfig, notificationTypeLabel } from "@/lib/notifications";
import { sendRemindersAction } from "@/app/actions/admin";
import { formatPhone } from "@/lib/utils";
import type { NotificationStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Notificações" };

type SearchParams = Promise<{ status?: string }>;

const STATUS_OPTIONS: NotificationStatus[] = ["PENDING", "SENT", "FAILED", "SKIPPED"];

const STATUS_META: Record<
  NotificationStatus,
  { label: string; tone: string; icon: React.ReactNode }
> = {
  PENDING: {
    label: "Pendente",
    tone: "bg-zinc-100 text-zinc-600 ring-zinc-200",
    icon: <MessageCircle className="h-3 w-3" />,
  },
  SENT: {
    label: "Enviado",
    tone: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    icon: <CheckCircle2 className="h-3 w-3" />,
  },
  FAILED: {
    label: "Falhou",
    tone: "bg-rose-50 text-rose-700 ring-rose-200",
    icon: <XCircle className="h-3 w-3" />,
  },
  SKIPPED: {
    label: "Ignorado",
    tone: "bg-amber-50 text-amber-700 ring-amber-200",
    icon: <AlertTriangle className="h-3 w-3" />,
  },
};

export default async function AdminNotificationsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { establishment } = await requireAdmin();
  const params = await searchParams;
  const status =
    params.status && STATUS_OPTIONS.includes(params.status as NotificationStatus)
      ? (params.status as NotificationStatus)
      : undefined;

  const config = getWhatsAppConfig();

  const [notifications, counts, remindersPending] = await Promise.all([
    prisma.notification.findMany({
      where: {
        establishmentId: establishment.id,
        ...(status ? { status } : {}),
      },
      include: {
        appointment: {
          include: { customer: true, service: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 80,
    }),
    prisma.notification.groupBy({
      by: ["status"],
      where: { establishmentId: establishment.id },
      _count: { _all: true },
    }),
    prisma.appointment.count({
      where: {
        establishmentId: establishment.id,
        status: { in: ["PENDING", "CONFIRMED"] },
        reminderSentAt: null,
      },
    }),
  ]);

  const countMap = new Map(counts.map((item) => [item.status, item._count._all]));
  const total = counts.reduce((sum, item) => sum + item._count._all, 0);

  const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: establishment.timezone,
  });

  return (
    <div>
      <AdminPageHeader
        title="Notificações"
        subtitle="Avisos por WhatsApp com registro real de cada tentativa de envio."
        action={
          <span className="badge bg-brand-soft text-brand ring-brand-soft">
            <MessageCircle className="h-3 w-3" />
            {total} registro{total === 1 ? "" : "s"}
          </span>
        }
      />

      <div className="grid gap-2.5 sm:grid-cols-4">
        <StatusPill label="Enviados" value={countMap.get("SENT") ?? 0} status="SENT" />
        <StatusPill label="Ignorados" value={countMap.get("SKIPPED") ?? 0} status="SKIPPED" />
        <StatusPill label="Falhas" value={countMap.get("FAILED") ?? 0} status="FAILED" />
        <StatusPill label="Pendentes" value={countMap.get("PENDING") ?? 0} status="PENDING" />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <section
          className={`card p-5 lg:col-span-7 ${
            config.configured ? "ring-1 ring-emerald-200" : "ring-1 ring-amber-200"
          }`}
        >
          <div className="flex items-start gap-3">
            <span
              className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${
                config.configured ? "bg-emerald-50 text-emerald-600" : "bg-amber-50 text-amber-600"
              }`}
            >
              {config.configured ? <ShieldCheck className="h-5 w-5" /> : <AlertTriangle className="h-5 w-5" />}
            </span>
            <div className="min-w-0 flex-1">
              <p className="section-label">Integração oficial</p>
              <h2 className="mt-0.5 font-display text-lg font-semibold leading-tight">
                {config.configured ? "WhatsApp Cloud API conectada" : "WhatsApp ainda não configurado"}
              </h2>
              <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
                {config.configured
                  ? "As notificações usam a API oficial da Meta. Cada envio gera um registro com status real."
                  : "Sem as credenciais da API oficial, os avisos ficam registrados como “Ignorado”. Nenhuma mensagem é simulada ou enviada em nome do estabelecimento."}
              </p>

              {!config.configured ? (
                <div className="mt-3 rounded-xl bg-canvas px-3.5 py-3 text-[11px] leading-relaxed text-muted">
                  <p className="font-bold text-ink">Como ativar</p>
                  <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                    <li>Crie um app na Meta for Developers e habilite o WhatsApp Cloud API.</li>
                    <li>Defina no ambiente: <code className="rounded bg-white px-1">WHATSAPP_PHONE_NUMBER_ID</code>, <code className="rounded bg-white px-1">WHATSAPP_TOKEN</code> e, se necessário, <code className="rounded bg-white px-1">WHATSAPP_API_URL</code>.</li>
                    <li>Reinicie o servidor e envie um lembrete de teste.</li>
                  </ol>
                </div>
              ) : (
                <p className="mt-2 text-[11px] text-muted">
                  Número de envio:{" "}
                  <strong className="font-mono text-ink">{config.phoneNumberId}</strong>
                </p>
              )}

              <a
                href="https://developers.facebook.com/docs/whatsapp/cloud-api"
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline"
              >
                Documentação da Cloud API
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </section>

        <section className="card p-5 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
              <Send className="h-4 w-4" />
            </span>
            <div>
              <p className="section-label">Lembretes</p>
              <h2 className="font-display text-lg font-semibold leading-tight">Avisos de amanhã</h2>
            </div>
          </div>

          <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
            O processamento busca agendamentos ativos de amanhã que ainda não receberam lembrete. A
            antecedência configurada é de{" "}
            <strong className="text-ink">{establishment.reminderHoursBefore}h</strong>.{" "}
            {remindersPending} reserva{remindersPending === 1 ? "" : "s"} sem lembrete no total.
          </p>

          <ActionForm
            action={sendRemindersAction}
            submitLabel="Processar lembretes de amanhã"
            className="mt-4"
            buttonClassName={config.configured ? undefined : "!bg-zinc-900"}
          />

          <p className="mt-3 flex items-start gap-2 rounded-xl bg-canvas px-3.5 py-2.5 text-[10.5px] leading-relaxed text-muted">
            <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
            O botão nunca inventa envios. Se a integração estiver desligada, o processamento retorna
            uma mensagem clara e registra o motivo.
          </p>
        </section>
      </div>

      <section className="card mt-4 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <p className="section-label">Histórico</p>
            <h2 className="mt-0.5 font-display text-lg font-semibold">Registros de envio</h2>
          </div>

          <form method="get" className="flex items-center gap-2">
            <select
              name="status"
              defaultValue={status ?? ""}
              className="field !h-9 !w-auto !rounded-xl !px-2.5 text-[11.5px]"
              aria-label="Filtrar por status"
            >
              <option value="">Todos os status</option>
              {STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {STATUS_META[option].label}
                </option>
              ))}
            </select>
            <button type="submit" className="btn-secondary !h-9 !px-3 text-[11px]">
              Filtrar
            </button>
            {status ? (
              <Link href="/admin/notificacoes" className="btn-ghost !h-9 text-[11px]">
                Limpar
              </Link>
            ) : null}
          </form>
        </div>

        {notifications.length === 0 ? (
          <div className="px-5 py-14 text-center">
            <MessageCircle className="mx-auto h-8 w-8 text-zinc-300" />
            <p className="mt-3 text-sm font-semibold">Nenhum registro</p>
            <p className="mt-1 text-[12px] text-muted">
              Os avisos aparecem aqui assim que um agendamento é criado ou cancelado.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {notifications.map((notification) => {
              const meta = STATUS_META[notification.status];
              return (
                <li key={notification.id} className="px-4 py-3.5 sm:px-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`badge ${meta.tone}`}>
                        {meta.icon}
                        {meta.label}
                      </span>
                      <span className="text-[12px] font-bold">
                        {notificationTypeLabel(notification.type)}
                      </span>
                      <span className="text-[10.5px] text-muted">
                        {dateFormatter.format(notification.createdAt)}
                      </span>
                    </div>
                    <span className="text-[10.5px] font-semibold text-muted">
                      Para {formatPhone(notification.recipient)}
                    </span>
                  </div>

                  {notification.appointment ? (
                    <p className="mt-1 text-[11px] text-muted">
                      {notification.appointment.customer.name} ·{" "}
                      {notification.appointment.service.name} ·{" "}
                      {notification.appointment.date.toISOString().slice(0, 10)} às{" "}
                      {String(Math.floor(notification.appointment.startMinutes / 60)).padStart(2, "0")}
                      :
                      {String(notification.appointment.startMinutes % 60).padStart(2, "0")}
                    </p>
                  ) : null}

                  <p className="mt-1.5 line-clamp-2 whitespace-pre-line text-[11.5px] leading-relaxed text-zinc-600">
                    {notification.message}
                  </p>

                  {notification.error ? (
                    <p className="mt-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[10.5px] leading-relaxed text-rose-700">
                      {notification.error}
                    </p>
                  ) : null}

                  {notification.providerRef ? (
                    <p className="mt-1 font-mono text-[9.5px] text-zinc-400">
                      Ref. do provedor: {notification.providerRef}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function StatusPill({
  label,
  value,
  status,
}: {
  label: string;
  value: number;
  status: NotificationStatus;
}) {
  return (
    <div className={`rounded-2xl border border-line px-3.5 py-2.5 ${STATUS_META[status].tone}`}>
      <p className="font-display text-xl font-semibold leading-tight">{value}</p>
      <p className="text-[10px] font-semibold uppercase tracking-wide opacity-70">{label}</p>
    </div>
  );
}
