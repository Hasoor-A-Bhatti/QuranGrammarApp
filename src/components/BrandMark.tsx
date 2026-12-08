/**
 * Bespoke Rub el Hizb geometric emblem — flat Purplish Violet (#7C3AED) & Pure White.
 */
export function BrandMark({ className = 'h-9 w-9' }: { className?: string }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center justify-center rounded-xl bg-[#7c3aed] text-white shadow-[0_4px_18px_rgba(124,58,237,0.48)] ${className}`}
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
          strokeWidth="1.8"
        />
        <rect
          x="7"
          y="7"
          width="18"
          height="18"
          rx="1.5"
          transform="rotate(45 16 16)"
          stroke="rgba(255,255,255,0.9)"
          strokeWidth="1.6"
        />
        <circle cx="16" cy="16" r="2.2" fill="white" />
      </svg>
    </span>
  );
}
