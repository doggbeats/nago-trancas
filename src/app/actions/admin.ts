"use server";

import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import {
  BookingError,
  approveRescheduleRequest,
  cancelAppointmentByAdmin,
  rejectRescheduleRequest,
  rescheduleAppointmentByAdmin,
  sendReminderForAppointment,
  updateAppointmentStatus,
} from "@/lib/bookings";
import { getWhatsAppConfig } from "@/lib/notifications";
import { requireAdmin } from "@/lib/session";
import { addDaysKey, parseDateKey, timeToMinutes, todayKeyInTimeZone } from "@/lib/time";
import {
  adminRescheduleSchema,
  appointmentStatusSchema,
  blockedDateSchema,
  blockedSlotSchema,
  bookingRulesSchema,
  brandingSchema,
  businessHoursSchema,
  serviceSchema,
} from "@/lib/validation";
import type { FormActionState } from "@/app/actions/customer";

function checkbox(formData: FormData, name: string): boolean {
  return formData.get(name) === "on" || formData.get(name) === "true";
}

function revalidateTenant(slug: string) {
  revalidatePath("/");
  revalidatePath(`/b/${slug}`);
  revalidatePath("/minha-conta");
  revalidatePath("/admin");
  revalidatePath("/admin/agenda");
  revalidatePath("/admin/agendamentos");
}

const MAX_SERVICE_IMAGE_BYTES = 3 * 1024 * 1024;
const serviceImageDirectory = join(process.cwd(), "uploads", "services");

async function saveServiceImage(file: File): Promise<string | { error: string }> {
  if (file.size > MAX_SERVICE_IMAGE_BYTES) {
    return { error: "A imagem deve ter no máximo 3 MB." };
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const isPng = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp = bytes.length >= 12 && String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" && String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";

  const extension = isPng ? "png" : isJpeg ? "jpg" : isWebp ? "webp" : null;
  if (!extension) return { error: "Envie uma imagem PNG, JPG ou WebP válida." };

  const filename = `${randomUUID()}.${extension}`;
  try {
    await mkdir(serviceImageDirectory, { recursive: true });
    await writeFile(join(serviceImageDirectory, filename), bytes, { flag: "wx" });
  } catch {
    return { error: "Não foi possível armazenar a imagem. Tente novamente." };
  }
  return `/api/service-images/${filename}`;
}

async function removeUploadedServiceImage(imageUrl: string | null | undefined) {
  const match = imageUrl?.match(/^\/api\/service-images\/([\da-f-]+\.(?:png|jpg|webp))$/i);
  if (!match) return;
  try {
    await unlink(join(serviceImageDirectory, match[1]));
  } catch {
    // A ausência do arquivo antigo não deve impedir a atualização do serviço.
  }
}

/* -------------------------------------------------------------------------- */
/*                                  SERVIÇOS                                  */
/* -------------------------------------------------------------------------- */

export async function saveServiceAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const parsed = serviceSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    description: formData.get("description") ?? "",
    durationMinutes: formData.get("durationMinutes"),
    priceCents: formData.get("price") ?? "",
    imageUrl: "",
    active: checkbox(formData, "active"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Confira os dados do serviço." };
  }

  const imageFile = formData.get("imageFile");
  if (imageFile !== null && !(imageFile instanceof File)) {
    return { error: "Arquivo de imagem inválido." };
  }

  let existing: { id: string; imageUrl: string | null } | null = null;
  if (parsed.data.id) {
    existing = await prisma.service.findFirst({
      where: { id: parsed.data.id, establishmentId: establishment.id },
      select: { id: true, imageUrl: true },
    });
    if (!existing) return { error: "Serviço não encontrado." };
  }

  let uploadedImageUrl: string | null = null;
  if (imageFile instanceof File && imageFile.size > 0) {
    const result = await saveServiceImage(imageFile);
    if (typeof result !== "string") return result;
    uploadedImageUrl = result;
  }

  const data = {
    name: parsed.data.name,
    description: parsed.data.description || null,
    durationMinutes: parsed.data.durationMinutes,
    priceCents: parsed.data.priceCents ?? null,
    imageUrl: uploadedImageUrl ?? existing?.imageUrl ?? null,
    active: parsed.data.active,
  };

  try {
    if (existing) {
      await prisma.service.update({ where: { id: existing.id }, data });
    } else {
      await prisma.service.create({
        data: {
          ...data,
          establishmentId: establishment.id,
          sortOrder: await prisma.service.count({ where: { establishmentId: establishment.id } }),
        },
      });
    }
  } catch {
    if (uploadedImageUrl) await removeUploadedServiceImage(uploadedImageUrl);
    return { error: "Não foi possível salvar o serviço. Tente novamente." };
  }

  if (uploadedImageUrl && existing?.imageUrl !== uploadedImageUrl) {
    await removeUploadedServiceImage(existing?.imageUrl);
  }

  revalidateTenant(establishment.slug);
  revalidatePath("/admin/servicos");
  return { ok: true, message: parsed.data.id ? "Serviço atualizado." : "Serviço criado." };
}

