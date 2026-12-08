import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ExternalLink,
  Eye,
  EyeOff,
  ImagePlus,
  Images,
  Pencil,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-shell";
import { ActionForm, MiniActionForm } from "@/components/admin/action-form";
import {
  deleteGalleryModelAction,
  deleteGalleryPhotoAction,
  saveGalleryModelAction,
  saveGalleryPhotoAction,
  toggleGalleryPhotoAction,
} from "@/app/actions/gallery";
import { prisma } from "@/lib/db";
import { ensureGalleryDefaults, galleryPhotoSrc } from "@/lib/gallery";
import { requireAdmin } from "@/lib/session";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Galeria" };

type SearchParams = Promise<{
  editModel?: string;
  photoModel?: string;
  editPhoto?: string;
}>;

export default async function AdminGalleryPage({ searchParams }: { searchParams: SearchParams }) {
  const { establishment } = await requireAdmin();
  const params = await searchParams;

  await ensureGalleryDefaults(establishment.id);

  const models = await prisma.galleryModel.findMany({
    where: { establishmentId: establishment.id },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      photos: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
    },
  });

  const allPhotos = models.flatMap((model) => model.photos);
  const editingModel = params.editModel
    ? models.find((model) => model.id === params.editModel)
    : undefined;
  const editingPhoto = params.editPhoto
    ? allPhotos.find((photo) => photo.id === params.editPhoto)
    : undefined;
  const addingToModel = params.photoModel
    ? models.find((model) => model.id === params.photoModel)
    : undefined;
  const photoFormModel = editingPhoto
    ? models.find((model) => model.id === editingPhoto.modelId)
    : addingToModel;

  const totalPhotos = allPhotos.length;
  const visiblePhotos = allPhotos.filter((photo) => photo.active).length;

  return (
    <div>
      <AdminPageHeader
        title="Galeria"
        subtitle="Renomeie os modelos de trança e troque as fotos que aparecem na página pública."
        action={
          <Link
            href={`/b/${establishment.slug}/galeria`}
            target="_blank"
            className="btn-secondary !h-10 !px-4 text-[12px]"
          >
            <ExternalLink className="h-4 w-4" />
            Ver galeria
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-12">
        <section className="card p-5 lg:col-span-5">
          {photoFormModel ? (
            <>
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
                  {editingPhoto ? <Pencil className="h-4 w-4" /> : <ImagePlus className="h-4 w-4" />}
                </span>
                <div className="min-w-0">
                  <p className="section-label">{editingPhoto ? "Editando foto" : "Nova foto"}</p>
                  <h2 className="truncate font-display text-lg font-semibold leading-tight">
                    {photoFormModel.name}
                  </h2>
                </div>
              </div>

              <ActionForm
                action={saveGalleryPhotoAction}
                submitLabel={editingPhoto ? "Salvar foto" : "Adicionar foto"}
                className="mt-5 grid gap-3.5"
              >
                <input type="hidden" name="modelId" value={photoFormModel.id} />
                {editingPhoto ? <input type="hidden" name="id" value={editingPhoto.id} /> : null}

                {editingPhoto ? (
                  <div className="relative mx-auto aspect-[3/4] w-40 overflow-hidden rounded-2xl bg-zinc-100 ring-1 ring-black/5">
                    <Image
                      src={galleryPhotoSrc(editingPhoto)}
                      alt={editingPhoto.alt ?? `Foto do modelo ${photoFormModel.name}`}
                      fill
                      unoptimized
                      sizes="160px"
                      className="object-cover"
                    />
                  </div>
                ) : null}

                <div>
                  <label htmlFor="gallery-photo-file" className="label">
                    Foto <span className="font-normal text-muted">(PNG, JPG ou WebP · até 3 MB)</span>
                  </label>
                  <input
                    id="gallery-photo-file"
                    name="imageFile"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    required={!editingPhoto}
                    className="field file:mr-3 file:rounded-lg file:border-0 file:bg-brand-soft file:px-3 file:py-1.5 file:text-[11px] file:font-semibold file:text-brand"
                  />
                  {editingPhoto ? (
                    <p className="mt-1.5 text-[10.5px] text-muted">
                      Escolha uma nova imagem para substituir a atual. Deixe vazio para manter.
                    </p>
                  ) : null}
                </div>

                <div>
                  <label htmlFor="gallery-photo-gender" className="label">
                    Gênero
                  </label>
                  <select
                    id="gallery-photo-gender"
                    name="gender"
                    defaultValue={editingPhoto?.gender ?? "FEMININO"}
                    className="field"
                  >
                    <option value="FEMININO">Feminino</option>
                    <option value="MASCULINO">Masculino</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="gallery-photo-alt" className="label">
                    Descrição <span className="font-normal text-muted">(opcional)</span>
                  </label>
                  <input
                    id="gallery-photo-alt"
                    name="alt"
                    defaultValue={editingPhoto?.alt ?? ""}
                    className="field"
                    placeholder="Ex.: Box braids com acabamento natural"
                    maxLength={160}
                  />
                </div>

                <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-white px-3.5 py-3">
                  <input
                    type="checkbox"
                    name="active"
                    defaultChecked={editingPhoto?.active ?? true}
                    className="h-4 w-4 rounded border-zinc-300 accent-brand"
                  />
                  <span className="text-[12.5px] font-semibold">
                    Visível na galeria pública
                    <span className="block text-[10.5px] font-normal text-muted">
                      Desative para esconder sem apagar a foto.
                    </span>
                  </span>
                </label>
              </ActionForm>

              <Link
                href="/admin/galeria"
                className="mt-3 inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-3 text-[11.5px] font-semibold text-ink transition hover:bg-zinc-50"
              >
                Cancelar
              </Link>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2.5">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-soft text-brand">
                  {editingModel ? <Pencil className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                </span>
                <div>
                  <p className="section-label">{editingModel ? "Editando modelo" : "Novo modelo"}</p>
                  <h2 className="font-display text-lg font-semibold leading-tight">
                    {editingModel ? editingModel.name : "Adicionar modelo"}
                  </h2>
                </div>
              </div>

              <ActionForm
                action={saveGalleryModelAction}
                submitLabel={editingModel ? "Salvar nome" : "Criar modelo"}
                className="mt-5 grid gap-3.5"
              >
                {editingModel ? <input type="hidden" name="id" value={editingModel.id} /> : null}

                <div>
                  <label htmlFor="gallery-model-name" className="label">
                    Nome do modelo
                  </label>
                  <input
                    id="gallery-model-name"
                    name="name"
                    defaultValue={editingModel?.name ?? ""}
                    className="field"
                    placeholder="Ex.: Box Braids"
                    maxLength={60}
                    required
                  />
                  <p className="mt-1.5 text-[10.5px] text-muted">
                    Renomear o modelo atualiza o nome em todas as fotos dele.
                  </p>
                </div>
              </ActionForm>

              {editingModel ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link
                    href={`/admin/galeria?photoModel=${editingModel.id}`}
                    className="inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-transparent bg-brand-soft px-3 text-[11.5px] font-semibold text-brand transition hover:bg-brand/15"
                  >
                    <ImagePlus className="h-3.5 w-3.5" />
                    Adicionar foto
                  </Link>
                  <Link
                    href="/admin/galeria"
                    className="inline-flex h-9 items-center justify-center rounded-xl border border-line bg-white px-3 text-[11.5px] font-semibold text-ink transition hover:bg-zinc-50"
                  >
                    Cancelar
                  </Link>
                </div>
              ) : null}
            </>
          )}
        </section>

        <section className="lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="section-label">Modelos e fotos</p>
              <h2 className="mt-1 font-display text-xl font-semibold">
                {models.length} modelo{models.length === 1 ? "" : "s"} · {totalPhotos} foto
                {totalPhotos === 1 ? "" : "s"}
              </h2>
            </div>
            <span className="badge bg-emerald-50 text-emerald-700 ring-emerald-200">
              <Eye className="h-3 w-3" />
              {visiblePhotos} visíve{visiblePhotos === 1 ? "l" : "is"}
            </span>
          </div>

          {models.length === 0 ? (
            <div className="card px-5 py-14 text-center">
              <Images className="mx-auto h-8 w-8 text-zinc-300" />
              <p className="mt-3 text-sm font-semibold">Nenhum modelo cadastrado</p>
              <p className="mt-1 text-[12px] text-muted">
                Crie o primeiro modelo ao lado para montar sua galeria.
              </p>
            </div>
          ) : (
            <div className="grid gap-3">
              {models.map((model) => {
                const activeCount = model.photos.filter((photo) => photo.active).length;
                return (
                  <article
                    key={model.id}
                    className={`card p-4 ${editingModel?.id === model.id ? "ring-2 ring-brand/25" : ""}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-display text-[15px] font-bold leading-snug">{model.name}</h3>
                        <p className="mt-0.5 text-[11px] font-medium text-muted">
                          {model.photos.length} foto{model.photos.length === 1 ? "" : "s"} ·{" "}
                          {activeCount} visíve{activeCount === 1 ? "l" : "is"}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/admin/galeria?photoModel=${model.id}`}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border border-transparent bg-brand-soft px-2.5 text-[11px] font-semibold text-brand transition hover:bg-brand/15"
                        >
                          <ImagePlus className="h-3.5 w-3.5" />
                          Adicionar foto
                        </Link>
                        <Link
                          href={`/admin/galeria?editModel=${model.id}`}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-xl border border-line bg-white px-2.5 text-[11px] font-semibold text-ink transition hover:bg-zinc-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Renomear
                        </Link>
                        <MiniActionForm
                          action={deleteGalleryModelAction}
                          fields={{ id: model.id }}
                          label="Excluir"
                          icon={<Trash2 className="h-3.5 w-3.5" />}
                          tone="danger"
                          className="[&>button]:!h-8 [&>button]:!px-2.5 [&>button]:!text-[11px]"
                          confirmMessage={`Remover o modelo "${model.name}" e todas as fotos dele?`}
                        />
                      </div>
                    </div>

                    {model.photos.length === 0 ? (
                      <Link
                        href={`/admin/galeria?photoModel=${model.id}`}
                        className="mt-3 flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line bg-zinc-50/60 px-4 py-6 text-center transition hover:border-zinc-300 hover:bg-zinc-50"
                      >
                        <Upload className="h-5 w-5 text-zinc-400" />
                        <span className="text-[11.5px] font-semibold text-muted">
                          Nenhuma foto ainda. Adicionar a primeira
                        </span>
                      </Link>
                    ) : (
                      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                        {model.photos.map((photo) => (
                          <div
                            key={photo.id}
                            className={`overflow-hidden rounded-xl border bg-white ${
                              editingPhoto?.id === photo.id ? "border-brand/50 ring-2 ring-brand/20" : "border-line"
                            }`}
                          >
                            <div className="relative aspect-[3/4] bg-zinc-100">
                              <Image
                                src={galleryPhotoSrc(photo)}
                                alt={photo.alt ?? `Foto do modelo ${model.name}`}
                                fill
                                unoptimized
                                sizes="(max-width: 640px) 40vw, 200px"
                                className={`object-cover ${photo.active ? "" : "opacity-50 grayscale"}`}
                              />
                              <span className="absolute left-1.5 top-1.5 rounded-full bg-ink/75 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                                {photo.gender === "FEMININO" ? "Feminino" : "Masculino"}
                              </span>
                              {!photo.active ? (
                                <span className="absolute right-1.5 top-1.5 rounded-full bg-zinc-900/80 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white">
                                  Oculta
                                </span>
                              ) : null}
                            </div>
                            <div className="flex items-center justify-between gap-1 border-t border-line px-1.5 py-1.5">
                              <Link
                                href={`/admin/galeria?editPhoto=${photo.id}`}
                                className="inline-flex h-7 items-center justify-center gap-1 rounded-lg px-1.5 text-[10.5px] font-semibold text-ink transition hover:bg-zinc-100"
                              >
                                <Pencil className="h-3 w-3" />
                                Editar
                              </Link>
                              <MiniActionForm
                                action={toggleGalleryPhotoAction}
                                fields={{ id: photo.id }}
                                label={photo.active ? "Ocultar" : "Publicar"}
                                icon={
                                  photo.active ? (
                                    <EyeOff className="h-3 w-3" />
                                  ) : (
                                    <Eye className="h-3 w-3" />
                                  )
                                }
                                tone={photo.active ? "neutral" : "success"}
                                className="[&>button]:!h-7 [&>button]:!px-1.5 [&>button]:!text-[10.5px]"
                              />
                              <MiniActionForm
                                action={deleteGalleryPhotoAction}
                                fields={{ id: photo.id }}
                                label="Remover"
                                icon={<Trash2 className="h-3 w-3" />}
                                tone="danger"
                                className="[&>button]:!h-7 [&>button]:!px-1.5 [&>button]:!text-[10.5px]"
                                confirmMessage="Remover esta foto da galeria?"
                              />
                            </div>
                          </div>
                        ))}

                        <Link
                          href={`/admin/galeria?photoModel=${model.id}`}
                          className="flex aspect-[3/4] flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-line bg-zinc-50/60 text-center transition hover:border-zinc-300 hover:bg-zinc-50"
                        >
                          <Plus className="h-5 w-5 text-zinc-400" />
                          <span className="px-2 text-[10.5px] font-semibold text-muted">Adicionar foto</span>
                        </Link>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          <p className="mt-4 rounded-2xl bg-white px-4 py-3 text-[11px] leading-relaxed text-muted ring-1 ring-line">
            O nome do modelo e as fotos publicadas aqui aparecem direto na galeria pública do seu
            estabelecimento. Fotos ocultas continuam salvas no painel.
          </p>
        </section>
      </div>
    </div>
  );
}
