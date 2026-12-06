import "server-only";

import type { AppointmentStatus, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  ACTIVE_APPOINTMENT_STATUSES,
  buildSlotsForDate,
  isDateInBookingWindow,
  type AvailabilityConfig,
} from "@/lib/availability";
import { notifyAppointmentRecord } from "@/lib/notifications";
import {
  minutesNowInTimeZone,
  parseDateKey,
  todayKeyInTimeZone,
  zonedToUtc,
  type DateKey,
} from "@/lib/time";
import { generatePublicCode, normalizePhone } from "@/lib/utils";
import type { BookingInput } from "@/lib/validation";

export class BookingError extends Error {
  code: string;
  status: number;

  constructor(code: string, message: string, status = 400) {
    super(message);
    this.code = code;
    this.status = status;
  }
}

export class SlotUnavailableError extends BookingError {
  constructor(message = "Este horário não está mais disponível. Escolha outro horário.") {
    super("SLOT_UNAVAILABLE", message, 409);
  }
}

const appointmentInclude = {
  service: true,
  customer: true,
  establishment: true,
} as const;

export type AppointmentWithRelations = Prisma.AppointmentGetPayload<{
  include: typeof appointmentInclude;
}>;

function configFromEstablishment(establishment: {
  timezone: string;
  slotIntervalMinutes: number;
  minAdvanceMinutes: number;
  maxAdvanceDays: number;
  businessHours: AvailabilityConfig["businessHours"];
}): AvailabilityConfig {
  return {
    timezone: establishment.timezone,
    slotIntervalMinutes: establishment.slotIntervalMinutes,
    minAdvanceMinutes: establishment.minAdvanceMinutes,
    maxAdvanceDays: establishment.maxAdvanceDays,
    businessHours: establishment.businessHours,
  };
}

export async function loadAvailabilityForBooking(
  tx: Prisma.TransactionClient,
  establishmentId: string,
  dateKey: DateKey,
  options?: { excludeAppointmentId?: string },
) {
  const date = parseDateKey(dateKey);
  const [appointments, blockedDate, blockedSlots] = await Promise.all([
    tx.appointment.findMany({
      where: {
        establishmentId,
        date,
        status: { in: ACTIVE_APPOINTMENT_STATUSES },
        ...(options?.excludeAppointmentId ? { id: { not: options.excludeAppointmentId } } : {}),
      },
      select: { startMinutes: true, endMinutes: true },
    }),
    tx.blockedDate.findFirst({ where: { establishmentId, date }, select: { id: true } }),
    tx.blockedSlot.findMany({
      where: { establishmentId, date },
      select: { startMinutes: true, endMinutes: true },
    }),
  ]);

  return { appointments, blockedDate: Boolean(blockedDate), blockedSlots };
}

