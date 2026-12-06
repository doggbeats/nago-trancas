/**
 * Seed de demonstração — Agenda Studio
 *
 * Cria dois estabelecimentos de exemplo com serviços, horários, clientes,
 * agendamentos e registros de notificação. Nunca execute contra um banco de
 * produção: o script apaga os dados das tabelas antes de inserir os demos.
 */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function toKey(date) {
  return date.toISOString().slice(0, 10);
}

function parseKey(key) {
  return new Date(`${key}T00:00:00.000Z`);
}

function addDays(date, amount) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + amount);
  return next;
}

function todayUtc() {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

/** Próximo dia aberto a partir de `offset` dias, considerando os weekdays abertos. */
function nextOpenDayKey(offset, openWeekdays) {
  let cursor = addDays(todayUtc(), offset);
  for (let attempt = 0; attempt < 21; attempt += 1) {
    if (openWeekdays.includes(cursor.getUTCDay())) return toKey(cursor);
    cursor = addDays(cursor, 1);
  }
  return toKey(cursor);
}

/** Dia passado que com certeza estava aberto. */
function pastOpenDayKey(daysAgo, openWeekdays) {
  let cursor = addDays(todayUtc(), -daysAgo);
  for (let attempt = 0; attempt < 21; attempt += 1) {
    if (openWeekdays.includes(cursor.getUTCDay())) return toKey(cursor);
    cursor = addDays(cursor, -1);
  }
  return toKey(cursor);
}

function minutesToTime(minutes) {
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
}

async function resetDatabase() {
  await prisma.notification.deleteMany();
  await prisma.rescheduleRequest.deleteMany();
  await prisma.appointment.deleteMany();
  await prisma.customer.deleteMany();
  await prisma.blockedSlot.deleteMany();
  await prisma.blockedDate.deleteMany();
  await prisma.businessHours.deleteMany();
  await prisma.service.deleteMany();
  await prisma.user.deleteMany();
  await prisma.establishment.deleteMany();
}

async function createAurora() {
  const openWeekdays = [2, 3, 4, 5, 6];
  const establishment = await prisma.establishment.create({
    data: {
      slug: "studio-aurora",
      name: "Studio Aurora",
      tagline: "Tranças no seu tempo, conversa boa e acabamento impecável. Agende seu horário.",
      description:
        "Um estúdio pequeno em Pinheiros, dedicado a tranças africanas e penteados afro. O atendimento é individual e o tempo é reservado só para você — sem correria.",
      logoUrl: "/raiz1.jpeg",
      primaryColor: "#7A5230",
      secondaryColor: "#A17C5B",
      softColor: "#F3E9DD",
      phone: "1134567890",
      whatsapp: "61981494548",
      address: "Rua Harmonia, 482 — Pinheiros, São Paulo",
      instagram: "@studioaurora",
      timezone: "America/Sao_Paulo",
      slotIntervalMinutes: 30,
      minAdvanceMinutes: 120,
      maxAdvanceDays: 60,
      cancellationWindowHours: 6,
      autoConfirm: true,
      reminderHoursBefore: 24,
      plan: "PRO",
      planStatus: "ACTIVE",
      isDemo: true,
    },
  });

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

  const services = {};
  for (const data of servicesData) {
    const service = await prisma.service.create({
      data: { ...data, establishmentId: establishment.id },
    });
    services[data.name] = service;
  }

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

  const hash = await bcrypt.hash("123456", 10);
  await prisma.user.create({
    data: {
      establishmentId: establishment.id,
      name: "Marina Aurora",
      email: "admin@local",
      passwordHash: hash,
      role: "OWNER",
      lastLoginAt: addDays(new Date(), -1),
    },
  });

  const customersData = [
    { name: "Ana Beatriz Lima", phone: "11988887777", email: "ana.lima@email.com", notes: "Prefere manhãs." },
    { name: "Camila Souza", phone: "11977776666", email: "camila.souza@email.com", notes: null },
    { name: "Renata Alves", phone: "11966665555", email: null, notes: "Alergia a henna." },
    { name: "Juliana Prado", phone: "11955554444", email: "ju.prado@email.com", notes: null },
    { name: "Fernanda Rocha", phone: "11944443333", email: null, notes: null },
    { name: "Patrícia Nunes", phone: "11933332222", email: "patricia@email.com", notes: null },
  ];

  const customers = {};
  for (const data of customersData) {
    const customer = await prisma.customer.create({
      data: { ...data, establishmentId: establishment.id, marketingOptIn: Boolean(data.email) },
    });
    customers[data.phone] = customer;
  }

  const secondOpenDay = nextOpenDayKey(2, openWeekdays);
  const thirdOpenDay = nextOpenDayKey(4, openWeekdays);
  const fourthOpenDay = nextOpenDayKey(6, openWeekdays);
  const fifthOpenDay = nextOpenDayKey(9, openWeekdays);

  const appointmentsData = [
    {
      code: "AURORA01",
      phone: "11988887777",
      serviceName: "Nagô",
      dateKey: secondOpenDay,
      startMinutes: 600,
      status: "CONFIRMED",
      notes: "Primeira visita.",
      source: "SEED",
      reminderSentAt: null,
    },
    {
      code: "AURORA02",
      phone: "11977776666",
      serviceName: "Goddess Braids",
      dateKey: secondOpenDay,
      startMinutes: 840,
      status: "PENDING",
      notes: "Quer um comprimento extra.",
      source: "PUBLIC",
      reminderSentAt: null,
    },
    {
      code: "AURORA03",
      phone: "11966665555",
      serviceName: "Box Braids tradicionais",
      dateKey: thirdOpenDay,
      startMinutes: 780,
      status: "CONFIRMED",
      notes: null,
      source: "SEED",
      reminderSentAt: addDays(new Date(), -1),
    },
    {
      code: "AURORA04",
      phone: "11955554444",
      serviceName: "Twists",
      dateKey: pastOpenDayKey(6, openWeekdays),
      startMinutes: 660,
      status: "COMPLETED",
      notes: null,
      source: "SEED",
      reminderSentAt: null,
    },
    {
      code: "AURORA05",
      phone: "11944443333",
      serviceName: "Goddess Braids",
      dateKey: pastOpenDayKey(13, openWeekdays),
      startMinutes: 840,
      status: "CANCELLED",
      notes: null,
      source: "PUBLIC",
      canceledAt: addDays(new Date(), -14),
      cancelReason: "Cancelado pelo cliente",
      reminderSentAt: null,
    },
    {
      code: "AURORA06",
      phone: "11933332222",
      serviceName: "Nagô",
      dateKey: fourthOpenDay,
      startMinutes: 960,
      status: "CONFIRMED",
      notes: "Manutenção das tranças.",
      source: "ADMIN",
      reminderSentAt: null,
    },
  ];

  const created = [];
  for (const item of appointmentsData) {
    const service = services[item.serviceName];
    const customer = customers[item.phone];
    const appointment = await prisma.appointment.create({
      data: {
        code: item.code,
        establishmentId: establishment.id,
        serviceId: service.id,
        customerId: customer.id,
        date: parseKey(item.dateKey),
        startMinutes: item.startMinutes,
        endMinutes: item.startMinutes + service.durationMinutes,
        status: item.status,
        priceCents: service.priceCents,
        notes: item.notes,
        source: item.source,
        canceledAt: item.canceledAt ?? null,
        cancelReason: item.cancelReason ?? null,
        reminderSentAt: item.reminderSentAt ?? null,
      },
      include: { service: true, customer: true },
    });
    created.push(appointment);
  }

  await prisma.notification.createMany({
    data: [
      {
        establishmentId: establishment.id,
        appointmentId: created[0].id,
        type: "BOOKING_CONFIRMATION",
        channel: "WHATSAPP",
        status: "SKIPPED",
        recipient: "11988887777",
        message: `Olá, Ana Beatriz Lima! Seu agendamento na Studio Aurora está confirmado.\n\nServiço: Nagô\nQuando: ${secondOpenDay} às 10:00\n\nSe precisar remarcar, acesse a área do cliente.`,
        error:
          "Integração com WhatsApp não configurada. Defina WHATSAPP_PHONE_NUMBER_ID e WHATSAPP_TOKEN.",
      },
      {
        establishmentId: establishment.id,
        appointmentId: created[3].id,
        type: "REMINDER",
        channel: "WHATSAPP",
        status: "SKIPPED",
        recipient: "11955554444",
        message: "Lembrete: Juliana Prado, seu horário na Studio Aurora é hoje às 11:00.",
        error:
          "Integração com WhatsApp não configurada. Defina WHATSAPP_PHONE_NUMBER_ID e WHATSAPP_TOKEN.",
      },
    ],
  });

  await prisma.rescheduleRequest.create({
    data: {
      establishmentId: establishment.id,
      appointmentId: created[1].id,
      customerId: created[1].customerId,
      requestedDate: parseKey(fifthOpenDay),
      requestedStartMinutes: 900,
      message: "Consigo chegar um pouco mais tarde nesse dia.",
      status: "PENDING",
    },
  });

  await prisma.blockedDate.create({
    data: {
      establishmentId: establishment.id,
      date: parseKey(nextOpenDayKey(12, openWeekdays)),
      reason: "Feriado municipal",
    },
  });

  await prisma.blockedSlot.create({
    data: {
      establishmentId: establishment.id,
      date: parseKey(nextOpenDayKey(5, openWeekdays)),
      startMinutes: 840,
      endMinutes: 900,
      reason: "Manutenção do salão",
    },
  });

  return establishment;
}

async function createNobre() {
  const openWeekdays = [1, 2, 3, 4, 5, 6];
  const establishment = await prisma.establishment.create({
    data: {
      slug: "barbearia-nobre",
      name: "Barbearia Nobre",
      tagline: "Tradição e estilo em cada corte. Reserve seu horário sem esperar.",
      description:
        "Barbearia clássica com atendimento moderno. Cortes, barba, pigmentação e cuidados masculinos em um ambiente reservado.",
      logoUrl: "/barbearia-nobre.svg",
      primaryColor: "#111111",
      secondaryColor: "#8B5CF6",
      softColor: "#F0ECF9",
      phone: "1133334455",
      whatsapp: "11955554444",
      address: "Av. Brigadeiro Faria Lima, 1200 — Itaim Bibi, São Paulo",
      instagram: "@barbearianobre",
      timezone: "America/Sao_Paulo",
      slotIntervalMinutes: 30,
      minAdvanceMinutes: 60,
      maxAdvanceDays: 45,
      cancellationWindowHours: 4,
      autoConfirm: true,
      reminderHoursBefore: 12,
      plan: "STARTER",
      planStatus: "TRIAL",
      isDemo: true,
    },
  });

  const servicesData = [
    {
      name: "Corte masculino",
      description: "Corte na tesoura ou máquina com finalização.",
      durationMinutes: 30,
      priceCents: 5000,
      sortOrder: 0,
    },
    {
      name: "Barba tradicional",
      description: "Toalha quente, navalha e hidratação.",
      durationMinutes: 30,
      priceCents: 4000,
      sortOrder: 1,
    },
    {
      name: "Corte + barba",
      description: "Combo completo com acabamento e hidratação.",
      durationMinutes: 60,
      priceCents: 8000,
      sortOrder: 2,
    },
    {
      name: "Pigmentação",
      description: "Correção de cor e disfarce de fios brancos.",
      durationMinutes: 45,
      priceCents: 7000,
      sortOrder: 3,
    },
  ];

  const services = {};
  for (const data of servicesData) {
    const service = await prisma.service.create({
      data: { ...data, establishmentId: establishment.id },
    });
    services[data.name] = service;
  }

  for (let weekday = 0; weekday < 7; weekday += 1) {
    const open = openWeekdays.includes(weekday);
    const isSaturday = weekday === 6;
    await prisma.businessHours.create({
      data: {
        establishmentId: establishment.id,
        weekday,
        isOpen: open,
        openMinutes: 540,
        closeMinutes: isSaturday ? 1080 : 1200,
        breakStartMinutes: open ? 750 : null,
        breakEndMinutes: open ? 810 : null,
      },
    });
  }

  const hash = await bcrypt.hash("Nobre@2026", 10);
  await prisma.user.create({
    data: {
      establishmentId: establishment.id,
      name: "Rafael Nobre",
      email: "admin@barbearianobre.com",
      passwordHash: hash,
      role: "OWNER",
      lastLoginAt: addDays(new Date(), -2),
    },
  });

  const customersData = [
    { name: "Lucas Martins", phone: "11955554444", email: "lucas.martins@email.com", notes: null },
    { name: "Pedro Henrique", phone: "11944443333", email: null, notes: "Prefere máquina 2." },
    { name: "Thiago Ramos", phone: "11933332222", email: "thiago@email.com", notes: null },
    { name: "Bruno Carvalho", phone: "11922221111", email: null, notes: null },
  ];

  const customers = {};
  for (const data of customersData) {
    const customer = await prisma.customer.create({
      data: { ...data, establishmentId: establishment.id, marketingOptIn: Boolean(data.email) },
    });
    customers[data.phone] = customer;
  }

  const firstOpenDay = nextOpenDayKey(1, openWeekdays);
  const secondOpenDay = nextOpenDayKey(3, openWeekdays);
  const thirdOpenDay = nextOpenDayKey(5, openWeekdays);

  const appointmentsData = [
    {
      code: "NOBRE01",
      phone: "11955554444",
      serviceName: "Corte masculino",
      dateKey: firstOpenDay,
      startMinutes: 540,
      status: "CONFIRMED",
      notes: null,
      source: "SEED",
    },
    {
      code: "NOBRE02",
      phone: "11944443333",
      serviceName: "Corte + barba",
      dateKey: secondOpenDay,
      startMinutes: 900,
      status: "PENDING",
      notes: "Primeira vez na barbearia.",
      source: "PUBLIC",
    },
    {
      code: "NOBRE03",
      phone: "11933332222",
      serviceName: "Barba tradicional",
      dateKey: pastOpenDayKey(4, openWeekdays),
      startMinutes: 660,
      status: "COMPLETED",
      notes: null,
      source: "SEED",
    },
    {
      code: "NOBRE04",
      phone: "11922221111",
      serviceName: "Pigmentação",
      dateKey: thirdOpenDay,
      startMinutes: 660,
      status: "CONFIRMED",
      notes: null,
      source: "ADMIN",
    },
  ];

  const created = [];
  for (const item of appointmentsData) {
    const service = services[item.serviceName];
    const customer = customers[item.phone];
    const appointment = await prisma.appointment.create({
      data: {
        code: item.code,
        establishmentId: establishment.id,
        serviceId: service.id,
        customerId: customer.id,
        date: parseKey(item.dateKey),
        startMinutes: item.startMinutes,
        endMinutes: item.startMinutes + service.durationMinutes,
        status: item.status,
        priceCents: service.priceCents,
        notes: item.notes,
        source: item.source,
      },
      include: { service: true, customer: true },
    });
    created.push(appointment);
  }

  await prisma.notification.create({
    data: {
      establishmentId: establishment.id,
      appointmentId: created[0].id,
      type: "BOOKING_CONFIRMATION",
      channel: "WHATSAPP",
      status: "SKIPPED",
      recipient: "11955554444",
      message: `Olá, Lucas Martins! Seu agendamento na Barbearia Nobre está confirmado.\n\nServiço: Corte masculino\nQuando: ${firstOpenDay} às 09:00`,
      error:
        "Integração com WhatsApp não configurada. Defina WHATSAPP_PHONE_NUMBER_ID e WHATSAPP_TOKEN.",
    },
  });

  await prisma.blockedDate.create({
    data: {
      establishmentId: establishment.id,
      date: parseKey(nextOpenDayKey(15, openWeekdays)),
      reason: "Treinamento da equipe",
    },
  });

  return establishment;
}

async function main() {
  console.log("Limpando dados de demonstração…");
  await resetDatabase();

  console.log("Criando Studio Aurora…");
  const aurora = await createAurora();

  console.log("Criando Barbearia Nobre…");
  const nobre = await createNobre();

  const counts = {
    establishments: await prisma.establishment.count(),
    services: await prisma.service.count(),
    customers: await prisma.customer.count(),
    appointments: await prisma.appointment.count(),
    notifications: await prisma.notification.count(),
  };

  console.log("\nSeed concluído.");
  console.log(`  Estabelecimentos: ${counts.establishments}`);
  console.log(`  Serviços: ${counts.services}`);
  console.log(`  Clientes: ${counts.customers}`);
  console.log(`  Agendamentos: ${counts.appointments}`);
  console.log(`  Notificações: ${counts.notifications}`);
  console.log("\nAcessos de demonstração:");
  console.log(`  ${aurora.name}: /b/${aurora.slug}`);
  console.log("    Admin: admin@local / 123456 (somente desenvolvimento local)");
  console.log("    Cliente: (11) 98888-7777 / código AURORA01");
  console.log(`  ${nobre.name}: /b/${nobre.slug}`);
  console.log("    Admin: admin@barbearianobre.com / Nobre@2026");
  console.log("    Cliente: (11) 95555-4444 / código NOBRE01");
  console.log("\nHorários de exemplo:");
  const preview = await prisma.appointment.findMany({
    where: { code: { in: ["AURORA01", "NOBRE01"] } },
    include: { service: true },
    orderBy: { code: "asc" },
  });
  for (const appointment of preview) {
    console.log(
      `  ${appointment.code}: ${appointment.date.toISOString().slice(0, 10)} às ${minutesToTime(
        appointment.startMinutes,
      )} — ${appointment.service.name}`,
    );
  }
}

main()
  .catch((error) => {
    console.error("Falha ao executar o seed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
