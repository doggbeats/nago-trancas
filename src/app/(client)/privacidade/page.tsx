import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  Cookie,
  Database,
  FileText,
  Lock,
  Mail,
  MessageCircle,
  Share2,
  ShieldCheck,
  Target,
  UserCheck,
  Clock3,
} from "lucide-react";
import { getCurrentCustomer } from "@/lib/session";
import { getDefaultTenant } from "@/lib/tenant";
import { formatPhone, whatsappNumber } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Privacidade e LGPD",
  description:
    "Como a plataforma de agendamento trata seus dados pessoais em conformidade com a LGPD.",
};

const SECTIONS = [
  {
    icon: Database,
    title: "Quais dados coletamos",
    body: "Coletamos apenas o necessário para organizar o atendimento: nome, WhatsApp, e-mail (opcional), observações que você decide enviar, serviço escolhido, data e horário. O histórico de agendamentos fica vinculado ao seu cadastro no estabelecimento.",
  },
  {
    icon: Target,
    title: "Para que usamos",
    body: "Os dados são usados para confirmar, lembrar, remarcar ou cancelar atendimentos, identificar você na área do cliente e manter o histórico do estabelecimento. Não usamos seus dados para finalidades diferentes sem aviso.",
  },
  {
    icon: UserCheck,
    title: "Base legal",
    body: "O tratamento acontece para executar o serviço de agendamento que você solicitou, cumprir obrigações legais do estabelecimento e, quando aplicável, com o seu consentimento. Você pode revogar o consentimento a qualquer momento.",
  },
  {
    icon: Share2,
    title: "Com quem compartilhamos",
    body: "Apenas com o estabelecimento escolhido e com prestadores estritamente necessários para operar o serviço, como hospedagem e o provedor oficial de WhatsApp quando configurado. Não vendemos dados pessoais.",
  },
  {
    icon: Clock3,
    title: "Por quanto tempo guardamos",
    body: "Mantemos os dados enquanto forem necessários para o histórico de atendimento e para cumprir obrigações legais. Depois desse período, os dados são eliminados ou anonimizados de forma segura.",
  },
  {
    icon: Cookie,
    title: "Cookies e sessão",
    body: "Usamos cookies essenciais para manter sua sessão segura e lembrar o último agendamento consultado neste dispositivo, sem rastreamento publicitário. Essa referência também pode ficar no armazenamento local do navegador. Você pode sair da área do cliente a qualquer momento ou limpar os cookies nas configurações do navegador.",
  },
  {
    icon: Lock,
    title: "Segurança",
    body: "As senhas do painel são armazenadas com hash, as sessões são assinadas e expiram automaticamente, e cada estabelecimento enxerga somente os próprios dados. O acesso à área do cliente exige WhatsApp e código de agendamento.",
  },
];

export default async function PrivacyPage() {
  const customer = await getCurrentCustomer();
  const tenant = customer?.establishment ?? (await getDefaultTenant());
  const contactWhatsApp = tenant?.whatsapp ? whatsappNumber(tenant.whatsapp) : null;

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pb-20 pt-6 sm:px-6 sm:pt-10">
      <Link
        href={customer ? "/perfil" : "/"}
        className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {customer ? "Voltar ao perfil" : "Voltar ao agendamento"}
      </Link>

      <header className="mt-4 overflow-hidden rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-soft text-brand">
            <ShieldCheck className="h-5 w-5" />
          </span>
          <div>
            <p className="section-label">Privacidade e LGPD</p>
            <h1 className="mt-0.5 font-display text-2xl font-semibold leading-tight sm:text-3xl">
              Seus dados, tratados com cuidado.
            </h1>
          </div>
        </div>

        <p className="mt-4 max-w-2xl text-[13px] leading-relaxed text-muted">
          Esta política explica, de forma direta, como a plataforma de agendamento coleta, usa e
          protege as informações de quem reserva horários
          {tenant ? ` com ${tenant.name}` : ""}. Ela segue a Lei Geral de Proteção de Dados
          (Lei nº 13.709/2018).
        </p>

        <div className="mt-4 flex flex-wrap gap-2 text-[11px] font-semibold text-muted">
          <span className="rounded-full bg-canvas px-3 py-1.5">Sem venda de dados</span>
          <span className="rounded-full bg-canvas px-3 py-1.5">Sessão segura</span>
          <span className="rounded-full bg-canvas px-3 py-1.5">Acesso por código</span>
          <span className="rounded-full bg-canvas px-3 py-1.5">Você pode solicitar exclusão</span>
        </div>
      </header>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          return (
            <article key={section.title} className="card p-5">
              <div className="flex items-center gap-2.5">
                <span className="grid h-8 w-8 place-items-center rounded-xl bg-brand-soft text-brand">
                  <Icon className="h-4 w-4" />
                </span>
                <h2 className="font-display text-base font-semibold leading-tight">
                  {section.title}
                </h2>
              </div>
              <p className="mt-2.5 text-[11.5px] leading-relaxed text-muted">{section.body}</p>
            </article>
          );
        })}
      </div>

      <section className="card mt-4 p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
            <FileText className="h-4 w-4" />
          </span>
          <h2 className="font-display text-lg font-semibold leading-tight">Seus direitos</h2>
        </div>

        <ul className="mt-3 grid gap-1.5 text-[11.5px] leading-relaxed text-muted sm:grid-cols-2">
          {[
            "Confirmar se tratamos seus dados",
            "Acessar os dados que temos sobre você",
            "Corrigir informações incompletas ou desatualizadas",
            "Solicitar anonimização, bloqueio ou eliminação",
            "Revogar o consentimento quando aplicável",
            "Saber com quem compartilhamos informações",
          ].map((right) => (
            <li key={right} className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand" />
              {right}
            </li>
          ))}
        </ul>

        <p className="mt-3 rounded-xl bg-canvas px-3.5 py-3 text-[10.5px] leading-relaxed text-muted">
          Para exercer um direito, fale com o estabelecimento pelo WhatsApp ou pelo e-mail de
          contato. A plataforma apoia o atendimento, mas o controlador dos dados do atendimento é o
          próprio estabelecimento.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {contactWhatsApp && tenant ? (
            <a
              href={`https://wa.me/${contactWhatsApp}`}
              target="_blank"
              rel="noreferrer"
              className="btn-brand !h-10 !px-4 text-[12px]"
            >
              <MessageCircle className="h-4 w-4" />
              Falar com {tenant.name}
            </a>
          ) : null}
          <Link href="/minha-conta" className="btn-secondary !h-10 !px-4 text-[12px]">
            <UserCheck className="h-4 w-4" />
            Minha área
          </Link>
        </div>
      </section>

      <footer className="mt-4 rounded-2xl bg-white px-4 py-3 text-[10.5px] leading-relaxed text-muted ring-1 ring-line">
        <p className="flex flex-wrap items-center gap-2">
          <Mail className="h-3.5 w-3.5 text-brand" />
          <span>
            Última atualização: {new Intl.DateTimeFormat("pt-BR").format(new Date())}.
          </span>
          {tenant ? (
            <span className="text-zinc-400">
              · Contato: {tenant.phone ? formatPhone(tenant.phone) : tenant.name}
            </span>
          ) : null}
        </p>
      </footer>
    </div>
  );
}
