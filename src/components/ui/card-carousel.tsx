"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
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

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  if (images.length === 0) return null;

  return (
    <section
      aria-label="Galeria de fotos"
      className="mx-auto w-full max-w-5xl overflow-hidden rounded-[28px] border border-line bg-white/85 p-3 shadow-card sm:rounded-[36px] sm:p-5"
    >
      <div className="mb-1 flex flex-col items-start gap-3 px-2 pt-2 sm:flex-row sm:items-center sm:gap-5 sm:px-4 sm:pt-3">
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
          autoplay={images.length > 1 && !reducedMotion ? { delay: autoplayDelay, disableOnInteraction: false, pauseOnMouseEnter: true } : false}
          effect="coverflow"
          grabCursor
          centeredSlides
          loop={images.length > 2}
          slidesPerView="auto"
          coverflowEffect={{ rotate: 0, stretch: 0, depth: 100, modifier: 2.2, slideShadows: false }}
          pagination={showPagination ? { clickable: true } : false}
          navigation={showNavigation && images.length > 1 ? { nextEl: ".gallery-carousel-next", prevEl: ".gallery-carousel-prev" } : false}
          modules={[EffectCoverflow, Autoplay, Pagination, Navigation]}
        >
          {images.map((image, index) => (
            <SwiperSlide key={`${image.src}-${index}`} style={{ width: "min(76vw, 300px)" }}>
              <a
                href={image.src}
                target="_blank"
                rel="noreferrer"
                aria-label={`Ampliar foto: ${image.alt}`}
                className="group relative block h-full overflow-hidden rounded-2xl bg-brand-soft shadow-soft ring-1 ring-black/5"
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
              </a>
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
  );
}
