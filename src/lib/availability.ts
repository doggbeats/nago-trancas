import "server-only";

import type { AppointmentStatus, BlockedSlot, BusinessHours } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  addDaysKey,
  monthDateKeys,
  minutesNowInTimeZone,
  parseDateKey,
  timeToMinutes,
  todayKeyInTimeZone,
  weekdayOf,
  type DateKey,
} from "@/lib/time";

export const ACTIVE_APPOINTMENT_STATUSES: AppointmentStatus[] = ["PENDING", "CONFIRMED"];

export type SlotReason = "PAST" | "BOOKED" | "BREAK" | "BLOCKED" | "CLOSED" | "OUTSIDE_WINDOW";

export type AvailabilitySlot = {
  startMinutes: number;
  endMinutes: number;
  time: string;
  available: boolean;
  reason?: SlotReason;
};

export type MonthAvailability = Record<
  DateKey,
  { availableCount: number; isOpen: boolean; blocked: boolean; inWindow: boolean }
>;

export type AvailabilityConfig = {
  timezone: string;
  slotIntervalMinutes: number;
  minAdvanceMinutes: number;
  maxAdvanceDays: number;
  businessHours: Pick<
    BusinessHours,
    "weekday" | "isOpen" | "openMinutes" | "closeMinutes" | "breakStartMinutes" | "breakEndMinutes"
  >[];
};

export type ServiceConfig = {
  durationMinutes: number;
};

type AppointmentInterval = {
  startMinutes: number;
  endMinutes: number;
};

type BlockedSlotInterval = Pick<BlockedSlot, "startMinutes" | "endMinutes">;

function overlaps(startA: number, endA: number, startB: number, endB: number): boolean {
  return startA < endB && endA > startB;
}

function daysBetween(startKey: DateKey, endKey: DateKey): number {
  return Math.round((parseDateKey(endKey).getTime() - parseDateKey(startKey).getTime()) / 86_400_000);
}

export function isDateInBookingWindow(
  dateKey: DateKey,
  todayKey: DateKey,
  maxAdvanceDays: number,
): boolean {
  const diff = daysBetween(todayKey, dateKey);
  return diff >= 0 && diff <= maxAdvanceDays;
}

type BuildSlotsInput = {
  dateKey: DateKey;
  todayKey: DateKey;
  nowMinutes: number;
  config: AvailabilityConfig;
  service: ServiceConfig;
  appointments: AppointmentInterval[];
  blockedDate?: boolean;
  blockedSlots?: BlockedSlotInterval[];
};

export function buildSlotsForDate({
  dateKey,
  todayKey,
  nowMinutes,
  config,
  service,
  appointments,
  blockedDate = false,
  blockedSlots = [],
}: BuildSlotsInput): AvailabilitySlot[] {
  const weekday = weekdayOf(dateKey);
  const hours = config.businessHours.find((item) => item.weekday === weekday);

  const inWindow = isDateInBookingWindow(dateKey, todayKey, config.maxAdvanceDays);
  if (!inWindow) return [];
  if (!hours || !hours.isOpen) return [];
  if (blockedDate) return [];

  const slots: AvailabilitySlot[] = [];
  const duration = Math.max(service.durationMinutes, 5);
  const interval = Math.max(config.slotIntervalMinutes, 5);
  const lastStart = hours.closeMinutes - duration;

  for (let start = hours.openMinutes; start <= lastStart; start += interval) {
    const end = start + duration;
    let reason: SlotReason | undefined;

    if (dateKey === todayKey && start < nowMinutes + config.minAdvanceMinutes) {
      reason = "PAST";
    } else if (
      hours.breakStartMinutes !== null &&
      hours.breakEndMinutes !== null &&
      overlaps(start, end, hours.breakStartMinutes, hours.breakEndMinutes)
    ) {
      reason = "BREAK";
    } else if (blockedSlots.some((blocked) => overlaps(start, end, blocked.startMinutes, blocked.endMinutes))) {
      reason = "BLOCKED";
    } else if (appointments.some((appointment) => overlaps(start, end, appointment.startMinutes, appointment.endMinutes))) {
      reason = "BOOKED";
    }

    slots.push({
      startMinutes: start,
      endMinutes: end,
      time: `${String(Math.floor(start / 60)).padStart(2, "0")}:${String(start % 60).padStart(2, "0")}`,
      available: reason === undefined,
      reason,
    });
  }

  return slots;
}

export async function getSlotsForDate(
  establishmentId: string,
  config: AvailabilityConfig,
  service: ServiceConfig,
  dateKey: DateKey,
): Promise<AvailabilitySlot[]> {
  const date = parseDateKey(dateKey);
  const todayKey = todayKeyInTimeZone(config.timezone);
  const nowMinutes = minutesNowInTimeZone(config.timezone);

  const [appointments, blockedDate, blockedSlots] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        establishmentId,
        date,
        status: { in: ACTIVE_APPOINTMENT_STATUSES },
      },
      select: { startMinutes: true, endMinutes: true },
    }),
    prisma.blockedDate.findFirst({
      where: { establishmentId, date },
      select: { id: true },
    }),
    prisma.blockedSlot.findMany({
      where: { establishmentId, date },
      select: { startMinutes: true, endMinutes: true },
    }),
  ]);

  return buildSlotsForDate({
    dateKey,
    todayKey,
    nowMinutes,
    config,
    service,
    appointments,
    blockedDate: Boolean(blockedDate),
    blockedSlots,
  });
}

