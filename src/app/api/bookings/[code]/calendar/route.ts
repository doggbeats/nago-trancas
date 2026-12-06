import { getAppointmentByCode } from "@/lib/bookings";
import { formatDateLong, zonedToUtc } from "@/lib/time";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

function escapeIcs(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function utcStamp(date: Date): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}T${pad(
    date.getUTCHours(),
  )}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;
  const appointment = await getAppointmentByCode(code.toUpperCase());

  if (!appointment) {
    return new Response("Agendamento não encontrado.", { status: 404 });
  }

  const dateKey = appointment.date.toISOString().slice(0, 10);
  const start = zonedToUtc(
    dateKey,
    appointment.startMinutes,
    appointment.establishment.timezone,
  );
  const end = zonedToUtc(dateKey, appointment.endMinutes, appointment.establishment.timezone);

  const price = appointment.priceCents
    ? `\nValor: ${formatCurrency(appointment.priceCents)}`
    : "";

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Agenda Studio//Agendamento//PT-BR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${appointment.code}@agenda-studio`,
    `DTSTAMP:${utcStamp(new Date())}`,
    `DTSTART:${utcStamp(start)}`,
    `DTEND:${utcStamp(end)}`,
    `SUMMARY:${escapeIcs(`${appointment.service.name} — ${appointment.establishment.name}`)}`,
    `DESCRIPTION:${escapeIcs(
      `Cliente: ${appointment.customer.name}\nCódigo: ${appointment.code}\nData: ${formatDateLong(dateKey)}${price}`,
    )}`,
    `LOCATION:${escapeIcs(
      [appointment.establishment.name, appointment.establishment.address]
        .filter(Boolean)
        .join(" — "),
    )}`,
    `STATUS:${appointment.status === "CANCELLED" ? "CANCELLED" : "CONFIRMED"}`,
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    "DESCRIPTION:Lembrete do seu agendamento",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return new Response(lines.join("\r\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="agendamento-${appointment.code}.ics"`,
      "Cache-Control": "no-store",
    },
  });
}
