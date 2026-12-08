import { z } from "zod";
import { isValidDateKey } from "@/lib/time";
import { normalizePhone } from "@/lib/utils";

const emailRegex = /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/;

export const dateKeySchema = z.string().refine(isValidDateKey, "Data inválida.");

export const phoneSchema = z
  .string()
  .trim()
  .min(1, "Informe seu WhatsApp.")
  .transform(normalizePhone)
  .refine((value) => value.length >= 10 && value.length <= 11, "Informe um WhatsApp válido com DDD.");

export const emailSchema = z
  .string()
  .trim()
  .max(160)
  .refine((value) => value === "" || emailRegex.test(value), "Informe um e-mail válido.");

export const nameSchema = z
  .string()
  .trim()
  .min(3, "Informe seu nome completo.")
  .max(120, "Nome muito longo.");

export const startMinutesSchema = z.coerce
  .number()
  .int("Horário inválido.")
  .min(0)
  .max(1439);

export const bookingSchema = z.object({
  slug: z.string().trim().min(1),
  serviceId: z.string().trim().min(1, "Escolha um serviço."),
  date: dateKeySchema,
  startMinutes: startMinutesSchema,
  name: nameSchema,
  phone: phoneSchema,
  email: emailSchema.optional().default(""),
  notes: z.string().trim().max(500, "Observações muito longas.").optional().default(""),
  consent: z.literal(true, { error: "É necessário aceitar a política de privacidade." }),
});

export type BookingInput = z.infer<typeof bookingSchema>;

export const customerLookupSchema = z.object({
  phone: phoneSchema,
  code: z
    .string()
    .trim()
    .min(6, "Informe o código do agendamento.")
    .max(20, "Código inválido."),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .refine(
      (value) =>
        (value === "admin@local" && process.env.NODE_ENV !== "production") ||
        z.string().email().safeParse(value).success,
      "Informe um e-mail válido.",
    ),
  password: z.string().min(6, "Informe sua senha."),
});

export const serviceSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Informe o nome do serviço.").max(80),
  description: z.string().trim().max(400).optional().default(""),
  durationMinutes: z.coerce.number().int().min(10, "Duração mínima de 10 minutos.").max(480),
  priceCents: z
    .union([z.string(), z.number()])
    .optional()
    .transform((value) => {
      if (value === undefined || value === null || value === "") return null;
      if (typeof value === "number") return Math.round(value);
      const normalized = value.replace(/\./g, "").replace(",", ".");
      const parsed = Number(normalized);
      return Number.isFinite(parsed) ? Math.round(parsed * 100) : null;
    }),
  imageUrl: z.string().trim().max(500).optional().default(""),
  active: z.boolean().optional().default(true),
});

export const galleryModelSchema = z.object({
  id: z.string().optional(),
  name: z.string().trim().min(2, "Informe o nome do modelo.").max(60, "Nome muito longo."),
});

export const galleryPhotoSchema = z.object({
  id: z.string().optional(),
  modelId: z.string().trim().min(1, "Escolha o modelo."),
  gender: z.enum(["FEMININO", "MASCULINO"], { error: "Escolha o gênero." }),
  alt: z.string().trim().max(160, "Descrição muito longa.").optional().default(""),
  active: z.boolean().optional().default(true),
});

export const businessHoursSchema = z.object({
  weekday: z.coerce.number().int().min(0).max(6),
  isOpen: z.boolean(),
  openMinutes: z.coerce.number().int().min(0).max(1439),
  closeMinutes: z.coerce.number().int().min(0).max(1440),
  breakStartMinutes: z.coerce.number().int().min(0).max(1440).nullable().optional(),
  breakEndMinutes: z.coerce.number().int().min(0).max(1440).nullable().optional(),
});

export const blockedDateSchema = z.object({
  date: dateKeySchema,
  reason: z.string().trim().max(120).optional().default(""),
});

export const blockedSlotSchema = z
  .object({
    date: dateKeySchema,
    startMinutes: startMinutesSchema,
    endMinutes: z.coerce.number().int().min(1).max(1440),
    reason: z.string().trim().max(120).optional().default(""),
  })
  .refine((value) => value.endMinutes > value.startMinutes, {
    message: "O fim deve ser depois do início.",
    path: ["endMinutes"],
  });

export const bookingRulesSchema = z.object({
  slotIntervalMinutes: z.coerce.number().int().min(10).max(120),
  minAdvanceMinutes: z.coerce.number().int().min(0).max(10080),
  maxAdvanceDays: z.coerce.number().int().min(1).max(365),
  cancellationWindowHours: z.coerce.number().int().min(0).max(168),
  reminderHoursBefore: z.coerce.number().int().min(1).max(168),
  autoConfirm: z.boolean(),
});

export const brandingSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome do estabelecimento.").max(80),
  tagline: z.string().trim().min(5, "Escreva uma mensagem curta.").max(160),
  description: z.string().trim().max(600).optional().default(""),
  logoUrl: z.string().trim().max(500).optional().default(""),
  primaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida."),
  secondaryColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida."),
  softColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida."),
  phone: z.string().trim().max(30).optional().default(""),
  whatsapp: z.string().trim().max(30).optional().default(""),
  address: z.string().trim().max(200).optional().default(""),
  instagram: z.string().trim().max(100).optional().default(""),
  timezone: z.string().trim().min(3).max(80),
});

export const appointmentStatusSchema = z.enum([
  "PENDING",
  "CONFIRMED",
  "CANCELLED",
  "COMPLETED",
  "NO_SHOW",
]);

export const cancelAppointmentSchema = z.object({
  appointmentId: z.string().min(1),
  reason: z.string().trim().max(300).optional().default(""),
});

export const rescheduleRequestSchema = z.object({
  appointmentId: z.string().min(1),
  requestedDate: dateKeySchema,
  requestedStartMinutes: startMinutesSchema,
  message: z.string().trim().max(400).optional().default(""),
});

export const adminRescheduleSchema = z.object({
  appointmentId: z.string().min(1),
  serviceId: z.string().min(1),
  date: dateKeySchema,
  startMinutes: startMinutesSchema,
});

export const profileSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  phone: phoneSchema,
});

export const adminManualBookingSchema = z.object({
  serviceId: z.string().min(1),
  date: dateKeySchema,
  startMinutes: startMinutesSchema,
  name: nameSchema,
  phone: phoneSchema,
  email: emailSchema.optional().default(""),
  notes: z.string().trim().max(500).optional().default(""),
  confirmNow: z.boolean().optional().default(true),
});
