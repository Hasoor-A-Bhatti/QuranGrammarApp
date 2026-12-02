/**
 * Bespoke Rub el Hizb geometric manuscript emblem — replaces generic AI sparkles icons
 * with a refined Quranic geometric star mark in deep cypress and warm ochre-gold.
 */
export function BrandMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-[#1e4d3b] text-[#f4ede0] shadow-xs ring-1 ring-[#163a2c]/25 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 32 32"
        fill="none"
        className="h-[64%] w-[64%]"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Outer interlocked Rub el Hizb squares */}
        <rect
          x="7"
          y="7"
          width="18"
          height="18"
          rx="1.5"
          stroke="currentColor"
          strokeWidth="1.65"
        />
        <rect
          x="7"
          y="7"
          width="18"
          height="18"
          rx="1.5"
          transform="rotate(45 16 16)"
          stroke="#d8b572"
          strokeWidth="1.55"
        />
        {/* Inner calligraphic dot */}
        <circle cx="16" cy="16" r="2.2" fill="#e5c88c" />
      </svg>
    </span>
  );
}
