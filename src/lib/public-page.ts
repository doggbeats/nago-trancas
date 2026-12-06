import "server-only";

import { notFound } from "next/navigation";
import {
  findFirstAvailableDate,
  getMonthAvailability,
  getSlotsForDate,
  type MonthAvailability,
} from "@/lib/availability";
import { getTenantBySlug } from "@/lib/tenant";
import { toPublicTenant, type PublicTenantData } from "@/lib/tenant";
import {
  currentMonthInTimeZone,
  shiftMonth,
  todayKeyInTimeZone,
  type DateKey,
} from "@/lib/time";

export type PublicBookingData = {
  tenant: PublicTenantData;
  todayKey: DateKey;
  initialServiceId: string;
  initialYear: number;
  initialMonth: number;
  initialAvailability: MonthAvailability;
  initialDate: DateKey | null;
  initialSlots: Awaited<ReturnType<typeof getSlotsForDate>>;
};

export async function buildPublicBookingData(
  tenant: NonNullable<Awaited<ReturnType<typeof getTenantBySlug>>>,
): Promise<PublicBookingData> {
  const publicTenant = toPublicTenant(tenant);
  if (tenant.services.length === 0) {
    notFound();
  }

  const service = tenant.services[0];
  const config = {
    timezone: tenant.timezone,
    slotIntervalMinutes: tenant.slotIntervalMinutes,
    minAdvanceMinutes: tenant.minAdvanceMinutes,
    maxAdvanceDays: tenant.maxAdvanceDays,
    businessHours: tenant.businessHours,
  };

  const todayKey = todayKeyInTimeZone(tenant.timezone);
  const current = currentMonthInTimeZone(tenant.timezone);

  let year = current.year;
  let month = current.month;
  let availability = await getMonthAvailability(tenant.id, config, service, year, month);
  let selectedDate = findFirstAvailableDate(availability);

  // Se o mês atual está lotado, procura o próximo mês com vaga.
  for (let attempt = 0; attempt < 3 && !selectedDate; attempt += 1) {
    const next = shiftMonth(year, month, 1);
    year = next.year;
    month = next.month;
    availability = await getMonthAvailability(tenant.id, config, service, year, month);
    selectedDate = findFirstAvailableDate(availability);
  }

  const slots = selectedDate
    ? await getSlotsForDate(tenant.id, config, service, selectedDate)
    : [];

  return {
    tenant: publicTenant,
    todayKey,
    initialServiceId: service.id,
    initialYear: year,
    initialMonth: month,
    initialAvailability: availability,
    initialDate: selectedDate,
    initialSlots: slots,
  };
}

export async function getPublicBookingPageData(slug: string): Promise<PublicBookingData> {
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();
  return buildPublicBookingData(tenant);
}