export async function toggleServiceAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const service = await prisma.service.findFirst({
    where: { id, establishmentId: establishment.id },
  });
  if (!service) return { error: "Serviço não encontrado." };
  await prisma.service.update({ where: { id: service.id }, data: { active: !service.active } });
  revalidateTenant(establishment.slug);
  revalidatePath("/admin/servicos");
  return { ok: true, message: service.active ? "Serviço desativado." : "Serviço ativado." };
}

/* -------------------------------------------------------------------------- */
/*                                  HORÁRIOS                                  */
/* -------------------------------------------------------------------------- */

export async function saveBusinessHoursAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const rows = [];

  for (let weekday = 0; weekday < 7; weekday += 1) {
    const openTime = String(formData.get(`open-${weekday}`) ?? "09:00");
    const closeTime = String(formData.get(`close-${weekday}`) ?? "19:00");
    const breakStartTime = String(formData.get(`breakStart-${weekday}`) ?? "");
    const breakEndTime = String(formData.get(`breakEnd-${weekday}`) ?? "");

    const parsed = businessHoursSchema.safeParse({
      weekday,
      isOpen: checkbox(formData, `isOpen-${weekday}`),
      openMinutes: timeToMinutes(openTime),
      closeMinutes: timeToMinutes(closeTime),
      breakStartMinutes: breakStartTime ? timeToMinutes(breakStartTime) : null,
      breakEndMinutes: breakEndTime ? timeToMinutes(breakEndTime) : null,
    });

    if (!parsed.success) {
      return { error: `Horário inválido em ${weekday}. Confira os campos.` };
    }
    if (parsed.data.isOpen && parsed.data.closeMinutes <= parsed.data.openMinutes) {
      return { error: "O horário de fechamento precisa ser depois da abertura." };
    }
    const hasBreak = parsed.data.breakStartMinutes !== null && parsed.data.breakEndMinutes !== null;
    if (hasBreak && parsed.data.breakEndMinutes! <= parsed.data.breakStartMinutes!) {
      return { error: "O intervalo de almoço está inválido." };
    }
    rows.push(parsed.data);
  }

  await prisma.$transaction(
    rows.map((row) =>
      prisma.businessHours.upsert({
        where: {
          establishmentId_weekday: { establishmentId: establishment.id, weekday: row.weekday },
        },
        update: {
          isOpen: row.isOpen,
          openMinutes: row.openMinutes,
          closeMinutes: row.closeMinutes,
          breakStartMinutes: row.breakStartMinutes ?? null,
          breakEndMinutes: row.breakEndMinutes ?? null,
        },
        create: {
          establishmentId: establishment.id,
          weekday: row.weekday,
          isOpen: row.isOpen,
          openMinutes: row.openMinutes,
          closeMinutes: row.closeMinutes,
          breakStartMinutes: row.breakStartMinutes ?? null,
          breakEndMinutes: row.breakEndMinutes ?? null,
        },
      }),
    ),
  );

  revalidateTenant(establishment.slug);
  revalidatePath("/admin/horarios");
  return { ok: true, message: "Horários de funcionamento salvos." };
}

