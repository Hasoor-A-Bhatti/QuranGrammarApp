import { useId } from 'react';

interface GeometricPatternProps {
  variant?: 'rosette' | 'lattice' | 'arch';
  color?: string;
  opacity?: number;
  className?: string;
}

/**
 * Handcrafted Andalusian / Classical Islamic 8-point & 12-point geometric tessellation.
 * Rendered as pure inline SVG so LiquidGlass's WebGL2 dom-snapshot engine natively
 * captures and optically refracts the geometric light lines through floating glass controls.
 */
export function GeometricPattern({
  variant = 'rosette',
  color = '#ffffff',
  opacity = 0.14,
  className = '',
}: GeometricPatternProps) {
  const uid = useId().replace(/:/g, '');
  const patId = `geo-${variant}-${uid}`;

  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      style={{ opacity }}
    >
      <defs>
        {variant === 'rosette' && (
          <pattern id={patId} width="96" height="96" patternUnits="userSpaceOnUse">
            {/* 8-point Khatam star center */}
            <g fill="none" stroke={color} strokeWidth="0.9">
              <rect x="26" y="26" width="44" height="44" />
              <rect
                x="26"
                y="26"
                width="44"
                height="44"
                transform="rotate(45 48 48)"
              />
              <circle cx="48" cy="48" r="14" strokeOpacity="0.65" />
              <circle cx="48" cy="48" r="4" fill={color} fillOpacity="0.35" stroke="none" />
              {/* Interlocking corner petals */}
              <path d="M48 0 L58 17 L48 26 L38 17 Z" strokeOpacity="0.55" />
              <path d="M48 96 L58 79 L48 70 L38 79 Z" strokeOpacity="0.55" />
              <path d="M0 48 L17 58 L26 48 L17 38 Z" strokeOpacity="0.55" />
              <path d="M96 48 L79 58 L70 48 L79 38 Z" strokeOpacity="0.55" />
              <path d="M0 0 L22 22 M96 0 L74 22 M0 96 L22 74 M96 96 L74 74" strokeOpacity="0.4" />
            </g>
          </pattern>
        )}

        {variant === 'lattice' && (
          <pattern id={patId} width="64" height="64" patternUnits="userSpaceOnUse">
            <g fill="none" stroke={color} strokeWidth="0.85">
              <path d="M32 0 L64 32 L32 64 L0 32 Z" />
              <path d="M32 10 L54 32 L32 54 L10 32 Z" strokeOpacity="0.55" />
              <circle cx="32" cy="32" r="6" strokeOpacity="0.7" />
              <path d="M0 0 L12 12 M64 0 L52 12 M0 64 L12 52 M64 64 L52 52" strokeOpacity="0.45" />
            </g>
          </pattern>
        )}

        {variant === 'arch' && (
          <pattern id={patId} width="80" height="80" patternUnits="userSpaceOnUse">
            <g fill="none" stroke={color} strokeWidth="0.85">
              <path d="M0 80 Q40 20 80 80" />
              <path d="M-40 40 Q0 -20 40 40" strokeOpacity="0.55" />
              <path d="M40 40 Q80 -20 120 40" strokeOpacity="0.55" />
              <circle cx="40" cy="40" r="10" strokeOpacity="0.5" />
            </g>
          </pattern>
        )}
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patId})`} />
    </svg>
  );
}

interface MasteryRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  trackColor?: string;
  progressColor?: string;
  label?: string;
  sublabel?: string;
  dark?: boolean;
}

/**
 * Apple Watch / Fitness+-inspired crisp circular progress ring with tabular numerals.
 */
export function MasteryRing({
  percent,
  size = 76,
  strokeWidth = 7,
  trackColor = 'rgba(255,255,255,0.18)',
  progressColor = '#7c3aed',
  label,
  sublabel,
  dark = true,
}: MasteryRingProps) {
  const r = (size - strokeWidth) / 2;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, percent));
  const dashOffset = c - (clamped / 100) * c;

  return (
    <div
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={trackColor}
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={progressColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={dashOffset}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center leading-none">
        <span
          className={`text-sm font-extrabold tabular-nums ${
            dark ? 'text-white' : 'text-[#050816]'
          }`}
        >
          {label ?? `${Math.round(clamped)}%`}
        </span>
        {sublabel && (
          <span
            className={`mt-0.5 text-[9.5px] font-semibold uppercase tracking-wider ${
              dark ? 'text-white/80' : 'text-[#050816]/70'
            }`}
          >
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}