export async function createBooking(input: BookingInput): Promise<AppointmentWithRelations> {
  const tenant = await prisma.establishment.findUnique({
    where: { slug: input.slug },
    include: {
      services: { where: { id: input.serviceId, active: true } },
      businessHours: { orderBy: { weekday: "asc" } },
    },
  });

  if (!tenant) throw new BookingError("TENANT_NOT_FOUND", "Estabelecimento não encontrado.", 404);
  const service = tenant.services[0];
  if (!service) throw new BookingError("SERVICE_NOT_FOUND", "Serviço indisponível.", 404);

  const todayKey = todayKeyInTimeZone(tenant.timezone);
  if (!isDateInBookingWindow(input.date, todayKey, tenant.maxAdvanceDays)) {
    throw new BookingError("DATE_OUTSIDE_WINDOW", "Esta data não está disponível para agendamento.");
  }

  const phone = normalizePhone(input.phone);
  const email = input.email?.trim() || null;

  let created;
  try {
    created = await prisma.$transaction(
      async (tx) => {
        // Serializa reservas do mesmo estabelecimento para evitar overbooking.
        await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${tenant.id}))`;

        const fresh = await tx.establishment.findUniqueOrThrow({
          where: { id: tenant.id },
          include: {
            services: { where: { id: service.id, active: true } },
            businessHours: { orderBy: { weekday: "asc" } },
          },
        });
        const freshService = fresh.services[0];
        if (!freshService) throw new BookingError("SERVICE_NOT_FOUND", "Serviço indisponível.", 404);

        const config = configFromEstablishment(fresh);
        const { appointments, blockedDate, blockedSlots } = await loadAvailabilityForBooking(
          tx,
          fresh.id,
          input.date,
        );

        const slots = buildSlotsForDate({
          dateKey: input.date,
          todayKey: todayKeyInTimeZone(fresh.timezone),
          nowMinutes: minutesNowInTimeZone(fresh.timezone),
          config,
          service: freshService,
          appointments,
          blockedDate,
          blockedSlots,
        });

        const slot = slots.find(
          (item) => item.startMinutes === input.startMinutes && item.available,
        );
        if (!slot) throw new SlotUnavailableError();

        const customer = await tx.customer.upsert({
          where: { establishmentId_phone: { establishmentId: fresh.id, phone } },
          update: {
            name: input.name,
            ...(email ? { email } : {}),
          },
          create: {
            establishmentId: fresh.id,
            name: input.name,
            phone,
            email,
          },
        });

        const appointment = await tx.appointment.create({
          data: {
            code: generatePublicCode(10),
            establishmentId: fresh.id,
            serviceId: freshService.id,
            customerId: customer.id,
            date: parseDateKey(input.date),
            startMinutes: slot.startMinutes,
            endMinutes: slot.endMinutes,
            status: fresh.autoConfirm ? "CONFIRMED" : "PENDING",
            priceCents: freshService.priceCents,
            notes: input.notes?.trim() || null,
            source: "PUBLIC",
          },
          include: appointmentInclude,
        });

        return appointment;
      },
      { isolationLevel: "Serializable", timeout: 15_000 },
    );
  } catch (error) {
    if (error instanceof BookingError) throw error;
    if (
      error instanceof Error &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      throw new SlotUnavailableError();
    }
    throw error;
  }

  if (created.status === "CONFIRMED") {
    await notifyAppointmentRecord("BOOKING_CONFIRMATION", created).catch(() => undefined);
  }

  return created;
}

export async function getAppointmentByCode(code: string) {
  return prisma.appointment.findUnique({
    where: { code },
    include: {
      service: true,
      customer: true,
      establishment: true,
      notifications: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });
}

export async function getCustomerAppointments(customerId: string) {
  return prisma.appointment.findMany({
    where: { customerId },
    include: { service: true, establishment: true, rescheduleRequests: true },
    orderBy: [{ date: "desc" }, { startMinutes: "desc" }],
  });
}

export async function cancelAppointmentByCustomer(params: {
  appointmentId: string;
  customerId: string;
  reason?: string;
}): Promise<void> {
  const appointment = await prisma.appointment.findFirst({
    where: { id: params.appointmentId, customerId: params.customerId },
    include: { service: true, customer: true, establishment: true },
  });

  if (!appointment) throw new BookingError("NOT_FOUND", "Agendamento não encontrado.", 404);
  if (!ACTIVE_APPOINTMENT_STATUSES.includes(appointment.status)) {
    throw new BookingError("NOT_ACTIVE", "Este agendamento não pode mais ser cancelado.");
  }

  const dateKey = appointment.date.toISOString().slice(0, 10);
  const start = zonedToUtc(dateKey, appointment.startMinutes, appointment.establishment.timezone);
  const limitMs = appointment.establishment.cancellationWindowHours * 60 * 60 * 1000;
  if (start.getTime() - Date.now() < limitMs) {
    throw new BookingError(
      "CANCEL_WINDOW",
      `Cancelamentos devem ser feitos com pelo menos ${appointment.establishment.cancellationWindowHours}h de antecedência. Fale diretamente com o estabelecimento.`,
    );
  }

  await prisma.appointment.update({
    where: { id: appointment.id },
    data: {
      status: "CANCELLED",
      canceledAt: new Date(),
      cancelReason: params.reason?.trim() || "Cancelado pelo cliente",
    },
  });

  await notifyAppointmentRecord("CANCELLATION", appointment).catch(() => undefined);
}

export async function requestReschedule(params: {
  appointmentId: string;
  customerId: string;
  requestedDate: DateKey;
  requestedStartMinutes: number;
  message?: string;
}): Promise<void> {
  const appointment = await prisma.appointment.findFirst({
    where: { id: params.appointmentId, customerId: params.customerId },
    include: { establishment: true, customer: true, service: true },
  });

  if (!appointment) throw new BookingError("NOT_FOUND", "Agendamento não encontrado.", 404);
  if (!ACTIVE_APPOINTMENT_STATUSES.includes(appointment.status)) {
    throw new BookingError("NOT_ACTIVE", "Este agendamento não pode ser remarcado.");
  }

  const todayKey = todayKeyInTimeZone(appointment.establishment.timezone);
  if (!isDateInBookingWindow(params.requestedDate, todayKey, appointment.establishment.maxAdvanceDays)) {
    throw new BookingError("DATE_OUTSIDE_WINDOW", "Escolha uma data dentro do período permitido.");
  }

  const pending = await prisma.rescheduleRequest.findFirst({
    where: { appointmentId: appointment.id, status: "PENDING" },
  });
  if (pending) {
    throw new BookingError(
      "ALREADY_REQUESTED",
      "Já existe uma solicitação de reagendamento aguardando resposta.",
    );
  }

  await prisma.rescheduleRequest.create({
    data: {
      establishmentId: appointment.establishmentId,
      appointmentId: appointment.id,
      customerId: appointment.customerId,
      requestedDate: parseDateKey(params.requestedDate),
      requestedStartMinutes: params.requestedStartMinutes,
      message: params.message?.trim() || null,
    },
  });
}

export async function cancelAppointmentByAdmin(params: {
  appointmentId: string;
  establishmentId: string;
  reason?: string;
}): Promise<void> {
  const appointment = await prisma.appointment.findFirst({
    where: { id: params.appointmentId, establishmentId: params.establishmentId },
    include: { service: true, customer: true, establishment: true },
  });
  if (!appointment) throw new BookingError("NOT_FOUND", "Agendamento não encontrado.", 404);
  if (!ACTIVE_APPOINTMENT_STATUSES.includes(appointment.status)) {
    throw new BookingError("NOT_ACTIVE", "Este agendamento não está ativo.");
  }

  await prisma.appointment.update({
    where: { id: appointment.id },
    data: {
      status: "CANCELLED",
      canceledAt: new Date(),
      cancelReason: params.reason?.trim() || "Cancelado pelo estabelecimento",
    },
  });

  await notifyAppointmentRecord("CANCELLATION", appointment).catch(() => undefined);
}

export async function updateAppointmentStatus(params: {
  appointmentId: string;
  establishmentId: string;
  status: AppointmentStatus;
}): Promise<void> {
  const appointment = await prisma.appointment.findFirst({
    where: { id: params.appointmentId, establishmentId: params.establishmentId },
    include: { service: true, customer: true, establishment: true },
  });
  if (!appointment) throw new BookingError("NOT_FOUND", "Agendamento não encontrado.", 404);

  if (params.status === "CANCELLED") {
    await cancelAppointmentByAdmin({
      appointmentId: params.appointmentId,
      establishmentId: params.establishmentId,
    });
    return;
  }

  await prisma.appointment.update({
    where: { id: appointment.id },
    data: { status: params.status },
  });

  if (params.status === "CONFIRMED") {
    await notifyAppointmentRecord("BOOKING_CONFIRMATION", appointment).catch(() => undefined);
  }
}

export async function rescheduleAppointmentByAdmin(params: {
  appointmentId: string;
  establishmentId: string;
  serviceId: string;
  date: DateKey;
  startMinutes: number;
}): Promise<void> {
  const current = await prisma.appointment.findFirst({
    where: { id: params.appointmentId, establishmentId: params.establishmentId },
    include: {
      service: true,
      customer: true,
      establishment: { include: { businessHours: { orderBy: { weekday: "asc" } } } },
    },
  });
  if (!current) throw new BookingError("NOT_FOUND", "Agendamento não encontrado.", 404);
  if (!ACTIVE_APPOINTMENT_STATUSES.includes(current.status)) {
    throw new BookingError("NOT_ACTIVE", "Apenas agendamentos ativos podem ser remarcados.");
  }

  const newService = await prisma.service.findFirst({
    where: { id: params.serviceId, establishmentId: params.establishmentId, active: true },
  });
  if (!newService) throw new BookingError("SERVICE_NOT_FOUND", "Serviço indisponível.", 404);

  const todayKey = todayKeyInTimeZone(current.establishment.timezone);
  if (!isDateInBookingWindow(params.date, todayKey, current.establishment.maxAdvanceDays)) {
    throw new BookingError("DATE_OUTSIDE_WINDOW", "Data fora do período permitido.");
  }

  await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${params.establishmentId}))`;

      const config = configFromEstablishment(current.establishment);
      const { appointments, blockedDate, blockedSlots } = await loadAvailabilityForBooking(
        tx,
        params.establishmentId,
        params.date,
        { excludeAppointmentId: current.id },
      );

      const slots = buildSlotsForDate({
        dateKey: params.date,
        todayKey: todayKeyInTimeZone(current.establishment.timezone),
        nowMinutes: minutesNowInTimeZone(current.establishment.timezone),
        config,
        service: newService,
        appointments,
        blockedDate,
        blockedSlots,
      });

      const slot = slots.find((item) => item.startMinutes === params.startMinutes && item.available);
      if (!slot) throw new SlotUnavailableError();

      await tx.appointment.update({
        where: { id: current.id },
        data: {
          serviceId: newService.id,
          date: parseDateKey(params.date),
          startMinutes: slot.startMinutes,
          endMinutes: slot.endMinutes,
          priceCents: newService.priceCents,
        },
      });
    },
    { isolationLevel: "Serializable", timeout: 15_000 },
  );

  const updated = await prisma.appointment.findUniqueOrThrow({
    where: { id: current.id },
    include: { service: true, customer: true, establishment: true },
  });

  await notifyAppointmentRecord("RESCHEDULE", updated).catch(() => undefined);
}