export async function saveBookingRulesAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const parsed = bookingRulesSchema.safeParse({
    slotIntervalMinutes: formData.get("slotIntervalMinutes"),
    minAdvanceMinutes: formData.get("minAdvanceMinutes"),
    maxAdvanceDays: formData.get("maxAdvanceDays"),
    cancellationWindowHours: formData.get("cancellationWindowHours"),
    reminderHoursBefore: formData.get("reminderHoursBefore"),
    autoConfirm: checkbox(formData, "autoConfirm"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Confira as regras." };
  }

  await prisma.establishment.update({
    where: { id: establishment.id },
    data: parsed.data,
  });

  revalidateTenant(establishment.slug);
  revalidatePath("/admin/horarios");
  return { ok: true, message: "Regras de agendamento atualizadas." };
}

export async function addBlockedDateAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const parsed = blockedDateSchema.safeParse({
    date: formData.get("date"),
    reason: formData.get("reason") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Data inválida." };

  const existing = await prisma.blockedDate.findUnique({
    where: {
      establishmentId_date: {
        establishmentId: establishment.id,
        date: parseDateKey(parsed.data.date),
      },
    },
  });
  if (existing) return { error: "Este dia já está bloqueado." };

  await prisma.blockedDate.create({
    data: {
      establishmentId: establishment.id,
      date: parseDateKey(parsed.data.date),
      reason: parsed.data.reason || null,
    },
  });

  revalidateTenant(establishment.slug);
  revalidatePath("/admin/horarios");
  return { ok: true, message: "Dia bloqueado." };
}

export async function removeBlockedDateAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await prisma.blockedDate.deleteMany({ where: { id, establishmentId: establishment.id } });
  revalidateTenant(establishment.slug);
  revalidatePath("/admin/horarios");
  return { ok: true, message: "Bloqueio removido." };
}

export async function addBlockedSlotAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const parsed = blockedSlotSchema.safeParse({
    date: formData.get("date"),
    startMinutes: timeToMinutes(String(formData.get("start") ?? "")),
    endMinutes: timeToMinutes(String(formData.get("end") ?? "")),
    reason: formData.get("reason") ?? "",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Horário inválido." };

  await prisma.blockedSlot.create({
    data: {
      establishmentId: establishment.id,
      date: parseDateKey(parsed.data.date),
      startMinutes: parsed.data.startMinutes,
      endMinutes: parsed.data.endMinutes,
      reason: parsed.data.reason || null,
    },
  });

  revalidateTenant(establishment.slug);
  revalidatePath("/admin/horarios");
  return { ok: true, message: "Horário bloqueado." };
}

export async function removeBlockedSlotAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  await prisma.blockedSlot.deleteMany({ where: { id, establishmentId: establishment.id } });
  revalidateTenant(establishment.slug);
  revalidatePath("/admin/horarios");
  return { ok: true, message: "Bloqueio removido." };
}

/* -------------------------------------------------------------------------- */
/*                                  IDENTIDADE                                */
/* -------------------------------------------------------------------------- */

export async function saveBrandingAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const parsed = brandingSchema.safeParse({
    name: formData.get("name"),
    tagline: formData.get("tagline"),
    description: formData.get("description") ?? "",
    logoUrl: formData.get("logoUrl") ?? "",
    primaryColor: formData.get("primaryColor"),
    secondaryColor: formData.get("secondaryColor"),
    softColor: formData.get("softColor"),
    phone: formData.get("phone") ?? "",
    whatsapp: formData.get("whatsapp") ?? "",
    address: formData.get("address") ?? "",
    instagram: formData.get("instagram") ?? "",
    timezone: formData.get("timezone") ?? "America/Sao_Paulo",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Confira os dados." };
  }

  await prisma.establishment.update({
    where: { id: establishment.id },
    data: {
      ...parsed.data,
      description: parsed.data.description || null,
      logoUrl: parsed.data.logoUrl || null,
      phone: parsed.data.phone || null,
      whatsapp: parsed.data.whatsapp || null,
      address: parsed.data.address || null,
      instagram: parsed.data.instagram || null,
    },
  });

  revalidateTenant(establishment.slug);
  revalidatePath("/admin/config");
  return { ok: true, message: "Identidade visual atualizada." };
}

/* -------------------------------------------------------------------------- */
/*                              AGENDAMENTOS                                   */
/* -------------------------------------------------------------------------- */

export async function updateAppointmentStatusAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const parsed = appointmentStatusSchema.safeParse(formData.get("status"));
  const appointmentId = String(formData.get("appointmentId") ?? "");
  if (!parsed.success || !appointmentId) return { error: "Ação inválida." };

  try {
    await updateAppointmentStatus({
      appointmentId,
      establishmentId: establishment.id,
      status: parsed.data,
    });
    revalidateTenant(establishment.slug);
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/agendamentos");
    return { ok: true, message: "Agendamento atualizado." };
  } catch (error) {
    if (error instanceof BookingError) return { error: error.message };
    return { error: "Não foi possível atualizar o agendamento." };
  }
}

