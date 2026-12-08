import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicBottomNav } from "@/components/layout/public-bottom-nav";
import { PublicDesktopHeader, PublicFooter } from "@/components/layout/public-header";
import { GalleryExplorer } from "@/components/ui/gallery-explorer";
import { getGalleryImages } from "@/lib/gallery";
import { getTenantBySlug } from "@/lib/tenant";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();
  return {
    title: `Galeria · ${tenant.name}`,
    description: `Veja os trabalhos e estilos do ${tenant.name}.`,
  };
}

export default async function StudioGalleryPage({ params }: Params) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant) notFound();

  const basePath = `/b/${tenant.slug}`;
  const galleryImages = await getGalleryImages(tenant.id);

  return (
    <div className="min-h-dvh bg-wallpaper">
      <PublicDesktopHeader tenant={tenant} />
      <main className="bottom-nav-space px-4 pb-8 pt-7 sm:px-6 sm:pt-10 lg:pb-12">
        <GalleryExplorer images={galleryImages} accentColor={tenant.primaryColor} />
      </main>
      <PublicFooter tenant={tenant} />
      <PublicBottomNav basePath={basePath} />
    </div>
  );
}
