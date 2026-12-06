import type { Metadata } from "next";
import Link from "next/link";
import {
  AtSign,
  BadgeCheck,
  CalendarRange,
  CreditCard,
  ExternalLink,
  Globe2,
  Camera,
  MapPin,
  Palette,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { ActionForm } from "@/components/admin/action-form";
import { CopyLinkButton } from "@/components/admin/copy-link-button";
import { StoreLogo } from "@/components/brand/store-logo";
import { saveBrandingAction } from "@/app/actions/admin";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { formatPhone } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Configurações" };

const PLAN_INFO = {
  STARTER: {
    name: "Starter",
    tagline: "Para começar a receber reservas.",
    features: [
      "Página pública de agendamento",
      "Agenda, serviços e clientes",
      "Lembretes por WhatsApp",
    ],
  },
  PRO: {
    name: "Pro",
    tagline: "Para negócios que já têm movimento diário.",
    features: [
      "Tudo do Starter",
      "Reagendamento com aprovação",
      "Relatórios de receita e ocupação",
    ],
  },
  SCALE: {
    name: "Scale",
    tagline: "Para operações com mais de uma unidade.",
    features: [
      "Tudo do Pro",
      "Múltiplas unidades e equipe",
      "Estrutura pronta para faturamento",
    ],
  },
} as const;

const PLAN_STATUS_LABELS = {
  TRIAL: "Período de teste",
  ACTIVE: "Ativo",
  PAST_DUE: "Pagamento pendente",
  CANCELED: "Cancelado",
} as const;

const ROLE_LABELS = {
  OWNER: "Proprietário",
  STAFF: "Equipe",
} as const;

const TIMEZONES = [
  { value: "America/Sao_Paulo", label: "Brasília / São Paulo (GMT-3)" },
  { value: "America/Bahia", label: "Bahia (GMT-3)" },
  { value: "America/Fortaleza", label: "Fortaleza (GMT-3)" },
  { value: "America/Recife", label: "Recife (GMT-3)" },
  { value: "America/Belem", label: "Belém (GMT-3)" },
  { value: "America/Manaus", label: "Manaus (GMT-4)" },
  { value: "America/Cuiaba", label: "Cuiabá (GMT-4)" },
  { value: "America/Porto_Velho", label: "Porto Velho (GMT-4)" },
  { value: "America/Boa_Vista", label: "Boa Vista (GMT-4)" },
  { value: "America/Rio_Branco", label: "Rio Branco (GMT-5)" },
  { value: "America/Noronha", label: "Fernando de Noronha (GMT-2)" },
];

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "long",
  year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

export default async function AdminConfigPage() {
  const { user, establishment } = await requireAdmin();

  const account = await prisma.user.findUnique({
    where: { id: user.id },
    select: { lastLoginAt: true, createdAt: true },
  });

  const plan = PLAN_INFO[establishment.plan];
  const publicPath = `/b/${establishment.slug}`;
  const timezoneOptions = TIMEZONES.some((item) => item.value === establishment.timezone)
    ? TIMEZONES
    : [
        { value: establishment.timezone, label: establishment.timezone },
        ...TIMEZONES,
      ];

  return (
    <div>
      <AdminPageHeader
        title="Configurações"
        subtitle="Identidade visual, contato público, fuso horário e detalhes do plano."
        action={
          <Link
            href={publicPath}
            target="_blank"
            rel="noreferrer"
            className="btn-secondary !h-10 !px-4 text-[12px]"
          >
            Abrir página pública
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="grid gap-4 xl:grid-cols-12">
        <section className="card p-5 xl:col-span-8">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
              <Palette className="h-4 w-4" />
            </span>
            <div>
              <p className="section-label">Identidade</p>
              <h2 className="font-display text-lg font-semibold leading-tight">
                Página pública do estabelecimento
              </h2>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4 rounded-2xl bg-canvas p-4">
            <StoreLogo
              name={establishment.name}
              logoUrl={establishment.logoUrl}
              primaryColor={establishment.primaryColor}
              secondaryColor={establishment.secondaryColor}
              softColor={establishment.softColor}
              size="md"
            />
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-lg font-semibold leading-tight">
                {establishment.name}
              </p>
              <p className="truncate text-[11.5px] text-muted">{establishment.tagline}</p>
            </div>
            <div className="flex items-center gap-1.5">
              {[establishment.primaryColor, establishment.secondaryColor, establishment.softColor].map(
                (color) => (
                  <span
                    key={color}
                    className="h-7 w-7 rounded-full ring-1 ring-black/10"
                    style={{ backgroundColor: color }}
                    title={color}
                  />
                ),
              )}
            </div>
          </div>

          <ActionForm
            action={saveBrandingAction}
            submitLabel="Salvar configurações"
            className="mt-5 grid gap-4"
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="config-name" className="label">
                  Nome do estabelecimento
                </label>
                <input
                  id="config-name"
                  name="name"
                  defaultValue={establishment.name}
                  className="field"
                  maxLength={80}
                  required
                />
              </div>
              <div>
                <label htmlFor="config-logo" className="label">
                  Logo <span className="font-normal text-muted">(URL)</span>
                </label>
                <input
                  id="config-logo"
                  name="logoUrl"
                  defaultValue={establishment.logoUrl ?? ""}
                  className="field"
                  placeholder="/studio-aurora.svg ou https://…"
                  maxLength={500}
                />
              </div>
            </div>

            <div>
              <label htmlFor="config-tagline" className="label">
                Chamada principal
              </label>
              <input
                id="config-tagline"
                name="tagline"
                defaultValue={establishment.tagline}
                className="field"
                maxLength={160}
                required
              />
              <p className="mt-1 text-[10.5px] text-muted">
                Aparece logo abaixo do nome na primeira tela do agendamento.
              </p>
            </div>

            <div>
              <label htmlFor="config-description" className="label">
                Descrição <span className="font-normal text-muted">(opcional)</span>
              </label>
              <textarea
                id="config-description"
                name="description"
                defaultValue={establishment.description ?? ""}
                className="field-area !min-h-20"
                maxLength={600}
                placeholder="Conte em poucas linhas o que torna seu atendimento especial."
              />
            </div>

            <div>
              <p className="label">Cores da marca</p>
              <div className="grid gap-3 sm:grid-cols-3">
                <ColorField
                  id="config-primary"
                  name="primaryColor"
                  label="Principal"
                  defaultValue={establishment.primaryColor}
                />
                <ColorField
                  id="config-secondary"
                  name="secondaryColor"
                  label="Secundária"
                  defaultValue={establishment.secondaryColor}
                />
                <ColorField
                  id="config-soft"
                  name="softColor"
                  label="Suave / fundos"
                  defaultValue={establishment.softColor}
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="config-phone" className="label">
                  Telefone
                </label>
                <input
                  id="config-phone"
                  name="phone"
                  defaultValue={establishment.phone ?? ""}
                  className="field"
                  placeholder="(11) 3000-0000"
                  maxLength={30}
                />
              </div>
              <div>
                <label htmlFor="config-whatsapp" className="label">
                  WhatsApp
                </label>
                <input
                  id="config-whatsapp"
                  name="whatsapp"
                  defaultValue={establishment.whatsapp ?? ""}
                  className="field"
                  placeholder="(11) 99999-9999"
                  maxLength={30}
                />
              </div>
            </div>

            <div>
              <label htmlFor="config-address" className="label">
                Endereço <span className="font-normal text-muted">(opcional)</span>
              </label>
              <input
                id="config-address"
                name="address"
                defaultValue={establishment.address ?? ""}
                className="field"
                placeholder="Rua, número, bairro e cidade"
                maxLength={200}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="config-instagram" className="label">
                  Instagram <span className="font-normal text-muted">(opcional)</span>
                </label>
                <input
                  id="config-instagram"
                  name="instagram"
                  defaultValue={establishment.instagram ?? ""}
                  className="field"
                  placeholder="@seu.atelie"
                  maxLength={100}
                />
              </div>
              <div>
                <label htmlFor="config-timezone" className="label">
                  Fuso horário
                </label>
                <select
                  id="config-timezone"
                  name="timezone"
                  defaultValue={establishment.timezone}
                  className="field"
                >
                  {timezoneOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </ActionForm>
        </section>

        <div className="grid content-start gap-4 xl:col-span-4">
          <section className="card p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
                <Globe2 className="h-4 w-4" />
              </span>
              <div>
                <p className="section-label">Divulgação</p>
                <h2 className="font-display text-lg font-semibold leading-tight">Seu link público</h2>
              </div>
            </div>

            <p className="mt-3 break-all rounded-xl bg-canvas px-3.5 py-3 font-mono text-[11.5px] text-zinc-600">
              {publicPath}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <CopyLinkButton path={publicPath} />
              <Link
                href={publicPath}
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 text-[11.5px] font-semibold text-brand transition hover:bg-brand-soft"
              >
                Abrir
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>

            <p className="mt-3 flex items-start gap-2 text-[10.5px] leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
              Cada estabelecimento tem um endereço próprio. Os dados de agenda e clientes ficam
              isolados por estabelecimento.
            </p>
          </section>

          <section id="plano" className="card scroll-mt-24 overflow-hidden">
            <div
              className="p-5 text-white"
              style={{
                background: `linear-gradient(135deg, ${establishment.primaryColor}, ${establishment.secondaryColor})`,
              }}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/75">
                    Seu plano
                  </p>
                  <p className="mt-1 font-display text-2xl font-semibold leading-tight">{plan.name}</p>
                </div>
                <span className="rounded-full bg-white/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide backdrop-blur">
                  {PLAN_STATUS_LABELS[establishment.planStatus]}
                </span>
              </div>
              <p className="mt-1.5 text-[11.5px] leading-relaxed text-white/80">{plan.tagline}</p>
            </div>

            <div className="p-5">
              <ul className="grid gap-2">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2 text-[11.5px] text-muted">
                    <BadgeCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
                    {feature}
                  </li>
                ))}
              </ul>

              <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4 text-[10.5px]">
                <div className="rounded-xl bg-canvas px-3 py-2">
                  <p className="font-bold text-ink">Cliente desde</p>
                  <p className="mt-0.5 text-muted">
                    {dateFormatter.format(establishment.createdAt)}
                  </p>
                </div>
                <div className="rounded-xl bg-canvas px-3 py-2">
                  <p className="font-bold text-ink">Status</p>
                  <p className="mt-0.5 text-muted">
                    {PLAN_STATUS_LABELS[establishment.planStatus]}
                  </p>
                </div>
              </div>

              <p className="mt-3 flex items-start gap-2 rounded-xl bg-brand-soft/60 px-3 py-2 text-[10px] leading-relaxed text-brand">
                <CreditCard className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                A arquitetura já separa plano, status e estabelecimento. A cobrança pode ser
                conectada depois sem alterar a agenda.
              </p>
            </div>
          </section>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <section className="card p-5 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
              <UserRound className="h-4 w-4" />
            </span>
            <div>
              <p className="section-label">Sua conta</p>
              <h2 className="font-display text-lg font-semibold leading-tight">{user.name}</h2>
            </div>
          </div>

          <dl className="mt-4 grid gap-2.5 text-[11.5px]">
            <AccountRow icon={<AtSign className="h-3.5 w-3.5" />} label="E-mail" value={user.email} />
            <AccountRow
              icon={<BadgeCheck className="h-3.5 w-3.5" />}
              label="Permissão"
              value={ROLE_LABELS[user.role]}
            />
            <AccountRow
              icon={<CalendarRange className="h-3.5 w-3.5" />}
              label="Último acesso"
              value={
                account?.lastLoginAt
                  ? dateTimeFormatter.format(account.lastLoginAt)
                  : "Primeiro acesso"
              }
            />
          </dl>

          <p className="mt-3 text-[10.5px] leading-relaxed text-muted">
            Para alterar e-mail ou senha, fale com o responsável técnico do sistema. Sessões são
            assinadas e expiram automaticamente.
          </p>
        </section>

        <section className="card p-5 lg:col-span-7">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <p className="section-label">Contato exibido</p>
              <h2 className="font-display text-lg font-semibold leading-tight">
                Como o cliente encontra você
              </h2>
            </div>
          </div>

          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            <ContactCard
              icon={<Phone className="h-3.5 w-3.5" />}
              label="Telefone"
              value={establishment.phone ? formatPhone(establishment.phone) : "Não informado"}
            />
            <ContactCard
              icon={<Phone className="h-3.5 w-3.5" />}
              label="WhatsApp"
              value={establishment.whatsapp ? formatPhone(establishment.whatsapp) : "Não informado"}
            />
            <ContactCard
              icon={<MapPin className="h-3.5 w-3.5" />}
              label="Endereço"
              value={establishment.address || "Não informado"}
            />
            <ContactCard
              icon={<Camera className="h-3.5 w-3.5" />}
              label="Instagram"
              value={establishment.instagram || "Não informado"}
            />
          </div>

          <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
            <Link
              href="/admin/horarios"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[11.5px] font-semibold text-ink transition hover:bg-zinc-50"
            >
              <CalendarRange className="h-3.5 w-3.5 text-brand" />
              Horários e regras
            </Link>
            <Link
              href="/admin/notificacoes"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[11.5px] font-semibold text-ink transition hover:bg-zinc-50"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-brand" />
              Notificações
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}

function ColorField({
  id,
  name,
  label,
  defaultValue,
}: {
  id: string;
  name: string;
  label: string;
  defaultValue: string;
}) {
  return (
    <label
      htmlFor={id}
      className="flex items-center gap-3 rounded-xl border border-line bg-white px-3 py-2.5"
    >
      <span className="relative h-8 w-8 shrink-0 overflow-hidden rounded-lg ring-1 ring-black/10">
        <input
          id={id}
          name={name}
          type="color"
          defaultValue={defaultValue}
          className="absolute -inset-2 h-[calc(100%+1rem)] w-[calc(100%+1rem)] cursor-pointer border-0 bg-transparent p-0"
        />
      </span>
      <span className="min-w-0">
        <span className="block text-[10px] font-bold uppercase tracking-wide text-muted">
          {label}
        </span>
        <span className="block font-mono text-[10.5px] text-zinc-500">{defaultValue}</span>
      </span>
    </label>
  );
}

function AccountRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-xl bg-canvas px-3 py-2.5">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-white text-brand ring-1 ring-line">
        {icon}
      </span>
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-muted">{label}</dt>
      <dd className="ml-auto max-w-[60%] truncate text-right font-semibold text-ink">{value}</dd>
    </div>
  );
}

function ContactCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2.5">
      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-muted">
        <span className="text-brand">{icon}</span>
        {label}
      </p>
      <p className="mt-1 truncate text-[12px] font-semibold text-ink">{value}</p>
    </div>
  );
}
