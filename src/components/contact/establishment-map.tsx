"use client";

import dynamic from "next/dynamic";

const AdvancedMap = dynamic(
  () => import("@/components/ui/interactive-map").then((module) => module.AdvancedMap),
  {
    ssr: false,
    loading: () => (
      <div className="skeleton grid h-full w-full place-items-center text-[11px] font-semibold text-muted">
        Carregando mapa…
      </div>
    ),
  },
);

type EstablishmentMapProps = {
  center: [number, number];
  zoom: number;
};

export function EstablishmentMap({ center, zoom }: EstablishmentMapProps) {
  return (
    <AdvancedMap
      center={center}
      zoom={zoom}
      markers={[]}
      enableClustering={false}
      enableSearch={false}
      enableControls={false}
      scrollWheelZoom={false}
      style={{ height: "100%", width: "100%" }}
    />
  );
}
