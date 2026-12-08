"use client";

import { useMemo, useState } from "react";
import { SlidersHorizontal } from "lucide-react";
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
      <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-muted sm:w-36 sm:shrink-0">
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

  const models = useMemo(
    () => Array.from(new Set(allImages.map((image) => image.model))),
    [allImages],
  );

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

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="rounded-[24px] border border-line bg-white/85 p-4 shadow-card sm:rounded-[28px] sm:p-5">
        <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-muted">
          <SlidersHorizontal className="h-3.5 w-3.5" /> Filtrar galeria
        </div>
        <div className="mt-3 grid gap-3">
          <FilterRow
            label="Gênero"
            options={GENDER_OPTIONS}
            value={gender}
            onChange={(value) => setGender(value as GenderFilter)}
            accentColor={accentColor}
          />
          <FilterRow
            label="Modelo de tranças"
            options={[{ value: ALL, label: "Todos" }, ...models.map((name) => ({ value: name, label: name }))]}
            value={model}
            onChange={setModel}
            accentColor={accentColor}
          />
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