export async function getMonthAvailability(
  establishmentId: string,
  config: AvailabilityConfig,
  service: ServiceConfig,
  year: number,
  month: number,
): Promise<MonthAvailability> {
  const dateKeys = monthDateKeys(year, month);
  if (dateKeys.length === 0) return {};

  const start = parseDateKey(dateKeys[0]);
  const end = parseDateKey(dateKeys[dateKeys.length - 1]);
  const todayKey = todayKeyInTimeZone(config.timezone);
  const nowMinutes = minutesNowInTimeZone(config.timezone);

  const [appointments, blockedDates, blockedSlots] = await Promise.all([
    prisma.appointment.findMany({
      where: {
        establishmentId,
        date: { gte: start, lte: end },
        status: { in: ACTIVE_APPOINTMENT_STATUSES },
      },
      select: { date: true, startMinutes: true, endMinutes: true },
    }),
    prisma.blockedDate.findMany({
      where: { establishmentId, date: { gte: start, lte: end } },
      select: { date: true },
    }),
    prisma.blockedSlot.findMany({
      where: { establishmentId, date: { gte: start, lte: end } },
      select: { date: true, startMinutes: true, endMinutes: true },
    }),
  ]);

  const appointmentsByDate = new Map<string, AppointmentInterval[]>();
  for (const appointment of appointments) {
    const key = appointment.date.toISOString().slice(0, 10);
    const list = appointmentsByDate.get(key) ?? [];
    list.push({ startMinutes: appointment.startMinutes, endMinutes: appointment.endMinutes });
    appointmentsByDate.set(key, list);
  }

  const blockedDateKeys = new Set(blockedDates.map((item) => item.date.toISOString().slice(0, 10)));
  const blockedSlotsByDate = new Map<string, BlockedSlotInterval[]>();
  for (const blocked of blockedSlots) {
    const key = blocked.date.toISOString().slice(0, 10);
    const list = blockedSlotsByDate.get(key) ?? [];
    list.push({ startMinutes: blocked.startMinutes, endMinutes: blocked.endMinutes });
    blockedSlotsByDate.set(key, list);
  }

  const result: MonthAvailability = {};

  for (const dateKey of dateKeys) {
    const inWindow = isDateInBookingWindow(dateKey, todayKey, config.maxAdvanceDays);
    const hours = config.businessHours.find((item) => item.weekday === weekdayOf(dateKey));
    const isOpen = Boolean(hours?.isOpen) && inWindow && !blockedDateKeys.has(dateKey);

    if (!isOpen) {
      result[dateKey] = {
        availableCount: 0,
        isOpen: false,
        blocked: blockedDateKeys.has(dateKey),
        inWindow,
      };
      continue;
    }

    const slots = buildSlotsForDate({
      dateKey,
      todayKey,
      nowMinutes,
      config,
      service,
      appointments: appointmentsByDate.get(dateKey) ?? [],
      blockedDate: blockedDateKeys.has(dateKey),
      blockedSlots: blockedSlotsByDate.get(dateKey) ?? [],
    });

    result[dateKey] = {
      availableCount: slots.filter((slot) => slot.available).length,
      isOpen: true,
      blocked: blockedDateKeys.has(dateKey),
      inWindow,
    };
  }

  return result;
}

export function findFirstAvailableDate(availability: MonthAvailability): DateKey | null {
  for (const [dateKey, day] of Object.entries(availability)) {
    if (day.availableCount > 0) return dateKey;
  }
  return null;
}

export async function findNextAvailableDate(
  establishmentId: string,
  config: AvailabilityConfig,
  service: ServiceConfig,
  fromDateKey: DateKey,
): Promise<DateKey | null> {
  const maxDateKey = addDaysKey(fromDateKey, Math.min(config.maxAdvanceDays, 365));
  let cursor = fromDateKey;
  while (cursor <= maxDateKey) {
    const date = parseDateKey(cursor);
    const availability = await getMonthAvailability(
      establishmentId,
      config,
      service,
      date.getUTCFullYear(),
      date.getUTCMonth() + 1,
    );
    const found = Object.entries(availability).find(
      ([key, value]) => key >= fromDateKey && value.availableCount > 0,
    );
    if (found) return found[0];
    const nextMonth = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 1));
    cursor = nextMonth.toISOString().slice(0, 10);
  }
  return null;
}

export function timeRangeLabel(startMinutes: number, endMinutes: number): string {
  const format = (minutes: number) =>
    `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
  return `${format(startMinutes)} — ${format(endMinutes)}`;
}

export function slotStartMinutes(time: string): number {
  return timeToMinutes(time);
}
