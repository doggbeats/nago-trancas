"use client";

import { useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import Image from "next/image";
import { CardCarousel } from "@/components/ui/card-carousel";
import { cn } from "@/lib/utils";
import type { GalleryGender, GalleryImage } from "@/lib/studio-gallery";

type GenderFilter = "todos" | GalleryGender;

const GENDER_OPTIONS: { value: GenderFilter; label: string }[] = [
  { value: "todos", label: "Todos" },
  { value: "feminino", label: "Feminino" },
  { value: "masculino", label: "Masculino" },
];

const ALL = "todos";

type FilterRowProps = {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
  accentColor: string;
};

function FilterRow({ label, options, value, onChange, accentColor }: FilterRowProps) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted sm:w-24 sm:shrink-0">
        {label}
      </span>
      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5" role="group" aria-label={label}>
        {options.map((option) => {
          const selected = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={selected}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition",
                selected
                  ? "border-transparent text-white shadow-sm"
                  : "border-line bg-white text-muted hover:border-zinc-300 hover:text-ink",
              )}
              style={selected ? { backgroundColor: accentColor } : undefined}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

type GalleryExplorerProps = {
  images: GalleryImage[];
  accentColor?: string;
};

export function GalleryExplorer({ images: allImages, accentColor = "#7A5230" }: GalleryExplorerProps) {
  const [gender, setGender] = useState<GenderFilter>(ALL);
  const [model, setModel] = useState<string>(ALL);
  const modelsTrackRef = useRef<HTMLDivElement | null>(null);

  const models = useMemo(() => {
    const seen = new Set<string>();
    const list: { name: string; cover: string; alt: string }[] = [];
    for (const image of allImages) {
      if (seen.has(image.model)) continue;
      seen.add(image.model);
      list.push({ name: image.model, cover: image.src, alt: image.alt });
    }
    return list;
  }, [allImages]);

  const images = useMemo(
    () =>
      allImages.filter(
        (image) =>
          (gender === ALL || image.gender === gender) &&
          (model === ALL || image.model === model),
      ),
    [allImages, gender, model],
  );

  const hasFilters = gender !== ALL || model !== ALL;

  const resetFilters = () => {
    setGender(ALL);
    setModel(ALL);
  };

  const scrollModels = (direction: -1 | 1) => {
    const node = modelsTrackRef.current;
    if (!node) return;
    node.scrollBy({ left: direction * Math.max(220, node.clientWidth * 0.6), behavior: "smooth" });
  };

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="rounded-[24px] border border-line bg-white/85 p-4 shadow-card sm:rounded-[28px] sm:p-5">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
          <SlidersHorizontal className="h-3.5 w-3.5" /> Filtrar galeria
        </div>
        <div className="mt-3 grid gap-4">
          <FilterRow
            label="Gênero"
            options={GENDER_OPTIONS}
            value={gender}
            onChange={(value) => setGender(value as GenderFilter)}
            accentColor={accentColor}
          />

          <div className="min-w-0">
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted">
                Modelos de tranças
              </span>
              <div className="hidden items-center gap-1.5 sm:flex">
                <button
                  type="button"
                  onClick={() => scrollModels(-1)}
                  aria-label="Modelos anteriores"
                  className="grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-muted transition hover:text-ink"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollModels(1)}
                  aria-label="Próximos modelos"
                  className="grid h-8 w-8 place-items-center rounded-full border border-line bg-white text-muted transition hover:text-ink"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              ref={modelsTrackRef}
              className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1"
              role="group"
              aria-label="Modelos de tranças"
            >
              <button
                type="button"
                onClick={() => setModel(ALL)}
                aria-pressed={model === ALL}
                className={cn(
                  "group relative w-[112px] shrink-0 snap-start overflow-hidden rounded-2xl border bg-white text-left transition-all duration-200 sm:w-[128px]",
                  model === ALL
                    ? "shadow-card"
                    : "border-line hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-sm",
                )}
                style={model === ALL ? { borderColor: accentColor, boxShadow: `0 0 0 1px ${accentColor}` } : undefined}
              >
                <div className="flex aspect-[4/5] items-center justify-center bg-[linear-gradient(135deg,#f6efe6,#efe2d2)] p-3">
                  <div className="text-center">
                    <div
                      className="mx-auto mb-2 grid h-10 w-10 place-items-center rounded-full text-white"
                      style={{ backgroundColor: accentColor }}
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                    </div>
                    <p className="font-display text-sm font-semibold text-ink">Todos</p>
                    <p className="mt-1 text-[10px] text-muted">Ver galeria</p>
                  </div>
                </div>
              </button>

              {models.map((item) => {
                const selected = model === item.name;
                return (
                  <button
                    key={item.name}
                    type="button"
                    onClick={() => setModel(item.name)}
                    aria-pressed={selected}
                    className={cn(
                      "group relative w-[112px] shrink-0 snap-start overflow-hidden rounded-2xl border bg-white text-left transition-all duration-200 sm:w-[128px]",
                      selected
                        ? "shadow-card"
                        : "border-line hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-sm",
                    )}
                    style={selected ? { borderColor: accentColor, boxShadow: `0 0 0 1px ${accentColor}` } : undefined}
                  >
                    <div className="relative aspect-[4/5] overflow-hidden bg-zinc-100">
                      <Image
                        src={item.cover}
                        alt={item.alt}
                        fill
                        sizes="(max-width: 640px) 112px, 128px"
                        className={cn(
                          "object-cover transition duration-500 group-hover:scale-[1.04]",
                          selected ? "scale-[1.02]" : "",
                        )}
                      />
                      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
                      <div className="absolute inset-x-0 bottom-0 p-2.5">
                        <p className="line-clamp-2 text-[12px] font-semibold leading-snug text-white">
                          {item.name}
                        </p>
                      </div>
                      {selected ? (
                        <span
                          className="absolute right-2 top-2 rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.08em] text-white"
                          style={{ backgroundColor: accentColor }}
                        >
                          Ativo
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 px-1">
        <p aria-live="polite" className="text-[12px] font-medium text-muted">
          {images.length === 1 ? "1 foto encontrada" : `${images.length} fotos encontradas`}
        </p>
        {hasFilters ? (
          <button type="button" onClick={resetFilters} className="btn-ghost !h-8 !px-2 text-[12px]">
            Limpar filtros
          </button>
        ) : null}
      </div>

      <div className="mt-2">
        {images.length > 0 ? (
          <CardCarousel
            key={`${gender}-${model}`}
            images={images}
            title="Explore os estilos"
            description="Toque em uma foto para ampliar e se inspirar."
            accentColor={accentColor}
          />
        ) : (
          <div className="rounded-[28px] border border-dashed border-line bg-white/70 px-6 py-10 text-center">
            <p className="font-display text-lg font-semibold text-ink">
              Nenhuma foto nessa combinação
            </p>
            <p className="mt-1 text-sm text-muted">
              Tente outro gênero ou modelo de trança.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="btn-secondary mt-4 !h-10 !px-4 text-[13px]"
            >
              Ver todas as fotos
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
