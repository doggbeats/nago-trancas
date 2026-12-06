import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const services = [
  {
    name: "Boho e Gypsy Braids",
    description:
      "Tranças soltas com mechas onduladas e acabamento bohêmio, no estilo gypsy.",
    durationMinutes: 240,
    priceCents: 38000,
    imageUrl: "/servicos/boho-braids.jpg",
    sortOrder: 4,
  },
  {
    name: "French Curls",
    description: "Tranças com cachos volumosos nas pontas, no estilo french curl.",
    durationMinutes: 300,
    priceCents: 46000,
    imageUrl: "/servicos/french-curls.jpg",
    sortOrder: 5,
  },
  {
    name: "Trança Boxeadora",
    description:
      "Duas tranças rentes ao couro cabeludo, firmes e com acabamento limpo.",
    durationMinutes: 90,
    priceCents: 16000,
    imageUrl: "/servicos/tranca-boxeadora.jpg",
    sortOrder: 6,
  },
];

async function main() {
  const establishment = await prisma.establishment.findUnique({
    where: { slug: "studio-aurora" },
  });
  if (!establishment) throw new Error("Studio Aurora não encontrado.");

  for (const data of services) {
    const existing = await prisma.service.findFirst({
      where: { establishmentId: establishment.id, name: data.name },
    });

    if (existing) {
      await prisma.service.update({ where: { id: existing.id }, data });
      console.log(`Atualizado: ${data.name}`);
    } else {
      await prisma.service.create({
        data: { ...data, establishmentId: establishment.id },
      });
      console.log(`Criado: ${data.name}`);
    }
  }

  const all = await prisma.service.findMany({
    where: { establishmentId: establishment.id },
    orderBy: { sortOrder: "asc" },
    select: { name: true, durationMinutes: true, priceCents: true, imageUrl: true },
  });
  console.log("\nCatálogo Studio Aurora:");
  for (const s of all) {
    console.log(`  ${s.sortOrder ?? ""} ${s.name} | ${s.durationMinutes} min | ${s.priceCents} | ${s.imageUrl}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
