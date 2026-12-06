import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getAdminSession } from "@/lib/session";

export const dynamic = "force-dynamic";

/**
 * Assinatura leve da agenda usada pela visão geral para detectar mudanças
 * (novos agendamentos ou atualizações de status) e atualizar a tela.
 */
export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json(
      { error: "Não autorizado." },
      { status: 401, headers: { "Cache-Control": "no-store" } },
    );
  }

  const aggregate = await prisma.appointment.aggregate({
    where: { establishmentId: session.establishmentId },
    _count: { _all: true },
    _max: { createdAt: true, updatedAt: true },
  });

  const signature = [
    aggregate._count._all,
    aggregate._max.createdAt?.getTime() ?? 0,
    aggregate._max.updatedAt?.getTime() ?? 0,
  ].join(":");

  return NextResponse.json({ signature }, { headers: { "Cache-Control": "no-store" } });
}
