/**
 * Configuração inicial de produção — cria o estabelecimento real, o usuário
 * OWNER, os serviços e os horários de funcionamento. Não cria clientes nem
 * agendamentos fictícios. Idempotente: pode ser executado mais de uma vez.
 *
 * Uso:
 *   SETUP_SLUG=nago-trancas \
 *   SETUP_ADMIN_EMAIL=... SETUP_ADMIN_PASSWORD=... \
 *   node prisma/setup-production.mjs
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const slug = process.env.SETUP_SLUG;
const adminEmail = process.env.SETUP_ADMIN_EMAIL;
const adminPassword = process.env.SETUP_ADMIN_PASSWORD;
const adminName = process.env.SETUP_ADMIN_NAME ?? "Administrador";
const whatsapp = process.env.SETUP_WHATSAPP ?? "61981494548";

if (!slug || !adminEmail || !adminPassword) {
  throw new Error("Defina SETUP_SLUG, SETUP_ADMIN_EMAIL e SETUP_ADMIN_PASSWORD.");
}

const servicesData = [
  {
    name: "Nagô",
    description:
      "Tranças coladas ao couro cabeludo, desenhadas em linhas geométricas com acabamento limpo.",
    durationMinutes: 120,
    priceCents: 18000,
    imageUrl: "/servicos/nago.jpg",
    sortOrder: 0,
  },
  {
    name: "Box Braids tradicionais",
    description:
      "Box braids clássicas com divisões quadradas e comprimento à sua escolha.",
    durationMinutes: 240,
    priceCents: 35000,
    imageUrl: "/servicos/box-braids.jpg",
    sortOrder: 1,
  },
  {
    name: "Twists",
    description: "Twists de duas seções com textura natural, leveza e movimento.",
    durationMinutes: 180,
    priceCents: 28000,
    imageUrl: "/servicos/twists.jpg",
    sortOrder: 2,
  },
  {
    name: "Goddess Braids",
    description: "Tranças maiores com pontas soltas e acabamento bohêmio.",
    durationMinutes: 300,
    priceCents: 45000,
    imageUrl: "/servicos/goddess-braids.jpg",
    sortOrder: 3,
  },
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

const openWeekdays = [2, 3, 4, 5, 6];

const establishment = await prisma.establishment.upsert({
  where: { slug },
  update: {
    name: "Nagô Tranças",
    whatsapp,
    tagline: "Tranças no seu tempo, conversa boa e acabamento impecável. Agende seu horário.",
  },
  create: {
    slug,
    name: "Nagô Tranças",
    tagline: "Tranças no seu tempo, conversa boa e acabamento impecável. Agende seu horário.",
    description:
      "Estúdio dedicado a tranças africanas e penteados afro. Atendimento individual, com tempo reservado só para você.",
    logoUrl: "/raiz1.jpeg",
    primaryColor: "#7A5230",
    secondaryColor: "#A17C5B",
    softColor: "#F3E9DD",
    whatsapp,
    timezone: "America/Sao_Paulo",
    slotIntervalMinutes: 30,
    minAdvanceMinutes: 120,
    maxAdvanceDays: 60,
    cancellationWindowHours: 6,
    autoConfirm: true,
    reminderHoursBefore: 24,
    plan: "PRO",
    planStatus: "ACTIVE",
    isDemo: false,
  },
});

const serviceCount = await prisma.service.count({ where: { establishmentId: establishment.id } });
if (serviceCount === 0) {
  for (const data of servicesData) {
    await prisma.service.create({ data: { ...data, establishmentId: establishment.id } });
  }
}

const hoursCount = await prisma.businessHours.count({ where: { establishmentId: establishment.id } });
if (hoursCount === 0) {
  for (let weekday = 0; weekday < 7; weekday += 1) {
    const open = openWeekdays.includes(weekday);
    const isSaturday = weekday === 6;
    await prisma.businessHours.create({
      data: {
        establishmentId: establishment.id,
        weekday,
        isOpen: open,
        openMinutes: 540,
        closeMinutes: isSaturday ? 1080 : 1140,
        breakStartMinutes: open ? 720 : null,
        breakEndMinutes: open ? 780 : null,
      },
    });
  }
}

const passwordHash = await bcrypt.hash(adminPassword, 10);
const owner = await prisma.user.upsert({
  where: { email: adminEmail },
  update: {
    establishmentId: establishment.id,
    passwordHash,
    role: "OWNER",
    active: true,
  },
  create: {
    establishmentId: establishment.id,
    name: adminName,
    email: adminEmail,
    passwordHash,
    role: "OWNER",
  },
});

const passwordOk = await bcrypt.compare(adminPassword, owner.passwordHash);

console.log("Estabelecimento:", establishment.name, `(${establishment.slug})`);
console.log("ID:", establishment.id);
console.log("Serviços:", await prisma.service.count({ where: { establishmentId: establishment.id } }));
console.log("Horários:", await prisma.businessHours.count({ where: { establishmentId: establishment.id } }));
console.log("Admin:", owner.email, owner.role, owner.active ? "ativo" : "inativo");
console.log("Senha confere:", passwordOk);

await prisma.$disconnect();
