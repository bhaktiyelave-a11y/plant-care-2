interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  showWordmark?: boolean;
  tone?: "dark" | "light";
}

export function BrandLogo({
  size = "md",
  showWordmark = true,
  tone = "dark",
}: BrandLogoProps) {
  const dim = size === "lg" ? 64 : size === "sm" ? 32 : 40;
  const textClass =
    size === "lg"
      ? "text-3xl tracking-tight"
      : size === "sm"
        ? "text-base tracking-tight"
        : "text-xl tracking-tight";
  const colorClass = tone === "light" ? "text-white" : "text-[#1B4D3E]";

  return (
    <div className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="18"
          fill={tone === "light" ? "rgba(255,255,255,0.18)" : "#1B4D3E"}
        />
        {/* Left botanical leaf */}
        <path
          d="M32 49C20 47 13 36 17 24C27 25 34 34 32 49Z"
          fill="#6BB484"
        />
        {/* Right botanical leaf */}
        <path
          d="M32 49C44 47 51 36 47 24C37 25 30 34 32 49Z"
          fill="#9ACBA8"
        />
        {/* Stem */}
        <path
          d="M32 49V23"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Five-petal floral blossom accent */}
        <g transform="translate(32 21)">
          <circle cx="0" cy="-6" r="4.2" fill="#F29DB5" />
          <circle cx="5.7" cy="-1.8" r="4.2" fill="#E87D9C" />
          <circle cx="3.5" cy="4.8" r="4.2" fill="#F29DB5" />
          <circle cx="-3.5" cy="4.8" r="4.2" fill="#E87D9C" />
          <circle cx="-5.7" cy="-1.8" r="4.2" fill="#F29DB5" />
          <circle cx="0" cy="0" r="3.2" fill="#F5C94C" />
        </g>
      </svg>
      {showWordmark && (
        <span
          className={`font-display font-semibold whitespace-nowrap shrink-0 ${textClass} ${colorClass}`}
        >
          Plant Care
        </span>
      )}
    </div>
  );
}
