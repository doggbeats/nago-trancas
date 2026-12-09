import "server-only";

import { cache } from "react";
import { notFound } from "next/navigation";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";

export const publicTenantInclude = {
  services: {
    where: { active: true },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  },
  businessHours: { orderBy: { weekday: "asc" } },
} satisfies Prisma.EstablishmentInclude;

export type PublicTenant = Awaited<ReturnType<typeof getTenantBySlug>>;

export const getTenantBySlug = cache(async (slug: string) => {
  return prisma.establishment.findUnique({
    where: { slug },
    include: publicTenantInclude,
  });
});

export async function requireTenantBySlug(slug: string) {
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();
  return tenant;
}

export const getDefaultTenant = cache(async () => {
  const configured = process.env.DEFAULT_TENANT_SLUG;
  if (configured) {
    const tenant = await getTenantBySlug(configured);
    if (tenant) return tenant;
  }
  return prisma.establishment.findFirst({
    orderBy: [{ isDemo: "desc" }, { createdAt: "asc" }],
    include: publicTenantInclude,
  });
});

/** Remove dados que não devem chegar ao navegador do visitante. */
export function toPublicTenant(tenant: NonNullable<PublicTenant>) {
  return {
    id: tenant.id,
    slug: tenant.slug,
    name: tenant.name,
    tagline: tenant.tagline,
    description: tenant.description,
    logoUrl: tenant.logoUrl,
    primaryColor: tenant.primaryColor,
    secondaryColor: tenant.secondaryColor,
    softColor: tenant.softColor,
    phone: tenant.phone,
    whatsapp: tenant.whatsapp,
    address: tenant.address,
    instagram: tenant.instagram,
    timezone: tenant.timezone,
    minAdvanceMinutes: tenant.minAdvanceMinutes,
    maxAdvanceDays: tenant.maxAdvanceDays,
    cancellationWindowHours: tenant.cancellationWindowHours,
    slotIntervalMinutes: tenant.slotIntervalMinutes,
    autoConfirm: tenant.autoConfirm,
    services: tenant.services,
    businessHours: tenant.businessHours,
  };
}

export type PublicTenantData = ReturnType<typeof toPublicTenant>;
