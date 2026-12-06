import { formatInTimeZone, fromZonedTime } from "date-fns-tz";

export const WEEKDAYS_LONG = [
  "Domingo",
  "Segunda-feira",
  "Terça-feira",
  "Quarta-feira",
  "Quinta-feira",
  "Sexta-feira",
  "Sábado",
] as const;

export const WEEKDAYS_SHORT = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"] as const;
export const WEEKDAYS_LETTERS = ["D", "S", "T", "Q", "Q", "S", "S"] as const;

export const MONTHS_LONG = [
  "janeiro",
  "fevereiro",
  "março",
  "abril",
  "maio",
  "junho",
  "julho",
  "agosto",
  "setembro",
  "outubro",
  "novembro",
  "dezembro",
] as const;

export const MONTHS_SHORT = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
] as const;

export type DateKey = string; // YYYY-MM-DD

/** Converte "YYYY-MM-DD" em uma data UTC à meia-noite (representa o dia civil). */
export function parseDateKey(dateKey: DateKey): Date {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

export function toDateKey(date: Date): DateKey {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(
    date.getUTCDate(),
  ).padStart(2, "0")}`;
}

export function isValidDateKey(value: unknown): value is DateKey {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = parseDateKey(value);
  return toDateKey(date) === value;
}

export function addDaysKey(dateKey: DateKey, days: number): DateKey {
  const date = parseDateKey(dateKey);
  date.setUTCDate(date.getUTCDate() + days);
  return toDateKey(date);
}

export function todayKeyInTimeZone(timeZone: string, now = new Date()): DateKey {
  return formatInTimeZone(now, timeZone, "yyyy-MM-dd");
}

export function minutesNowInTimeZone(timeZone: string, now = new Date()): number {
  const time = formatInTimeZone(now, timeZone, "HH:mm");
  return timeToMinutes(time);
}

export function currentMonthInTimeZone(
  timeZone: string,
  now = new Date(),
): { year: number; month: number } {
  const value = formatInTimeZone(now, timeZone, "yyyy-MM");
  const [year, month] = value.split("-").map(Number);
  return { year, month };
}

export function weekdayOf(dateKey: DateKey): number {
  return parseDateKey(dateKey).getUTCDay();
}

export function monthLabel(year: number, month: number): string {
  return `${MONTHS_LONG[month - 1]} de ${year}`;
}

export function monthShortLabel(year: number, month: number): string {
  return `${MONTHS_SHORT[month - 1]}/${year}`;
}

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function firstWeekdayOfMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
}

/** Lista de dias do mês como chaves YYYY-MM-DD. */
export function monthDateKeys(year: number, month: number): DateKey[] {
  return Array.from({ length: daysInMonth(year, month) }, (_, index) =>
    toDateKey(new Date(Date.UTC(year, month - 1, index + 1))),
  );
}

export function shiftMonth(
  year: number,
  month: number,
  delta: number,
): { year: number; month: number } {
  const date = new Date(Date.UTC(year, month - 1 + delta, 1));
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}

export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export function minutesToTime(minutes: number): string {
  const normalized = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${String(Math.floor(normalized / 60)).padStart(2, "0")}:${String(
    normalized % 60,
  ).padStart(2, "0")}`;
}

export function formatMinutes(minutes: number): string {
  return minutesToTime(minutes);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remaining = minutes % 60;
  if (remaining === 0) return `${hours}h`;
  return `${hours}h ${remaining}min`;
}

export function formatDateLong(dateKey: DateKey): string {
  const date = parseDateKey(dateKey);
  return `${date.getUTCDate()} de ${MONTHS_LONG[date.getUTCMonth()]} de ${date.getUTCFullYear()}`;
}

export function formatDateShort(dateKey: DateKey): string {
  const date = parseDateKey(dateKey);
  return `${String(date.getUTCDate()).padStart(2, "0")} ${MONTHS_SHORT[date.getUTCMonth()]}`;
}

export function formatWeekday(dateKey: DateKey): string {
  return WEEKDAYS_LONG[weekdayOf(dateKey)];
}

export function formatDateWithWeekday(dateKey: DateKey): string {
  return `${formatWeekday(dateKey)}, ${formatDateLong(dateKey)}`;
}

export function formatDateNumeric(dateKey: DateKey): string {
  const date = parseDateKey(dateKey);
  return `${String(date.getUTCDate()).padStart(2, "0")}/${String(
    date.getUTCMonth() + 1,
  ).padStart(2, "0")}/${date.getUTCFullYear()}`;
}

export function zonedToUtc(dateKey: DateKey, minutes: number, timeZone: string): Date {
  return fromZonedTime(`${dateKey} ${minutesToTime(minutes)}:00`, timeZone);
}

export function googleCalendarStamp(dateKey: DateKey, minutes: number): string {
  const date = parseDateKey(dateKey);
  return `${date.getUTCFullYear()}${String(date.getUTCMonth() + 1).padStart(2, "0")}${String(
    date.getUTCDate(),
  ).padStart(2, "0")}T${minutesToTime(minutes).replace(":", "")}00`;
}

export function relativeDayLabel(dateKey: DateKey, todayKey: DateKey): string {
  if (dateKey === todayKey) return "Hoje";
  if (dateKey === addDaysKey(todayKey, 1)) return "Amanhã";
  return formatDateShort(dateKey);
}

/** Distância aproximada entre dois instantes, em texto curto (pt-BR). */
export function formatRelativeTime(from: Date, to: Date = new Date()): string {
  const diffMs = to.getTime() - from.getTime();
  if (diffMs < 60_000) return "agora";

  const minutes = Math.floor(diffMs / 60_000);
  if (minutes < 60) return `há ${minutes} min`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `há ${hours} h`;

  const days = Math.floor(hours / 24);
  if (days < 30) return `há ${days} d`;

  const months = Math.floor(days / 30);
  if (months < 12) return `há ${months} ${months === 1 ? "mês" : "meses"}`;

  const years = Math.floor(days / 365);
  return `há ${years} ${years === 1 ? "ano" : "anos"}`;
}

/** Indica se um instante ocorreu há menos de `withinMinutes` minutos. */
export function isRecentInstant(value: Date, withinMinutes: number, now = new Date()): boolean {
  return now.getTime() - value.getTime() < withinMinutes * 60_000;
}
