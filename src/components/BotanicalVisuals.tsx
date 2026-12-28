import { useState } from "react";
import type { LibraryPlant } from "../types/plant";

interface BotanicalIllustrationProps {
  variant: LibraryPlant["illustrationKey"];
  className?: string;
}

export function BotanicalIllustration({
  variant,
  className = "w-full h-full",
}: BotanicalIllustrationProps) {
  const palette: Record<
    LibraryPlant["illustrationKey"],
    { bg: string; pot: string; leafA: string; leafB: string; accent: string }
  > = {
    monstera: { bg: "#EAF2EC", pot: "#E5DDD0", leafA: "#1B4D3E", leafB: "#4A9D68", accent: "#9ACBA8" },
    snake: { bg: "#EDF4EE", pot: "#ECE7DD", leafA: "#1F5440", leafB: "#5BA06C", accent: "#E7C14E" },
    lily: { bg: "#EFF5F2", pot: "#D4E1D7", leafA: "#1B4D3E", leafB: "#4A9D68", accent: "#FFFFFF" },
    rose: { bg: "#FDF3F6", pot: "#F1ECE6", leafA: "#256450", leafB: "#5AA06D", accent: "#E27D9B" },
    basil: { bg: "#EEF5EB", pot: "#EBE6DE", leafA: "#256B45", leafB: "#63AE6E", accent: "#B5D89B" },
    aloe: { bg: "#ECF4EE", pot: "#EAE3D7", leafA: "#2D7A5E", leafB: "#6CB08E", accent: "#F2D57E" },
    lavender: { bg: "#F4F0F7", pot: "#ECE5DD", leafA: "#507862", leafB: "#7FA08A", accent: "#A084C2" },
    tomato: { bg: "#F4F7ED", pot: "#EAE0D3", leafA: "#2C6E49", leafB: "#589F62", accent: "#D95D53" },
    mint: { bg: "#EAF4EE", pot: "#EFEBE4", leafA: "#1E6B50", leafB: "#4EA67B", accent: "#9AD2B5" },
    fern: { bg: "#EDF5ED", pot: "#D8E4DA", leafA: "#20593F", leafB: "#599E67", accent: "#97CA9F" },
    jade: { bg: "#EFF5F0", pot: "#EAE4DC", leafA: "#26644B", leafB: "#5C9C74", accent: "#D98FA6" },
    hibiscus: { bg: "#FDF2F5", pot: "#EEE8DF", leafA: "#1E5942", leafB: "#499466", accent: "#D96B8A" },
  };

  const p = palette[variant] || palette.monstera;

  return (
    <svg
      viewBox="0 0 240 180"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`${variant} botanical illustration`}
    >
      <rect width="240" height="180" fill={p.bg} />
      {/* Soft sun halo */}
      <circle cx="176" cy="48" r="34" fill="#FDF8E7" opacity="0.85" />
      <circle cx="66" cy="148" r="56" fill="#FFFFFF" opacity="0.45" />
      {/* Table surface */}
      <rect x="0" y="146" width="240" height="34" fill="#FFFFFF" opacity="0.55" />
      {/* Minimal ceramic pot */}
      <path d="M90 112H150L143 152C142.3 156 138.9 159 134.8 159H105.2C101.1 159 97.7 156 97 152L90 112Z" fill={p.pot} />
      <rect x="86" y="106" width="68" height="10" rx="5" fill="#FFFFFF" opacity="0.7" />
      {/* Foliage forms */}
      {variant === "aloe" || variant === "snake" ? (
        <g>
          <path d="M120 108C110 78 106 54 120 26C134 54 130 78 120 108Z" fill={p.leafA} />
          <path d="M114 108C96 86 84 68 86 42C104 58 112 78 116 108Z" fill={p.leafB} />
          <path d="M126 108C144 86 156 68 154 42C136 58 128 78 124 108Z" fill={p.leafB} />
          <path d="M120 26C122 44 122 72 120 106" stroke={p.accent} strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
        </g>
      ) : variant === "tomato" ? (
        <g>
          <path d="M120 108V42" stroke={p.leafA} strokeWidth="4" strokeLinecap="round" />
          <ellipse cx="98" cy="76" rx="22" ry="12" transform="rotate(-22 98 76)" fill={p.leafB} />
          <ellipse cx="142" cy="68" rx="22" ry="12" transform="rotate(24 142 68)" fill={p.leafA} />
          <ellipse cx="104" cy="50" rx="18" ry="10" transform="rotate(-28 104 50)" fill={p.leafA} />
          <circle cx="104" cy="92" r="10" fill={p.accent} />
          <circle cx="136" cy="86" r="11" fill={p.accent} />
          <circle cx="122" cy="64" r="9" fill={p.accent} />
          <circle cx="133" cy="83" r="2.5" fill="#FFFFFF" opacity="0.65" />
        </g>
      ) : variant === "lavender" ? (
        <g>
          <path d="M112 108C106 86 98 68 96 42" stroke={p.leafA} strokeWidth="3" strokeLinecap="round" />
          <path d="M120 108V34" stroke={p.leafA} strokeWidth="3" strokeLinecap="round" />
          <path d="M128 108C134 86 142 68 144 42" stroke={p.leafB} strokeWidth="3" strokeLinecap="round" />
          {[42, 51, 60, 69].map((y, idx) => (
            <ellipse key={`c-${idx}`} cx="120" cy={y} rx="6.5" ry="4.5" fill={p.accent} />
          ))}
          {[48, 57, 66].map((y, idx) => (
            <ellipse key={`l-${idx}`} cx={97 + idx} cy={y} rx="5.5" ry="4" fill={p.accent} opacity="0.88" />
          ))}
          {[48, 57, 66].map((y, idx) => (
            <ellipse key={`r-${idx}`} cx={143 - idx} cy={y} rx="5.5" ry="4" fill={p.accent} opacity="0.88" />
          ))}
        </g>
      ) : (
        <g>
          <path d="M120 108C100 94 78 78 76 52C98 56 116 74 120 108Z" fill={p.leafA} />
          <path d="M120 108C140 94 162 78 164 52C142 56 124 74 120 108Z" fill={p.leafB} />
          <path d="M120 108C104 82 100 54 120 30C140 54 136 82 120 108Z" fill={p.leafA} opacity="0.92" />
          {(variant === "hibiscus" || variant === "rose" || variant === "lily") && (
            <g transform="translate(120 44)">
              <circle cx="0" cy="-9" r="7" fill={p.accent} />
              <circle cx="9" cy="-2" r="7" fill={p.accent} opacity="0.9" />
              <circle cx="6" cy="8" r="7" fill={p.accent} />
              <circle cx="-6" cy="8" r="7" fill={p.accent} opacity="0.9" />
              <circle cx="-9" cy="-2" r="7" fill={p.accent} />
              <circle cx="0" cy="1" r="4.5" fill="#F2C84B" />
            </g>
          )}
          {(variant === "jade" || variant === "mint" || variant === "fern") && (
            <path d="M120 36V102" stroke={p.accent} strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
          )}
        </g>
      )}
    </svg>
  );
}

interface PlantPhotoProps {
  src?: string;
  alt: string;
  fallbackKey?: LibraryPlant["illustrationKey"];
  className?: string;
}

export function PlantPhoto({
  src,
  alt,
  fallbackKey = "monstera",
  className = "w-full h-full object-cover",
}: PlantPhotoProps) {
  const [failed, setFailed] = useState(false);

  if (!src || failed) {
    return <BotanicalIllustration variant={fallbackKey} className={className} />;
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
