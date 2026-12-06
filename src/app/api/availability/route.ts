import { NextResponse } from "next/server";
import { z } from "zod";
import { getMonthAvailability, getSlotsForDate } from "@/lib/availability";
import { getTenantBySlug } from "@/lib/tenant";
import { clientIpFromHeaders, rateLimit } from "@/lib/rate-limit";
import { isValidDateKey, type DateKey } from "@/lib/time";

export const dynamic = "force-dynamic";

const schema = z.object({
  slug: z.string().trim().min(1),
  serviceId: z.string().trim().min(1),
  date: z.string().optional(),
  year: z.coerce.number().int().min(2020).max(2100).optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
});

export async function GET(request: Request) {
  const ip = clientIpFromHeaders(request.headers);
  const limit = rateLimit(`availability:${ip}`, 180, 60_000);
  if (!limit.success) {
    return NextResponse.json(
      { error: "Muitas consultas. Aguarde um instante." },
      { status: 429, headers: { "Cache-Control": "no-store" } },
    );
  }

  const url = new URL(request.url);
  const parsed = schema.safeParse({
    slug: url.searchParams.get("slug"),
    serviceId: url.searchParams.get("serviceId"),
    date: url.searchParams.get("date") ?? undefined,
    year: url.searchParams.get("year") ?? undefined,
    month: url.searchParams.get("month") ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "Parâmetros inválidos." }, { status: 400 });
  }

  const tenant = await getTenantBySlug(parsed.data.slug);
  if (!tenant) return NextResponse.json({ error: "Estabelecimento não encontrado." }, { status: 404 });

  const service = tenant.services.find((item) => item.id === parsed.data.serviceId && item.active);
  if (!service) return NextResponse.json({ error: "Serviço indisponível." }, { status: 404 });

  const config = {
    timezone: tenant.timezone,
    slotIntervalMinutes: tenant.slotIntervalMinutes,
    minAdvanceMinutes: tenant.minAdvanceMinutes,
    maxAdvanceDays: tenant.maxAdvanceDays,
    businessHours: tenant.businessHours,
  };

  try {
    if (parsed.data.date) {
      if (!isValidDateKey(parsed.data.date)) {
        return NextResponse.json({ error: "Data inválida." }, { status: 400 });
      }
      const slots = await getSlotsForDate(tenant.id, config, service, parsed.data.date as DateKey);
      return NextResponse.json(
        { date: parsed.data.date, slots },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    if (!parsed.data.year || !parsed.data.month) {
      return NextResponse.json({ error: "Informe a data ou o mês." }, { status: 400 });
    }

    const availability = await getMonthAvailability(
      tenant.id,
      config,
      service,
      parsed.data.year,
      parsed.data.month,
    );

    return NextResponse.json(
      { year: parsed.data.year, month: parsed.data.month, days: availability },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("[availability]", error);
    return NextResponse.json({ error: "Não foi possível consultar a agenda." }, { status: 500 });
  }
}