export async function cancelAppointmentAdminAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const appointmentId = String(formData.get("appointmentId") ?? "");
  const reason = String(formData.get("reason") ?? "");
  try {
    await cancelAppointmentByAdmin({
      appointmentId,
      establishmentId: establishment.id,
      reason,
    });
    revalidateTenant(establishment.slug);
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/agendamentos");
    return { ok: true, message: "Agendamento cancelado." };
  } catch (error) {
    if (error instanceof BookingError) return { error: error.message };
    return { error: "Não foi possível cancelar o agendamento." };
  }
}

export async function rescheduleAppointmentAdminAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const parsed = adminRescheduleSchema.safeParse({
    appointmentId: formData.get("appointmentId"),
    serviceId: formData.get("serviceId"),
    date: formData.get("date"),
    startMinutes: timeToMinutes(String(formData.get("time") ?? "09:00")),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Confira a data e o horário." };

  try {
    await rescheduleAppointmentByAdmin({
      appointmentId: parsed.data.appointmentId,
      establishmentId: establishment.id,
      serviceId: parsed.data.serviceId,
      date: parsed.data.date,
      startMinutes: parsed.data.startMinutes,
    });
    revalidateTenant(establishment.slug);
    revalidatePath("/admin/agenda");
    revalidatePath("/admin/agendamentos");
    return { ok: true, message: "Agendamento remarcado." };
  } catch (error) {
    if (error instanceof BookingError) return { error: error.message };
    return { error: "Não foi possível remarcar o agendamento." };
  }
}

export async function approveRescheduleAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const requestId = String(formData.get("requestId") ?? "");
  try {
    await approveRescheduleRequest({ requestId, establishmentId: establishment.id });
    revalidateTenant(establishment.slug);
    revalidatePath("/admin/agenda");
    return { ok: true, message: "Reagendamento aprovado e horário atualizado." };
  } catch (error) {
    const message =
      error instanceof BookingError ? error.message : "Não foi possível aprovar o reagendamento.";
    return { error: message };
  }
}

export async function rejectRescheduleAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const requestId = String(formData.get("requestId") ?? "");
  try {
    await rejectRescheduleRequest({ requestId, establishmentId: establishment.id });
    revalidatePath("/admin/agenda");
    return { ok: true, message: "Solicitação recusada." };
  } catch (error) {
    const message = error instanceof BookingError ? error.message : "Não foi possível recusar.";
    return { error: message };
  }
}

export async function sendRemindersAction(
  _prevState: FormActionState,
): Promise<FormActionState> {
  void _prevState;
  const { establishment } = await requireAdmin();
  const config = getWhatsAppConfig();
  if (!config.configured) {
    return {
      error:
        "A integração com WhatsApp não está configurada. Nenhuma mensagem foi enviada. Veja as instruções em Notificações.",
    };
  }

  const todayKey = todayKeyInTimeZone(establishment.timezone);
  const tomorrowKey = addDaysKey(todayKey, 1);
  const appointments = await prisma.appointment.findMany({
    where: {
      establishmentId: establishment.id,
      date: parseDateKey(tomorrowKey),
      status: { in: ["PENDING", "CONFIRMED"] },
      reminderSentAt: null,
    },
    select: { id: true },
  });

  for (const appointment of appointments) {
    await sendReminderForAppointment(appointment.id, establishment.id).catch(() => undefined);
  }

  revalidatePath("/admin/notificacoes");
  return {
    ok: true,
    message:
      appointments.length === 0
        ? "Nenhum lembrete pendente para amanhã."
        : `${appointments.length} lembrete(s) processado(s).`,
  };
}
