"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Sparkles, X } from "lucide-react";
import { Autoplay, EffectCoverflow, Navigation, Pagination } from "swiper/modules";
import { Swiper, SwiperSlide } from "swiper/react";
import { Badge } from "@/components/ui/badge";

import "swiper/css";
import "swiper/css/effect-coverflow";
import "swiper/css/pagination";
import "swiper/css/navigation";

type CarouselImage = { src: string; alt: string };

type CardCarouselProps = {
  images: CarouselImage[];
  title?: string;
  description?: string;
  accentColor?: string;
  autoplayDelay?: number;
  showPagination?: boolean;
  showNavigation?: boolean;
};

export function CardCarousel({
  images,
  title = "Trabalhos do estúdio",
  description = "Inspire-se nos estilos e acabamentos.",
  accentColor = "#7A5230",
  autoplayDelay = 3500,
  showPagination = true,
  showNavigation = true,
}: CardCarouselProps) {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  const closeLightbox = useCallback(() => setLightboxIndex(null), []);

  const moveLightbox = useCallback(
    (direction: number) => {
      setLightboxIndex((current) => {
        if (current === null || images.length === 0) return current;
        return (current + direction + images.length) % images.length;
      });
    },
    [images.length],
  );

  useEffect(() => {
    if (lightboxIndex === null) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeLightbox();
      if (event.key === "ArrowLeft") moveLightbox(-1);
      if (event.key === "ArrowRight") moveLightbox(1);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [lightboxIndex, closeLightbox, moveLightbox]);

  if (images.length === 0) return null;

  const activeImage = lightboxIndex === null ? null : images[lightboxIndex];

  return (
    <>
      <section
        aria-label="Galeria de fotos"
        className="mx-auto w-full max-w-5xl overflow-hidden rounded-[28px] border border-line bg-white/85 p-3 shadow-card sm:rounded-[36px] sm:p-5"
      >
        <div className="mb-1 flex flex-col items-center gap-3 px-2 pt-2 text-center sm:px-4 sm:pt-3">
          <Badge variant="outline" className="text-[11px]" style={{ color: accentColor, borderColor: `${accentColor}40` }}>
            <Sparkles className="h-3.5 w-3.5 fill-current/20" /> Galeria
          </Badge>
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{title}</h2>
            <p className="mt-1 text-sm text-muted">{description}</p>
          </div>
        </div>

        <div className="gallery-carousel-frame relative mt-1">
          <Swiper
            className="gallery-carousel"
            spaceBetween={28}
            autoplay={images.length > 1 && !reducedMotion && lightboxIndex === null ? { delay: autoplayDelay, disableOnInteraction: false, pauseOnMouseEnter: true } : false}
            effect="coverflow"
            grabCursor
            centeredSlides
            loop={false}
            slidesPerView="auto"
            coverflowEffect={{ rotate: 0, stretch: 0, depth: 100, modifier: 2.2, slideShadows: false }}
            pagination={showPagination ? { clickable: true } : false}
            navigation={showNavigation && images.length > 1 ? { nextEl: ".gallery-carousel-next", prevEl: ".gallery-carousel-prev" } : false}
            modules={[EffectCoverflow, Autoplay, Pagination, Navigation]}
          >
            {images.map((image, index) => (
              <SwiperSlide key={`${image.src}-${index}`} style={{ width: "min(76vw, 300px)" }}>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(index)}
                  aria-label={`Ampliar foto: ${image.alt}`}
                  className="group relative block h-full w-full cursor-zoom-in overflow-hidden rounded-2xl bg-brand-soft shadow-soft ring-1 ring-black/5"
                >
                  <Image
                    src={image.src}
                    alt={image.alt}
                    fill
                    unoptimized
                    loading={index === 0 ? "eager" : "lazy"}
                    sizes="(max-width: 640px) 76vw, 320px"
                    className="object-contain transition-transform duration-700 group-hover:scale-[1.02]"
                  />
                </button>
              </SwiperSlide>
            ))}
          </Swiper>

          {showNavigation && images.length > 1 ? (
            <>
              <button type="button" aria-label="Foto anterior" className="gallery-carousel-prev absolute left-1 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-white/95 text-ink shadow-card transition hover:bg-white sm:left-4">
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button type="button" aria-label="Próxima foto" className="gallery-carousel-next absolute right-1 top-1/2 z-10 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full border border-line bg-white/95 text-ink shadow-card transition hover:bg-white sm:right-4">
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          ) : null}
        </div>
      </section>

      {activeImage ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Foto ampliada"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-ink/85 p-4 backdrop-blur-sm animate-fade-in sm:p-8"
          onClick={closeLightbox}
        >
          <button
            type="button"
            onClick={closeLightbox}
            aria-label="Fechar foto ampliada"
            className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-white/95 text-ink shadow-card transition hover:bg-white"
          >
            <X className="h-5 w-5" />
          </button>

          {images.length > 1 ? (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  moveLightbox(-1);
                }}
                aria-label="Foto anterior"
                className="absolute left-2 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow-card transition hover:bg-white sm:left-6"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation();
                  moveLightbox(1);
                }}
                aria-label="Próxima foto"
                className="absolute right-2 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/95 text-ink shadow-card transition hover:bg-white sm:right-6"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          ) : null}

          <div
            className="relative h-[78dvh] w-full max-w-5xl"
            onClick={(event) => event.stopPropagation()}
          >
            <Image
              src={activeImage.src}
              alt={activeImage.alt}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>

          <p className="pointer-events-none absolute inset-x-0 bottom-4 text-center text-[11px] font-medium text-white/70">
            {lightboxIndex! + 1} de {images.length} · toque fora para fechar
          </p>
        </div>
      ) : null}
    </>
  );
}
