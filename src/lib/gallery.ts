import "server-only";
import { prisma } from "@/lib/db";
import { studioGalleryImages, type GalleryGender } from "@/lib/studio-gallery";

export type GalleryImageView = {
  src: string;
  alt: string;
  model: string;
  gender: GalleryGender;
};

const GENDER_TO_DB = {
  feminino: "FEMININO",
  masculino: "MASCULINO",
} as const;

const GENDER_FROM_DB: Record<"FEMININO" | "MASCULINO", GalleryGender> = {
  FEMININO: "feminino",
  MASCULINO: "masculino",
};

/** URL pública da foto, incluindo uma versão para invalidar o cache após trocas. */
export function galleryPhotoSrc(photo: {
  id: string;
  imageUrl: string | null;
  updatedAt: Date;
}): string {
  if (photo.imageUrl) return photo.imageUrl;
  return `/api/gallery-images/${photo.id}?v=${photo.updatedAt.getTime()}`;
}

/**
 * Cria os modelos e fotos iniciais a partir da galeria estática do projeto.
 * Roda apenas quando o estabelecimento ainda não tem nenhum modelo cadastrado.
 */
export async function ensureGalleryDefaults(establishmentId: string): Promise<void> {
  const existing = await prisma.galleryModel.count({ where: { establishmentId } });
  if (existing > 0) return;

  const modelNames = Array.from(new Set(studioGalleryImages.map((image) => image.model)));

  await prisma.$transaction(async (tx) => {
    for (const [modelIndex, name] of modelNames.entries()) {
      const photos = studioGalleryImages.filter((image) => image.model === name);
      const model = await tx.galleryModel.create({
        data: { establishmentId, name, sortOrder: modelIndex },
      });

      for (const [photoIndex, photo] of photos.entries()) {
        await tx.galleryPhoto.create({
          data: {
            establishmentId,
            modelId: model.id,
            imageUrl: photo.src,
            alt: photo.alt,
            gender: GENDER_TO_DB[photo.gender],
            sortOrder: photoIndex,
          },
        });
      }
    }
  });
}

/** Fotos ativas da galeria pública. Usa a galeria estática até a primeira edição no painel. */
export async function getGalleryImages(establishmentId: string): Promise<GalleryImageView[]> {
  const models = await prisma.galleryModel.findMany({
    where: { establishmentId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      photos: {
        where: { active: true },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        select: { id: true, imageUrl: true, alt: true, gender: true, updatedAt: true },
      },
    },
  });

  const fallback = studioGalleryImages.map(({ src, alt, model, gender }) => ({
    src,
    alt,
    model,
    gender,
  }));

  if (models.length === 0) {
    return fallback;
  }

  const fromDb = models.flatMap((model) =>
    model.photos.map((photo) => ({
      src: galleryPhotoSrc(photo),
      alt: photo.alt || `${model.name} — trabalho do estúdio`,
      model: model.name,
      gender: GENDER_FROM_DB[photo.gender],
    })),
  );

  return fromDb.length > 0 ? fromDb : fallback;
}
