export type GalleryGender = "feminino" | "masculino";

export type GalleryImage = {
  src: string;
  alt: string;
  /** Modelo de trança mostrado na foto. */
  model: string;
  /** Público da foto. */
  gender: GalleryGender;
};

/**
 * Classificação inicial das fotos (modelo e gênero).
 * Ajuste `model` e `gender` de cada item conforme o conteúdo real da imagem.
 */
export const studioGalleryImages: GalleryImage[] = [
  {
    src: "/galeria/2f66739473c12980c853959b1dfc5b08.jpg",
    alt: "Nagô com acabamento limpo — trabalho do estúdio",
    model: "Nagô",
    gender: "feminino",
  },
  {
    src: "/galeria/5506b168b69aa80b6c18dcde425532d3.jpg",
    alt: "Box braids clássicas — trabalho do estúdio",
    model: "Box Braids",
    gender: "feminino",
  },
  {
    src: "/galeria/70b25df7b729473a5e887dc84db89f64.jpg",
    alt: "Twists com textura natural — trabalho do estúdio",
    model: "Twists",
    gender: "masculino",
  },
  {
    src: "/galeria/ade9f4e481a52a8a4e4c212383d93827.jpg",
    alt: "Nagô desenhado em linhas geométricas — trabalho do estúdio",
    model: "Nagô",
    gender: "feminino",
  },
  {
    src: "/galeria/d0efd1ee408778392ebce89ca4c91dfb.jpg",
    alt: "Trança boxeadora rente ao couro cabeludo — trabalho do estúdio",
    model: "Trança Boxeadora",
    gender: "masculino",
  },
  {
    src: "/galeria/debb7f6bf15a4487f7fcc31212336ab8.jpg",
    alt: "Box braids com divisões quadradas — trabalho do estúdio",
    model: "Box Braids",
    gender: "feminino",
  },
];

export const studioGalleryModels = Array.from(
  new Set(studioGalleryImages.map((image) => image.model)),
);
