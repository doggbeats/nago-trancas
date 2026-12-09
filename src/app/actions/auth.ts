"use server";

import type { UserRole } from "@prisma/client";
import { compare } from "bcryptjs";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { clientIpFromHeaders, rateLimit } from "@/lib/rate-limit";
import {
  clearAdminSessionCookie,
  clearCustomerSessionCookie,
  createAdminSessionToken,
  createCustomerSessionToken,
  setAdminSessionCookie,
  setCustomerSessionCookie,
  setLastBookingCookie,
} from "@/lib/session";
import { customerLookupSchema, loginSchema } from "@/lib/validation";
import { normalizeCode, normalizePhone } from "@/lib/utils";

export type AuthActionState = { error?: string };

export async function loginAdminAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const requestHeaders = await headers();
  const ip = clientIpFromHeaders(requestHeaders);
  const limit = rateLimit(`login:${ip}:${parsed.data.email}`, 8, 15 * 60 * 1000);
  if (!limit.success) {
    return { error: "Muitas tentativas. Aguarde alguns minutos e tente novamente." };
  }

  let user: {
    id: string;
    establishmentId: string;
    name: string;
    email: string;
    role: UserRole;
    passwordHash: string;
    active: boolean;
  } | null = null;
  let passwordOk = false;
  try {
    user = await prisma.user.findUnique({
      where: { email: parsed.data.email },
      select: {
        id: true,
        establishmentId: true,
        name: true,
        email: true,
        role: true,
        passwordHash: true,
        active: true,
      },
    });
    passwordOk = user ? await compare(parsed.data.password, user.passwordHash) : false;
  } catch {
    return { error: "Não foi possível validar seu acesso agora. Tente novamente." };
  }

  if (!user || !passwordOk || !user.active || user.role !== "OWNER") {
    return { error: "E-mail ou senha incorretos." };
  }

  try {
    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const token = await createAdminSessionToken({
      id: user.id,
      establishmentId: user.establishmentId,
      role: user.role,
      name: user.name,
      email: user.email,
    });
    await setAdminSessionCookie(token);
  } catch (error) {
    console.error("Erro ao iniciar sessão admin:", error);
    return { error: "Não foi possível iniciar sua sessão agora. Tente novamente." };
  }

  redirect("/admin");
}

export async function logoutAdminAction(): Promise<void> {
  await clearAdminSessionCookie();
  redirect("/admin/login");
}

export async function customerAccessAction(
  _prevState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  const parsed = customerLookupSchema.safeParse({
    phone: formData.get("phone"),
    code: formData.get("code"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Dados inválidos." };
  }

  const requestHeaders = await headers();
  const ip = clientIpFromHeaders(requestHeaders);
  const limit = rateLimit(`client-access:${ip}`, 10, 15 * 60 * 1000);
  if (!limit.success) {
    return { error: "Muitas tentativas. Aguarde alguns minutos." };
  }

  const code = normalizeCode(parsed.data.code);
  const appointment = await prisma.appointment.findUnique({
    where: { code },
    include: { customer: true },
  });

  const phone = normalizePhone(parsed.data.phone);
  if (!appointment || appointment.customer.phone !== phone) {
    return { error: "Não encontramos um agendamento com esses dados. Confira o código e o WhatsApp." };
  }

  const token = await createCustomerSessionToken({
    id: appointment.customer.id,
    establishmentId: appointment.customer.establishmentId,
    name: appointment.customer.name,
  });
  await setCustomerSessionCookie(token);
  await setLastBookingCookie(appointment.code);

  redirect("/minha-conta");
}

export async function logoutCustomerAction(): Promise<void> {
  await clearCustomerSessionCookie();
  redirect("/minha-conta");
}