export async function approveRescheduleRequest(params: {
  requestId: string;
  establishmentId: string;
}): Promise<void> {
  const request = await prisma.rescheduleRequest.findFirst({
    where: { id: params.requestId, establishmentId: params.establishmentId, status: "PENDING" },
    include: { appointment: true },
  });
  if (!request) throw new BookingError("NOT_FOUND", "Solicitação não encontrada.", 404);

  await rescheduleAppointmentByAdmin({
    appointmentId: request.appointmentId,
    establishmentId: params.establishmentId,
    serviceId: request.appointment.serviceId,
    date: request.requestedDate.toISOString().slice(0, 10),
    startMinutes: request.requestedStartMinutes,
  });

  await prisma.rescheduleRequest.update({
    where: { id: request.id },
    data: { status: "APPROVED", resolvedAt: new Date() },
  });
}

export async function rejectRescheduleRequest(params: {
  requestId: string;
  establishmentId: string;
}): Promise<void> {
  const request = await prisma.rescheduleRequest.findFirst({
    where: { id: params.requestId, establishmentId: params.establishmentId, status: "PENDING" },
  });
  if (!request) throw new BookingError("NOT_FOUND", "Solicitação não encontrada.", 404);
  await prisma.rescheduleRequest.update({
    where: { id: request.id },
    data: { status: "REJECTED", resolvedAt: new Date() },
  });
}

export async function sendReminderForAppointment(appointmentId: string, establishmentId: string) {
  const appointment = await prisma.appointment.findFirst({
    where: { id: appointmentId, establishmentId, status: { in: ["PENDING", "CONFIRMED"] } },
    include: { service: true, customer: true, establishment: true },
  });
  if (!appointment) throw new BookingError("NOT_FOUND", "Agendamento não encontrado.", 404);

  await notifyAppointmentRecord("REMINDER", appointment);
  await prisma.appointment.update({
    where: { id: appointment.id },
    data: { reminderSentAt: new Date() },
  });
}


