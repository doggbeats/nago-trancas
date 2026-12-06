# Agenda Studio

Plataforma de agendamento online multiempresa, feita para negócios que atendem com hora marcada — salões, barbearias, estúdios e clínicas. O cliente escolhe um horário em poucos toques no celular; o estabelecimento gerencia tudo em um painel próprio.

Interface mobile-first com calendário mensal, horários reais, confirmação com código único e área do cliente. Cada estabelecimento tem sua própria página pública, serviços, equipe, regras de horário e dados isolados.

## Sumário

- [Visão geral](#visão-geral)
- [Stack](#stack)
- [Requisitos](#requisitos)
- [Executando localmente](#executando-localmente)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Dados de demonstração](#dados-de-demonstração)
- [Rotas](#rotas)
- [Scripts](#scripts)
- [Arquitetura](#arquitetura)
- [Regras de disponibilidade](#regras-de-disponibilidade)
- [Integridade do agendamento](#integridade-do-agendamento)
- [Autenticação e permissões](#autenticação-e-permissões)
- [WhatsApp](#whatsapp)
- [LGPD e privacidade](#lgpd-e-privacidade)
- [Deploy em produção](#deploy-em-produção)
- [Limitações conhecidas](#limitações-conhecidas)

## Visão geral

### Página pública

- Logo circular, nome da loja, texto de boas-vindas, calendário e horários na mesma tela — sem etapas escondidas atrás de menus.
- Calendário mensal com navegação, domingo a sábado, dias disponíveis/esgotados/fechados, bloqueio de datas passadas e legenda.
- Grade de horários abaixo do calendário, recalculada no servidor. Horários ocupados ficam desabilitados; o selecionado usa a cor da marca.
- Formulário de reserva com nome, WhatsApp, serviço, e-mail e observações opcionais.
- Tela de confirmação com código único, resumo do atendimento, link para Google Calendar, download `.ics`, contato por WhatsApp e atalho para a área do cliente.
- Navegação inferior fixa no celular: **Início**, **Agendar**, **Meus horários** e **Perfil**, com suporte a safe-area.
- Identidade visual configurável por estabelecimento (cores, logo, textos e contatos).

### Área do cliente

- Acesso por WhatsApp + código do agendamento, criando uma sessão própria do cliente.
- Próximos horários e histórico, com status, serviço, data, hora, valor e código.
- Cancelamento online respeitando a janela mínima definida pelo estabelecimento.
- Solicitação de reagendamento com data e horário desejados.
- Atualização de nome, e-mail e telefone.
- Página de privacidade/LGPD e logout do dispositivo.

### Painel administrativo

- Login com e-mail e senha (hash bcrypt) e sessão em cookie `httpOnly`.
- Visão geral com métricas, próximos atendimentos, serviços mais procurados e notificações recentes.
- Agenda por dia, semana e mês.
- Lista de agendamentos com filtros (status, data, busca) e paginação.
- Gestão de serviços: criar/editar, duração, preço, ordem, ativar/desativar.
- Horários da semana, intervalos, bloqueios por data, bloqueios por horário e feriados.
- Regras do negócio: intervalo de slots, antecedência mínima, máximo de dias à frente, janela de cancelamento, confirmação automática e lembrete.
- Clientes do estabelecimento com histórico.
- Notificações com status real de envio (`PENDING`, `SENT`, `FAILED`, `SKIPPED`).
- Configurações de marca, link público, plano e dados da conta.

### Multiempresa

- Um registro `Establishment` por negócio; tudo é filtrado por `establishmentId`.
- Link público em `/b/[slug]`; a raiz `/` exibe o estabelecimento definido em `DEFAULT_TENANT_SLUG`.
- Sessões de admin e de cliente carregam o tenant, e toda consulta/escrita valida esse vínculo.
- A estrutura já contempla planos (`PlanTier`, `PlanStatus`) e múltiplos usuários por estabelecimento.

## Stack

- **Next.js 16.5** (App Router, Server Components, Server Actions, Proxy)
- **React 19** e **TypeScript**
- **Tailwind CSS 4**
- **PostgreSQL** + **Prisma ORM 6**
- **Zod** para validação
- **jose** para JWT de sessão e **bcryptjs** para senhas
- **date-fns** / **date-fns-tz** para datas e fusos
- **lucide-react** para ícones

## Requisitos

- Node.js 20.9 ou superior
- PostgreSQL 14 ou superior
- npm

## Executando localmente

1. **Crie o banco**

   ```sql
   CREATE DATABASE agenda_studio;
   ```

2. **Instale as dependências**

   ```bash
   npm install
   ```

3. **Configure o ambiente**

   ```bash
   copy .env.example .env
   ```

   No `.env`, ajuste ao menos `DATABASE_URL` e `AUTH_SECRET`. Em desenvolvimento, `SESSION_COOKIE_SECURE="false"` permite cookies em HTTP local.

4. **Aplique as migrations e gere o client**

   ```bash
   npx prisma migrate deploy
   npx prisma generate
   ```

   Para criar novas migrations durante o desenvolvimento, use `npm run db:migrate`.

5. **Popule os dados de demonstração (somente desenvolvimento)**

   ```bash
   npm run db:seed
   ```

6. **Suba o servidor**

   ```bash
   npm run dev
   ```

   Acesse [http://localhost:3000](http://localhost:3000).

## Variáveis de ambiente

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `DATABASE_URL` | Sim | String de conexão PostgreSQL. |
| `AUTH_SECRET` | Sim em produção | Chave usada para assinar JWT. Use pelo menos 32 caracteres aleatórios. Em desenvolvimento há um fallback inseguro. |
| `SESSION_COOKIE_SECURE` | Recomendada | `true` envia cookies apenas por HTTPS. O padrão em produção já é seguro. |
| `DEFAULT_TENANT_SLUG` | Não | Slug exibido na raiz `/`. Padrão: `studio-aurora`. |
| `NEXT_PUBLIC_SHOW_DEMO_HINTS` | Não | Mostra atalhos de demonstração na área do cliente. Use `false` em produção. |
| `WHATSAPP_API_URL` | Não | Base da API oficial. Padrão: `https://graph.facebook.com/v21.0`. |
| `WHATSAPP_PHONE_NUMBER_ID` | Não | ID do número no WhatsApp Cloud API. |
| `WHATSAPP_TOKEN` | Não | Token de acesso da API. |

Gere um segredo com:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Dados de demonstração

`npm run db:seed` **apaga os dados atuais** e recria dois estabelecimentos de exemplo. Nunca rode esse script contra um banco de produção.

### Studio Aurora

- Página pública: `/b/studio-aurora` (também é a raiz padrão)
- Admin local: `admin@local` / `123456` (somente desenvolvimento local)
- Cliente: WhatsApp `(11) 98888-7777` e código `AURORA01`

### Barbearia Nobre

- Página pública: `/b/barbearia-nobre`
- Admin: `admin@barbearianobre.com` / `Nobre@2026`
- Cliente: WhatsApp `(11) 95555-4444` e código `NOBRE01`

Os agendamentos de demonstração usam `source: "SEED"` e pertencem somente aos tenants marcados com `isDemo: true`. Nenhum dado fictício é misturado a reservas reais: a seed recria o banco do zero e não é executada pela aplicação.

## Rotas

### Públicas

| Rota | Descrição |
| --- | --- |
| `/` | Página pública do tenant padrão. |
| `/b/[slug]` | Página pública de um estabelecimento. |
| `/agendamento/[code]` | Confirmação/detalhes de um agendamento pelo código. |
| `/minha-conta` | Login e área do cliente. |
| `/perfil` | Perfil do cliente autenticado. |
| `/privacidade` | Política de privacidade e LGPD. |

### Autenticação administrativa

| Rota | Descrição |
| --- | --- |
| `/admin/login` | Login do painel. |
| `/admin` | Visão geral. |
| `/admin/agenda` | Agenda diária, semanal e mensal. |
| `/admin/agendamentos` | Lista e filtros de agendamentos. |
| `/admin/clientes` | Clientes do estabelecimento. |
| `/admin/servicos` | Serviços. |
| `/admin/horarios` | Horários, bloqueios e regras. |
| `/admin/notificacoes` | Histórico de notificações. |
| `/admin/config` | Marca, link público, plano e conta. |

### API

| Rota | Método | Descrição |
| --- | --- | --- |
| `/api/availability` | `GET` | Disponibilidade do mês ou de um dia para um serviço. |
| `/api/bookings` | `POST` | Cria um agendamento com validação e trava de concorrência. |
| `/api/bookings/[code]/calendar` | `GET` | Baixa o evento `.ics` do agendamento. |

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento. |
| `npm run build` | Build de produção. |
| `npm run start` | Sobe o build de produção. |
| `npm run lint` | ESLint. |
| `npm run db:generate` | Gera o Prisma Client. |
| `npm run db:migrate` | Cria/aplica migrations em desenvolvimento. |
| `npm run db:deploy` | Aplica migrations existentes (produção). |
| `npm run db:push` | Sincroniza o schema sem migration (prototipagem). |
| `npm run db:seed` | Recria os dados de demonstração. |
| `npm run db:studio` | Abre o Prisma Studio. |
| `npm run db:reset` | Recria o banco e roda a seed. **Apaga tudo.** |

## Arquitetura

```text
src/
  app/
    (client)/              área do cliente (layout com header/nav público)
    admin/(panel)/         painel protegido
    admin/login/           login fora do grupo protegido
    agendamento/[code]/    confirmação pública
    api/                   availability, bookings e calendário
    actions/               server actions (auth, admin, cliente)
    b/[slug]/              página pública por tenant
  components/
    admin/                 shell, formulários e ações do painel
    booking/               calendário, serviços, slots e modal
    brand/                 logo circular
    client/                acesso, cartões e perfil
    layout/                header, footer e navegação inferior
  lib/
    availability.ts        motor de disponibilidade
    bookings.ts            criação/cancelamento/reagendamento
    notifications.ts       WhatsApp Cloud API e registro de status
    public-page.ts         carga de dados da página pública
    session.ts             JWT, cookies e guards
    tenant.ts              resolução de estabelecimento
    time.ts                datas, fusos e minutos
    validation.ts          schemas Zod
  proxy.ts                 proteção de borda de /admin e /perfil
prisma/
  schema.prisma
  migrations/
  seed.mjs
```

### Modelo de dados

- `Establishment`: tenant, marca, contatos, fuso, regras e plano.
- `User`: acesso ao painel, vinculado a um estabelecimento.
- `Service`: duração, preço, ordem e ativação.
- `BusinessHours`: um registro por dia da semana, com abertura, fechamento e intervalo.
- `BlockedDate` e `BlockedSlot`: feriados/folgas e bloqueios pontuais.
- `Customer`: cliente único por telefone dentro do estabelecimento.
- `Appointment`: data (`@db.Date`), minutos de início/fim, status, código único e origem.
- `RescheduleRequest`: pedido de novo horário, com status.
- `Notification`: tipo, destinatário, mensagem, status e referência do provedor.

### Datas e horários

- Datas são salvas como `@db.Date` em meia-noite UTC, evitando deslocamentos por fuso.
- Horários são inteiros em minutos desde 00:00 (`540` = `09:00`).
- Cálculos de "hoje", "agora" e janela de agendamento usam o fuso do estabelecimento via `date-fns-tz`.

## Regras de disponibilidade

Um horário só é oferecido quando **todas** as condições abaixo são verdadeiras:

1. O dia está dentro da janela (`hoje` até `maxAdvanceDays`).
2. O dia da semana está aberto em `BusinessHours`.
3. A data não está em `BlockedDate`.
4. O intervalo `[início, início + duração do serviço)` não cruza:
   - o intervalo de almoço/pausa;
   - um `BlockedSlot`;
   - outro agendamento com status `PENDING` ou `CONFIRMED`.
5. Para hoje, o início respeita `minAdvanceMinutes`.
6. O atendimento termina antes do fechamento.

A disponibilidade é sempre recalculada no servidor. O cliente e o painel apenas exibem o resultado; nenhuma decisão de negócio depende do navegador.

## Integridade do agendamento

Para impedir double-booking mesmo com requisições simultâneas:

- A criação roda em transação serializável.
- Um `pg_advisory_xact_lock(hashtext(establishmentId))` serializa reservas do mesmo estabelecimento.
- Os horários são revalidados dentro da transação.
- Um índice único parcial no banco cobre apenas agendamentos ativos:

  ```sql
  CREATE UNIQUE INDEX "Appointment_active_slot_key"
  ON "Appointment" ("establishmentId", "date", "startMinutes")
  WHERE status IN ('PENDING', 'CONFIRMED');
  ```

Se duas pessoas tentarem o mesmo horário, uma conclui e a outra recebe `409` com mensagem clara.

## Autenticação e permissões

- Sessões são JWT assinados com `AUTH_SECRET` (HS256, emissor `agenda-studio`).
- Cookies `agenda_admin` e `agenda_client` são `httpOnly`, `sameSite=lax` e `secure` em produção.
- O admin é validado novamente no banco a cada requisição (`requireAdmin`), incluindo vínculo com o tenant e status ativo.
- O cliente é validado por `requireCustomer`, que confere o vínculo com o estabelecimento.
- `src/proxy.ts` faz uma checagem de borda: sem cookie, `/admin/*` redireciona para `/admin/login` e `/perfil` redireciona para `/minha-conta`. A validação completa continua nos layouts e em cada server action.
- Server actions também chamam os guards — nunca confiam apenas na proteção de rota.
- Login e acesso do cliente têm rate limit em memória (8 e 10 tentativas por 15 minutos, respectivamente).
- Toda consulta do painel e da área do cliente inclui `establishmentId`, impedindo vazamento entre tenants.

## WhatsApp

A integração usa a **WhatsApp Cloud API oficial**. O fluxo é:

1. A aplicação monta a mensagem e chama o provedor.
2. O resultado é registrado em `Notification` com status `SENT`, `FAILED` ou `SKIPPED`.
3. Se `WHATSAPP_PHONE_NUMBER_ID` e `WHATSAPP_TOKEN` não estiverem configurados, o status é `SKIPPED` com o motivo — **nada é simulado** e nenhum envio falso aparece como sucesso.

Para habilitar:

1. Crie um app no Meta for Developers com o produto WhatsApp.
2. Obtenha o `phone number ID` e um token de acesso.
3. Preencha as variáveis no `.env`.
4. Em produção, use um token permanente e mantenha os modelos de mensagem aprovados quando exigido pela Meta.

O painel em `/admin/notificacoes` mostra o status real de cada tentativa.

## LGPD e privacidade

- Coleta mínima: nome, WhatsApp e, opcionalmente, e-mail e observações.
- Dados de clientes são visíveis apenas para o estabelecimento dono e para o próprio cliente.
- Sessões expiram (7 dias para admin, 30 dias para cliente) e podem ser encerradas pelo logout.
- A página `/privacidade` descreve finalidade, base legal, retenção e direitos do titular.
- O cliente pode corrigir os próprios dados no perfil.
- Exclusão de dados pode ser solicitada ao estabelecimento; o modelo permite anonimização/remoção por tenant.
- Não há venda ou compartilhamento de dados entre estabelecimentos.
- Em produção, use HTTPS, `SESSION_COOKIE_SECURE=true`, backups protegidos e acesso restrito ao banco.

## Deploy em produção

1. Provisione PostgreSQL e configure `DATABASE_URL`.
2. Defina um `AUTH_SECRET` forte e `SESSION_COOKIE_SECURE=true`.
3. Defina `NEXT_PUBLIC_SHOW_DEMO_HINTS=false`.
4. Rode `npm ci`, `npx prisma migrate deploy` e `npm run build`.
5. Inicie com `npm run start` (ou pela plataforma de hospedagem).
6. **Não execute a seed** e não use as credenciais de demonstração.
7. Configure as variáveis do WhatsApp somente se for realmente enviar mensagens.

Para adicionar um novo estabelecimento em produção, crie o registro `Establishment`, o `User` administrador com hash bcrypt, os serviços, os horários da semana e as regras. A página pública passa a responder em `/b/[slug]`; para torná-la a raiz, ajuste `DEFAULT_TENANT_SLUG`.

## Limitações conhecidas

- O rate limit é em memória e vale por processo. Em várias instâncias, use Redis ou um serviço equivalente.
- O envio de WhatsApp usa mensagens de texto simples; modelos aprovados e fluxos de opt-in devem ser tratados conforme as políticas da Meta.
- Não há integração de pagamentos nem envio de e-mail nesta versão.
- A confirmação automática é uma regra por estabelecimento (`autoConfirm`); quando desligada, a reserva fica `PENDING` até o painel confirmar.
- O download `.ics` é gerado sob demanda e não sincroniza alterações futuras com o calendário do dispositivo.

## Verificação

Antes de publicar, rode:

```bash
npm run lint
npx tsc --noEmit
npm run build
```

O projeto compila com zero erros de lint e TypeScript. Os fluxos públicos, a criação de agendamento, o bloqueio de double-booking, a área do cliente e as rotas administrativas foram validados em runtime.
