import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Check, Clock3, Pencil, Plus, Sparkles, Tag, ToggleLeft, ToggleRight } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { ActionForm, MiniActionForm } from "@/components/admin/action-form";
import { requireAdmin } from "@/lib/session";
import { prisma } from "@/lib/db";
import { saveServiceAction, toggleServiceAction } from "@/app/actions/admin";
import { formatDuration } from "@/lib/time";
import { formatCurrency } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Serviços" };

type SearchParams = Promise<{ edit?: string }>;

function priceInput(cents: number | null): string {
  if (cents === null) return "";
  return (cents / 100).toFixed(2).replace(".", ",");
}

export default async function AdminServicesPage({ searchParams }: { searchParams: SearchParams }) {
  const { establishment } = await requireAdmin();
  const params = await searchParams;

  const services = await prisma.service.findMany({
    where: { establishmentId: establishment.id },
    include: { _count: { select: { appointments: true } } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  const editing = params.edit ? services.find((service) => service.id === params.edit) : undefined;
  const activeCount = services.filter((service) => service.active).length;

  return (
    <div>
      <AdminPageHeader
        title="Serviços"
        subtitle="Defina duração, preço e o que aparece na página pública de agendamento."
        action={
          editing ? (
            <Link href="/admin/servicos" className="btn-secondary !h-10 !px-4 text-[12px]">
              <Plus className="h-4 w-4" />
              Novo serviço
            </Link>
          ) : null
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="card p-5 lg:col-span-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
              {editing ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
            </span>
            <div>
              <p className="section-label">{editing ? "Editando" : "Novo"}</p>
              <h2 className="font-display text-lg font-semibold leading-tight">
                {editing ? editing.name : "Adicionar serviço"}
              </h2>
            </div>
          </div>

          <ActionForm
            action={saveServiceAction}
            submitLabel={editing ? "Salvar alterações" : "Criar serviço"}
            className="mt-5 grid gap-3.5"
          >
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}

            <div>
              <label htmlFor="service-name" className="label">
                Nome do serviço
              </label>
              <input
                id="service-name"
                name="name"
                defaultValue={editing?.name ?? ""}
                className="field"
                placeholder="Ex.: Box Braids tradicionais"
                maxLength={80}
                required
              />
            </div>

            <div>
              <label htmlFor="service-description" className="label">
                Descrição <span className="font-normal text-muted">(opcional)</span>
              </label>
              <textarea
                id="service-description"
                name="description"
                defaultValue={editing?.description ?? ""}
                className="field-area !min-h-20"
                placeholder="O que está incluso no atendimento?"
                maxLength={400}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="service-duration" className="label">
                  Duração (min)
                </label>
                <input
                  id="service-duration"
                  name="durationMinutes"
                  type="number"
                  min={10}
                  max={480}
                  step={5}
                  defaultValue={editing?.durationMinutes ?? 60}
                  className="field"
                  required
                />
              </div>
              <div>
                <label htmlFor="service-price" className="label">
                  Preço (R$)
                </label>
                <input
                  id="service-price"
                  name="price"
                  inputMode="decimal"
                  defaultValue={priceInput(editing?.priceCents ?? null)}
                  className="field"
                  placeholder="120,00"
                />
              </div>
            </div>

            <div>
              <label htmlFor="service-image" className="label">
                Anexar imagem <span className="font-normal text-muted">(PNG, JPG ou WebP · até 3 MB)</span>
              </label>
              <input
                id="service-image"
                name="imageFile"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="field file:mr-3 file:rounded-lg file:border-0 file:bg-brand-soft file:px-3 file:py-1.5 file:text-[11px] file:font-semibold file:text-brand"
              />
              {editing?.imageUrl ? (
                <p className="mt-1.5 text-[10.5px] text-muted">
                  Ao escolher uma imagem, ela substituirá a atual. Deixe vazio para mantê-la.
                </p>
              ) : null}
            </div>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-3">
              <input
                type="checkbox"
                name="active"
                defaultChecked={editing?.active ?? true}
                className="h-4 w-4 rounded border-zinc-300 accent-brand"
              />
              <span className="text-[12.5px] font-semibold">
                Visível na página pública
                <span className="block text-[10.5px] font-normal text-muted">
                  Desative para esconder sem apagar o histórico.
                </span>
              </span>
            </label>
          </ActionForm>
        </section>

        <section className="lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="section-label">Catálogo</p>
              <h2 className="mt-1 font-display text-xl font-semibold">
                {services.length} serviço{services.length === 1 ? "" : "s"}
              </h2>
            </div>
            <span className="badge bg-emerald-50 text-emerald-700 ring-emerald-200">
              <Check className="h-3 w-3" />
              {activeCount} ativo{activeCount === 1 ? "" : "s"}
            </span>
          </div>

          {services.length === 0 ? (
            <div className="card px-5 py-14 text-center">
              <Sparkles className="mx-auto h-8 w-8 text-zinc-300" />
              <p className="mt-3 text-sm font-semibold">Nenhum serviço cadastrado</p>
              <p className="mt-1 text-[12px] text-muted">
                Adicione o primeiro serviço ao lado para abrir a agenda pública.
              </p>
            </div>
          ) : (
            <div className="grid gap-2.5">
              {services.map((service) => (
                <article
                  key={service.id}
                  className={`card p-4 ${editing?.id === service.id ? "ring-2 ring-brand/25" : ""}`}
                >
                  <div className="flex flex-wrap items-start gap-3">
                    {service.imageUrl ? (
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-zinc-100 ring-1 ring-black/5">
                        <Image
                          src={service.imageUrl}
                          alt={`Imagem de ${service.name}`}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`badge ${
                            service.active
                              ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              : "bg-zinc-100 text-zinc-500 ring-zinc-200"
                          }`}
                        >
                          {service.active ? "Ativo" : "Oculto"}
                        </span>
                        <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[9.5px] font-bold uppercase tracking-wide text-zinc-500">
                          {service._count.appointments} reserva
                          {service._count.appointments === 1 ? "" : "s"}
                        </span>
                      </div>

                      <h3 className="mt-2 text-[15px] font-bold leading-snug">{service.name}</h3>
                      {service.description ? (
                        <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-relaxed text-muted">
                          {service.description}
                        </p>
                      ) : null}

                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-muted">
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="h-3.5 w-3.5 text-brand" />
                          {formatDuration(service.durationMinutes)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Tag className="h-3.5 w-3.5 text-brand" />
                          {service.priceCents ? formatCurrency(service.priceCents) : "A combinar"}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-col items-stretch gap-2">
                      <Link
                        href={`/admin/servicos?edit=${service.id}`}
                        className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[11.5px] font-semibold text-ink transition hover:bg-zinc-50"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </Link>
                      <MiniActionForm
                        action={toggleServiceAction}
                        fields={{ id: service.id }}
                        label={service.active ? "Ocultar" : "Ativar"}
                        icon={
                          service.active ? (
                            <ToggleRight className="h-3.5 w-3.5" />
                          ) : (
                            <ToggleLeft className="h-3.5 w-3.5" />
                          )
                        }
                        tone={service.active ? "danger" : "success"}
                      />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-[11px] leading-relaxed text-muted ring-1 ring-line">
            A duração do serviço define os horários disponíveis: o sistema calcula automaticamente o
            fim de cada atendimento e bloqueia sobreposições.
          </p>
        </section>
      </div>
    </div>
  );
}
