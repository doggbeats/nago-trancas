"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/session";
import { galleryModelSchema, galleryPhotoSchema } from "@/lib/validation";
import type { FormActionState } from "@/app/actions/customer";

const MAX_GALLERY_IMAGE_BYTES = 3 * 1024 * 1024;

type DecodedImage = { bytes: Uint8Array<ArrayBuffer>; mimeType: string };

function decodeImage(bytes: Uint8Array<ArrayBuffer>): DecodedImage | null {
  const isPng =
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a;
  const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp =
    bytes.length >= 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";

  if (isPng) return { bytes, mimeType: "image/png" };
  if (isJpeg) return { bytes, mimeType: "image/jpeg" };
  if (isWebp) return { bytes, mimeType: "image/webp" };
  return null;
}

async function readImageFile(file: File): Promise<DecodedImage | { error: string }> {
  if (file.size > MAX_GALLERY_IMAGE_BYTES) {
    return { error: "A imagem deve ter no máximo 3 MB." };
  }
  const decoded = decodeImage(new Uint8Array(await file.arrayBuffer()));
  if (!decoded) return { error: "Envie uma imagem PNG, JPG ou WebP válida." };
  return decoded;
}

function revalidateGallery(slug: string) {
  revalidatePath("/admin/galeria");
  revalidatePath(`/b/${slug}`);
  revalidatePath(`/b/${slug}/galeria`);
}

/* -------------------------------------------------------------------------- */
/*                              MODELOS DA GALERIA                            */
/* -------------------------------------------------------------------------- */

export async function saveGalleryModelAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const parsed = galleryModelSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Confira o nome do modelo." };
  }

  const duplicate = await prisma.galleryModel.findFirst({
    where: {
      establishmentId: establishment.id,
      name: { equals: parsed.data.name, mode: "insensitive" },
      ...(parsed.data.id ? { NOT: { id: parsed.data.id } } : {}),
    },
    select: { id: true },
  });
  if (duplicate) {
    return { error: "Já existe um modelo com esse nome." };
  }

  try {
    if (parsed.data.id) {
      const existing = await prisma.galleryModel.findFirst({
        where: { id: parsed.data.id, establishmentId: establishment.id },
        select: { id: true },
      });
      if (!existing) return { error: "Modelo não encontrado." };
      await prisma.galleryModel.update({
        where: { id: existing.id },
        data: { name: parsed.data.name },
      });
    } else {
      await prisma.galleryModel.create({
        data: {
          establishmentId: establishment.id,
          name: parsed.data.name,
          sortOrder: await prisma.galleryModel.count({ where: { establishmentId: establishment.id } }),
        },
      });
    }
  } catch {
    return { error: "Não foi possível salvar o modelo. Tente novamente." };
  }

  revalidateGallery(establishment.slug);
  return {
    ok: true,
    message: parsed.data.id ? "Modelo atualizado." : "Modelo criado.",
  };
}

export async function deleteGalleryModelAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const model = await prisma.galleryModel.findFirst({
    where: { id, establishmentId: establishment.id },
    select: { id: true, name: true },
  });
  if (!model) return { error: "Modelo não encontrado." };

  await prisma.galleryModel.delete({ where: { id: model.id } });
  revalidateGallery(establishment.slug);
  return { ok: true, message: `Modelo "${model.name}" removido.` };
}

/* -------------------------------------------------------------------------- */
/*                               FOTOS DA GALERIA                             */
/* -------------------------------------------------------------------------- */

export async function saveGalleryPhotoAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const parsed = galleryPhotoSchema.safeParse({
    id: formData.get("id") || undefined,
    modelId: formData.get("modelId"),
    gender: formData.get("gender"),
    alt: formData.get("alt") ?? "",
    active: formData.get("active") === "on" || formData.get("active") === "true",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Confira os dados da foto." };
  }

  const model = await prisma.galleryModel.findFirst({
    where: { id: parsed.data.modelId, establishmentId: establishment.id },
    select: { id: true },
  });
  if (!model) return { error: "Modelo não encontrado." };

  const imageFile = formData.get("imageFile");
  if (imageFile !== null && !(imageFile instanceof File)) {
    return { error: "Arquivo de imagem inválido." };
  }

  let existing: { id: string } | null = null;
  if (parsed.data.id) {
    existing = await prisma.galleryPhoto.findFirst({
      where: { id: parsed.data.id, establishmentId: establishment.id },
      select: { id: true },
    });
    if (!existing) return { error: "Foto não encontrada." };
  }

  const hasUpload = imageFile instanceof File && imageFile.size > 0;
  if (!existing && !hasUpload) {
    return { error: "Escolha uma imagem para a foto." };
  }

  let uploaded: DecodedImage | null = null;
  if (hasUpload) {
    const decoded = await readImageFile(imageFile);
    if ("error" in decoded) return decoded;
    uploaded = decoded;
  }

  try {
    if (existing) {
      await prisma.galleryPhoto.update({
        where: { id: existing.id },
        data: {
          modelId: model.id,
          gender: parsed.data.gender,
          alt: parsed.data.alt || null,
          active: parsed.data.active,
          ...(uploaded
            ? { imageData: uploaded.bytes, imageMimeType: uploaded.mimeType, imageUrl: null }
            : {}),
        },
      });
    } else {
      await prisma.galleryPhoto.create({
        data: {
          establishmentId: establishment.id,
          modelId: model.id,
          gender: parsed.data.gender,
          alt: parsed.data.alt || null,
          active: parsed.data.active,
          imageData: uploaded!.bytes,
          imageMimeType: uploaded!.mimeType,
          sortOrder: await prisma.galleryPhoto.count({
            where: { establishmentId: establishment.id, modelId: model.id },
          }),
        },
      });
    }
  } catch {
    return { error: "Não foi possível salvar a foto. Tente novamente." };
  }

  revalidateGallery(establishment.slug);
  return {
    ok: true,
    message: existing ? "Foto atualizada." : "Foto adicionada.",
  };
}

export async function toggleGalleryPhotoAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const photo = await prisma.galleryPhoto.findFirst({
    where: { id, establishmentId: establishment.id },
    select: { id: true, active: true },
  });
  if (!photo) return { error: "Foto não encontrada." };

  await prisma.galleryPhoto.update({
    where: { id: photo.id },
    data: { active: !photo.active },
  });
  revalidateGallery(establishment.slug);
  return { ok: true, message: photo.active ? "Foto ocultada." : "Foto publicada." };
}

export async function deleteGalleryPhotoAction(
  _prevState: FormActionState,
  formData: FormData,
): Promise<FormActionState> {
  const { establishment } = await requireAdmin();
  const id = String(formData.get("id") ?? "");
  const photo = await prisma.galleryPhoto.findFirst({
    where: { id, establishmentId: establishment.id },
    select: { id: true },
  });
  if (!photo) return { error: "Foto não encontrada." };

  await prisma.galleryPhoto.delete({ where: { id: photo.id } });
  revalidateGallery(establishment.slug);
  return { ok: true, message: "Foto removida." };
}
