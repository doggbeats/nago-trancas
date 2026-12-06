import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { createBooking, BookingError } from "@/lib/bookings";
import { createCustomerSessionToken } from "@/lib/session";
import { LAST_BOOKING_COOKIE, LAST_BOOKING_MAX_AGE } from "@/lib/last-booking";
import { clientIpFromHeaders, isSameOrigin, rateLimit } from "@/lib/rate-limit";
import { bookingSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Origem inválida." }, { status: 403 });
  }

  const ip = clientIpFromHeaders(request.headers);
  const limit = rateLimit(`booking:${ip}`, 12, 10 * 60_000);
  if (!limit.success) {
    return NextResponse.json(
      { error: "Muitas tentativas de agendamento. Aguarde alguns minutos." },
      { status: 429 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Dados inválidos." }, { status: 400 });
  }

  const parsed = bookingSchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Confira os dados informados." },
      { status: 422 },
    );
  }

  try {
    const appointment = await createBooking(parsed.data);
    const token = await createCustomerSessionToken({
      id: appointment.customer.id,
      establishmentId: appointment.establishmentId,
      name: appointment.customer.name,
    });

    const response = NextResponse.json(
      {
        code: appointment.code,
        status: appointment.status,
        message:
          appointment.status === "CONFIRMED"
            ? "Agendamento confirmado!"
            : "Solicitação enviada. Aguarde a confirmação do estabelecimento.",
      },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );

    response.cookies.set("agenda_client", token, {
      httpOnly: true,
      secure:
        process.env.SESSION_COOKIE_SECURE === "true" || process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    response.cookies.set(LAST_BOOKING_COOKIE, appointment.code, {
      httpOnly: false,
      secure:
        process.env.SESSION_COOKIE_SECURE === "true" || process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: LAST_BOOKING_MAX_AGE,
    });

    return response;
  } catch (error) {
    if (error instanceof ZodError) {
      return NextResponse.json({ error: "Dados inválidos." }, { status: 422 });
    }
    if (error instanceof BookingError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
    }
    console.error("[booking]", error);
    return NextResponse.json(
      { error: "Não foi possível concluir o agendamento. Tente novamente." },
      { status: 500 },
    );
  }
}
