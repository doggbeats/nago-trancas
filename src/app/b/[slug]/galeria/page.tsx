import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CardCarousel } from "@/components/ui/card-carousel";
import { PublicBottomNav } from "@/components/layout/public-bottom-nav";
import { PublicDesktopHeader, PublicFooter } from "@/components/layout/public-header";
import { studioGalleryImages } from "@/lib/studio-gallery";
import { getTenantBySlug } from "@/lib/tenant";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant || slug !== "studio-aurora") notFound();
  return {
    title: `Galeria · ${tenant.name}`,
    description: `Veja os trabalhos e estilos do ${tenant.name}.`,
  };
}

export default async function StudioGalleryPage({ params }: Params) {
  const { slug } = await params;
  const tenant = await getTenantBySlug(slug);
  if (!tenant || slug !== "studio-aurora") notFound();

  const basePath = `/b/${tenant.slug}`;

  return (
    <div className="min-h-dvh bg-wallpaper">
      <PublicDesktopHeader tenant={tenant} />
      <main className="bottom-nav-space px-4 pb-8 pt-7 sm:px-6 sm:pt-10 lg:pb-12">
        <CardCarousel
          images={studioGalleryImages}
          title="Trabalhos do estúdio"
          description="Explore os estilos e toque na foto para ampliá-la."
          accentColor={tenant.primaryColor}
        />
      </main>
      <PublicFooter tenant={tenant} />
      <PublicBottomNav basePath={basePath} />
    </div>
  );
}
