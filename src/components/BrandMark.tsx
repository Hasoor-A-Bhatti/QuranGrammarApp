/**
 * Bespoke Rub el Hizb geometric manuscript emblem — replaces generic AI sparkles icons
 * with a refined Quranic geometric star mark in deep cypress and warm ochre-gold.
 */
export function BrandMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <span
      className={`g2-squircle inline-flex shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/25 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        className="h-[64%] w-[64%]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x="7"
          y="7"
          width="18"
          height="18"
          rx="1.5"
          stroke="currentColor"
          strokeWidth="1.7"
        />
        <rect
          x="7"
          y="7"
          width="18"
          height="18"
          rx="1.5"
          transform="rotate(45 16 16)"
          stroke="rgba(255,255,255,0.85)"
          strokeWidth="1.55"
        />
        <circle cx="16" cy="16" r="2.2" fill="white" />
      </svg>
    </span>
  );
}
