import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import type { UserRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  LAST_BOOKING_COOKIE,
  LAST_BOOKING_MAX_AGE,
} from "@/lib/last-booking";
import { normalizeCode } from "@/lib/utils";

const ADMIN_COOKIE = "agenda_admin";
const CLIENT_COOKIE = "agenda_client";
const ISSUER = "agenda-studio";

function getSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET não configurado. Defina uma chave segura antes do deploy.");
    }
    return new TextEncoder().encode("dev-only-insecure-secret-agenda-studio");
  }
  return new TextEncoder().encode(secret);
}

function cookieSecure(): boolean {
  if (process.env.SESSION_COOKIE_SECURE === "false") return false;
  if (process.env.SESSION_COOKIE_SECURE === "true") return true;
  return process.env.NODE_ENV === "production";
}

export type AdminSession = {
  kind: "admin";
  userId: string;
  establishmentId: string;
  role: UserRole;
  name: string;
  email: string;
};

export type CustomerSession = {
  kind: "client";
  customerId: string;
  establishmentId: string;
  name: string;
};

type SessionPayload = AdminSession | CustomerSession;

async function signSession(payload: SessionPayload, days: number): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setIssuer(ISSUER)
    .setExpirationTime(`${days}d`)
    .sign(getSecret());
}

async function verifySession<T extends SessionPayload>(
  token: string,
  expectedKind: T["kind"],
): Promise<T | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret(), { issuer: ISSUER });
    if (payload.kind !== expectedKind) return null;
    return payload as unknown as T;
  } catch {
    return null;
  }
}

function baseCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    secure: cookieSecure(),
    sameSite: "lax" as const,
    path: "/",
    maxAge,
  };
}

/* -------------------------------------------------------------------------- */
/*                                 ADMIN                                      */
/* -------------------------------------------------------------------------- */

export async function createAdminSessionToken(user: {
  id: string;
  establishmentId: string;
  role: UserRole;
  name: string;
  email: string;
}): Promise<string> {
  return signSession(
    {
      kind: "admin",
      userId: user.id,
      establishmentId: user.establishmentId,
      role: user.role,
      name: user.name,
      email: user.email,
    },
    7,
  );
}

export async function setAdminSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_COOKIE, token, baseCookieOptions(60 * 60 * 24 * 7));
}

export async function clearAdminSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_COOKIE, "", { ...baseCookieOptions(0), maxAge: 0 });
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const store = await cookies();
  const token = store.get(ADMIN_COOKIE)?.value;
  if (!token) return null;
  return verifySession<AdminSession>(token, "admin");
}

export type AdminContext = {
  session: AdminSession;
  user: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
  };
  establishment: Awaited<ReturnType<typeof findEstablishmentForAdmin>>;
};

async function findEstablishmentForAdmin(establishmentId: string) {
  return prisma.establishment.findUniqueOrThrow({ where: { id: establishmentId } });
}

/** Garante uma sessão administrativa válida e retorna o contexto do tenant. */
export async function requireAdmin(): Promise<AdminContext> {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");

  const user = await prisma.user.findFirst({
    where: {
      id: session.userId,
      establishmentId: session.establishmentId,
      active: true,
      role: "OWNER",
    },
    select: { id: true, name: true, email: true, role: true, establishmentId: true },
  });

  if (!user) {
    redirect("/admin/login");
  }

  const establishment = await findEstablishmentForAdmin(user.establishmentId);

  return {
    session: { ...session, establishmentId: user.establishmentId },
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    establishment,
  };
}

/* -------------------------------------------------------------------------- */
/*                                 CLIENTE                                    */
/* -------------------------------------------------------------------------- */

export async function createCustomerSessionToken(customer: {
  id: string;
  establishmentId: string;
  name: string;
}): Promise<string> {
  return signSession(
    {
      kind: "client",
      customerId: customer.id,
      establishmentId: customer.establishmentId,
      name: customer.name,
    },
    30,
  );
}

export async function setCustomerSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(CLIENT_COOKIE, token, baseCookieOptions(60 * 60 * 24 * 30));
}

export async function clearCustomerSessionCookie(): Promise<void> {
  const store = await cookies();
  store.set(CLIENT_COOKIE, "", { ...baseCookieOptions(0), maxAge: 0 });
}

export async function getCustomerSession(): Promise<CustomerSession | null> {
  const store = await cookies();
  const token = store.get(CLIENT_COOKIE)?.value;
  if (!token) return null;
  return verifySession<CustomerSession>(token, "client");
}

export async function getCurrentCustomer() {
  const session = await getCustomerSession();
  if (!session) return null;

  return prisma.customer.findFirst({
    where: { id: session.customerId, establishmentId: session.establishmentId },
    include: { establishment: true },
  });
}

/* -------------------------------------------------------------------------- */
/*                          ÚLTIMO AGENDAMENTO SALVO                          */
/* -------------------------------------------------------------------------- */

/** Guarda o código do último agendamento para consulta sem login. */
export async function setLastBookingCookie(code: string): Promise<void> {
  const store = await cookies();
  store.set(LAST_BOOKING_COOKIE, normalizeCode(code), {
    httpOnly: false,
    secure: cookieSecure(),
    sameSite: "lax",
    path: "/",
    maxAge: LAST_BOOKING_MAX_AGE,
  });
}

export async function getLastBookingCode(): Promise<string | null> {
  const store = await cookies();
  const code = store.get(LAST_BOOKING_COOKIE)?.value;
  if (!code) return null;
  const normalized = normalizeCode(code);
  return normalized.length > 0 ? normalized : null;
}

export async function requireCustomer() {
  const customer = await getCurrentCustomer();
  if (!customer) redirect("/minha-conta");
  return customer;
}
