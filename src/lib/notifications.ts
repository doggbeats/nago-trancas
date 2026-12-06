import "server-only";

import type {
  AppointmentStatus,
  NotificationType,
  NotificationStatus,
} from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  formatDateLong,
  minutesToTime,
} from "@/lib/time";
import { formatCurrency, normalizePhone } from "@/lib/utils";

export type WhatsAppConfig = {
  configured: boolean;
  reason?: string;
  apiUrl: string;
  phoneNumberId?: string;
  token?: string;
};

export function getWhatsAppConfig(): WhatsAppConfig {
  const apiUrl = process.env.WHATSAPP_API_URL?.trim() || "https://graph.facebook.com/v21.0";
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const token = process.env.WHATSAPP_TOKEN?.trim();

  if (!phoneNumberId || !token) {
    return {
      configured: false,
      reason:
        "Integração com WhatsApp não configurada. Defina WHATSAPP_PHONE_NUMBER_ID e WHATSAPP_TOKEN.",
      apiUrl,
    };
  }

  return { configured: true, apiUrl, phoneNumberId, token };
}

export type NotificationContext = {
  establishmentName: string;
  customerName: string;
  customerPhone: string;
  serviceName: string;
  dateKey: string;
  startMinutes: number;
  endMinutes: number;
  priceCents?: number | null;
  code?: string;
  address?: string | null;
};

const TYPE_TITLES: Record<NotificationType, string> = {
  BOOKING_CONFIRMATION: "Agendamento confirmado",
  REMINDER: "Lembrete do seu horário",
  CANCELLATION: "Agendamento cancelado",
  RESCHEDULE: "Horário alterado",
};

export function buildNotificationMessage(
  type: NotificationType,
  context: NotificationContext,
): string {
  const when = `${formatDateLong(context.dateKey)} às ${minutesToTime(context.startMinutes)}`;
  const price = context.priceCents ? `\nValor: ${formatCurrency(context.priceCents)}` : "";
  const code = context.code ? `\nCódigo: ${context.code}` : "";

  switch (type) {
    case "BOOKING_CONFIRMATION":
      return `Olá, ${context.customerName}! Seu agendamento na ${context.establishmentName} está confirmado.\n\nServiço: ${context.serviceName}\nQuando: ${when}${price}${code}\n\nSe precisar remarcar, acesse a área do cliente.`;
    case "REMINDER":
      return `Lembrete: ${context.customerName}, seu horário na ${context.establishmentName} é ${when}.\n\nServiço: ${context.serviceName}${context.address ? `\nEndereço: ${context.address}` : ""}${code}`;
    case "CANCELLATION":
      return `Olá, ${context.customerName}. Seu agendamento de ${context.serviceName} em ${when} foi cancelado.\n\nSe precisar de ajuda, fale com a ${context.establishmentName}.`;
    case "RESCHEDULE":
      return `Olá, ${context.customerName}! Seu horário na ${context.establishmentName} foi alterado.\n\nServiço: ${context.serviceName}\nNovo horário: ${when}${code}`;
  }
}

export async function deliverWhatsApp(
  phone: string,
  message: string,
): Promise<{ status: NotificationStatus; providerRef?: string; error?: string }> {
  const config = getWhatsAppConfig();
  if (!config.configured) {
    return { status: "SKIPPED", error: config.reason };
  }

  const recipient = normalizePhone(phone);
  if (recipient.length < 10) {
    return { status: "FAILED", error: "Telefone inválido para envio." };
  }

  try {
    const response = await fetch(`${config.apiUrl}/${config.phoneNumberId}/messages`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        recipient_type: "individual",
        to: `55${recipient}`,
        type: "text",
        text: { preview_url: false, body: message },
      }),
      signal: AbortSignal.timeout(10_000),
    });

    const payload = (await response.json().catch(() => null)) as
      | { messages?: { id?: string }[]; error?: { message?: string } }
      | null;

    if (!response.ok) {
      return {
        status: "FAILED",
        error: payload?.error?.message ?? `Falha no provedor (HTTP ${response.status}).`,
      };
    }

    return { status: "SENT", providerRef: payload?.messages?.[0]?.id };
  } catch (error) {
    return {
      status: "FAILED",
      error: error instanceof Error ? error.message : "Falha ao conectar ao provedor.",
    };
  }
}

export async function notifyAppointment(params: {
  type: NotificationType;
  establishmentId: string;
  appointmentId?: string;
  context: NotificationContext;
}): Promise<void> {
  const { type, establishmentId, appointmentId, context } = params;
  const message = buildNotificationMessage(type, context);
  const config = getWhatsAppConfig();

  let status: NotificationStatus = "SKIPPED";
  let providerRef: string | undefined;
  let error: string | undefined = config.reason;

  if (config.configured) {
    const result = await deliverWhatsApp(context.customerPhone, message);
    status = result.status;
    providerRef = result.providerRef;
    error = result.error;
  }

  await prisma.notification.create({
    data: {
      establishmentId,
      appointmentId: appointmentId ?? null,
      type,
      channel: "WHATSAPP",
      status,
      recipient: normalizePhone(context.customerPhone),
      message,
      providerRef,
      error: error?.slice(0, 500),
      sentAt: status === "SENT" ? new Date() : null,
    },
  });
}

export type AppointmentForNotification = {
  id: string;
  code: string;
  date: Date;
  startMinutes: number;
  endMinutes: number;
  priceCents: number | null;
  service: { name: string };
  customer: { name: string; phone: string };
  establishment: {
    id: string;
    name: string;
    address: string | null;
  };
};

export async function notifyAppointmentRecord(
  type: NotificationType,
  appointment: AppointmentForNotification,
  status?: AppointmentStatus,
): Promise<void> {
  if (status === "CANCELLED" && type !== "CANCELLATION") return;

  await notifyAppointment({
    type,
    establishmentId: appointment.establishment.id,
    appointmentId: appointment.id,
    context: {
      establishmentName: appointment.establishment.name,
      customerName: appointment.customer.name,
      customerPhone: appointment.customer.phone,
      serviceName: appointment.service.name,
      dateKey: appointment.date.toISOString().slice(0, 10),
      startMinutes: appointment.startMinutes,
      endMinutes: appointment.endMinutes,
      priceCents: appointment.priceCents,
      code: appointment.code,
      address: appointment.establishment.address,
    },
  });
}

export function notificationTypeLabel(type: NotificationType): string {
  return TYPE_TITLES[type];
}
