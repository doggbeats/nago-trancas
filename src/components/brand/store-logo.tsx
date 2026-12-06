import Image from "next/image";
import { cn, initials } from "@/lib/utils";

type StoreLogoProps = {
  name: string;
  logoUrl?: string | null;
  primaryColor?: string;
  secondaryColor?: string;
  softColor?: string;
  size?: "sm" | "md" | "lg" | "xl";
  className?: string;
};

const sizes = {
  sm: "h-10 w-10 text-sm",
  md: "h-14 w-14 text-lg",
  lg: "h-20 w-20 text-2xl",
  xl: "h-48 w-48 text-4xl sm:h-60 sm:w-60 lg:h-64 lg:w-64",
};

const imageSizes = {
  sm: 40,
  md: 56,
  lg: 80,
  xl: 256,
};

export function StoreLogo({
  name,
  logoUrl,
  primaryColor = "#7A5230",
  secondaryColor = "#A17C5B",
  softColor = "#F3E9DD",
  size = "lg",
  className,
}: StoreLogoProps) {
  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-full p-1 shadow-card ring-1 ring-black/5",
        sizes[size],
        className,
      )}
      style={{
        background: `linear-gradient(135deg, ${softColor}, #ffffff 55%, ${softColor})`,
      }}
    >
      <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-white">
        {logoUrl ? (
          <Image
            src={logoUrl}
            alt={`Logo de ${name}`}
            width={imageSizes[size]}
            height={imageSizes[size]}
            className="h-full w-full object-cover"
            unoptimized
            priority={size === "xl"}
          />
        ) : (
          <span
            className="font-display font-semibold tracking-tight"
            style={{
              background: `linear-gradient(135deg, ${primaryColor}, ${secondaryColor})`,
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            {initials(name)}
          </span>
        )}
      </div>
    </div>
  );
}
