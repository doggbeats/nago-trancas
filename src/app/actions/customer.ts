"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { BookingError, cancelAppointmentByCustomer, requestReschedule } from "@/lib/bookings";
import { requireCustomer } from "@/lib/session";
import { timeToMinutes } from "@/lib/time";
import {
  cancelAppointmentSchema,
  profileSchema,
  rescheduleRequestSchema,
} from "@/lib/validation";

export type FormActionState = {
  ok?: boolean;
  message?: string;
  error?: string;
};

export async function updateProfileAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const customer = await requireCustomer();
  const parsed = profileSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email") ?? "",
    phone: formData.get("phone"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Confira os dados informados." };
  }

  const conflict = await prisma.customer.findFirst({
    where: {
      establishmentId: customer.establishmentId,
      phone: parsed.data.phone,
      id: { not: customer.id },
    },
    select: { id: true },
  });
  if (conflict) {
    return { error: "Este WhatsApp já está cadastrado para outro cliente." };
  }

  await prisma.customer.update({
    where: { id: customer.id },
    data: {
      name: parsed.data.name,
      email: parsed.data.email || null,
      phone: parsed.data.phone,
    },
  });

  revalidatePath("/perfil");
  revalidatePath("/minha-conta");
  return { ok: true, message: "Seus dados foram atualizados." };
}

export async function cancelMyAppointmentAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const customer = await requireCustomer();
  const parsed = cancelAppointmentSchema.safeParse({
    appointmentId: formData.get("appointmentId"),
    reason: formData.get("reason") ?? "",
  });

  if (!parsed.success) {
    return { error: "Não foi possível identificar o agendamento." };
  }

  try {
    await cancelAppointmentByCustomer({
      appointmentId: parsed.data.appointmentId,
      customerId: customer.id,
      reason: parsed.data.reason,
    });
    revalidatePath("/minha-conta");
    revalidatePath("/");
    return { ok: true, message: "Agendamento cancelado." };
  } catch (error) {
    if (error instanceof BookingError) return { error: error.message };
    return { error: "Não foi possível cancelar agora. Tente novamente." };
  }
}

export async function requestRescheduleAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const customer = await requireCustomer();
  const requestedTime = String(formData.get("requestedTime") ?? "");
  const parsed = rescheduleRequestSchema.safeParse({
    appointmentId: formData.get("appointmentId"),
    requestedDate: formData.get("requestedDate"),
    requestedStartMinutes: requestedTime ? timeToMinutes(requestedTime) : NaN,
    message: formData.get("message") ?? "",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Confira a data e o horário." };
  }

  try {
    await requestReschedule({
      appointmentId: parsed.data.appointmentId,
      customerId: customer.id,
      requestedDate: parsed.data.requestedDate,
      requestedStartMinutes: parsed.data.requestedStartMinutes,
      message: parsed.data.message,
    });
    revalidatePath("/minha-conta");
    return {
      ok: true,
      message: "Solicitação enviada. O estabelecimento vai confirmar a alteração.",
    };
  } catch (error) {
    if (error instanceof BookingError) return { error: error.message };
    return { error: "Não foi possível enviar a solicitação agora." };
  }
}
