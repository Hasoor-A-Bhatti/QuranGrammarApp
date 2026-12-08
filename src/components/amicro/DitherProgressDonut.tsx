import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion, useSpring, useTransform } from 'motion/react';
import { Sparkles } from 'lucide-react';
import type { TierNumber } from '../../types/grammar';

export interface DitherTierSlice {
  tier: TierNumber;
  label: string;
  done: number;
  total: number;
}

interface DitherProgressDonutProps {
  slices: DitherTierSlice[];
  onSelectTier?: (tier: TierNumber) => void;
}

const hash = (x: number, y: number) => {
  const h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453;
  return h - Math.floor(h);
};

const drawRoundedWedge = (
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rIn: number,
  rOut: number,
  aStart: number,
  aEnd: number,
  cr: number
) => {
  const sweep = aEnd - aStart;
  const maxCr = Math.min(cr, (rOut - rIn) / 2, (sweep * rIn) / 2);
  if (sweep <= 0.004) return;
  const aStartIn = aStart + maxCr / rIn;
  const aEndIn = aEnd - maxCr / rIn;
  const aStartOut = aStart + maxCr / rOut;
  const aEndOut = aEnd - maxCr / rOut;

  ctx.moveTo(cx + rIn * Math.cos(aStartIn), cy + rIn * Math.sin(aStartIn));
  ctx.arc(cx, cy, rIn, aStartIn, aEndIn);
  ctx.arcTo(
    cx + rIn * Math.cos(aEnd),
    cy + rIn * Math.sin(aEnd),
    cx + rOut * Math.cos(aEnd),
    cy + rOut * Math.sin(aEnd),
    maxCr
  );
  ctx.arcTo(
    cx + rOut * Math.cos(aEnd),
    cy + rOut * Math.sin(aEnd),
    cx + rOut * Math.cos(aEndOut),
    cy + rOut * Math.sin(aEndOut),
    maxCr
  );
  ctx.arc(cx, cy, rOut, aEndOut, aStartOut, true);
  ctx.arcTo(
    cx + rOut * Math.cos(aStart),
    cy + rOut * Math.sin(aStart),
    cx + rIn * Math.cos(aStart),
    cy + rIn * Math.sin(aStart),
    maxCr
  );
  ctx.arcTo(
    cx + rIn * Math.cos(aStart),
    cy + rIn * Math.sin(aStart),
    cx + rIn * Math.cos(aStartIn),
    cy + rIn * Math.sin(aStartIn),
    maxCr
  );
};

function SpringCounter({ value }: { value: number }) {
  const reduced = useReducedMotion();
  const spring = useSpring(value, { stiffness: 180, damping: 22, mass: 0.7 });
  const text = useTransform(spring, (v) => Math.round(v).toLocaleString());

  useEffect(() => {
    if (reduced) spring.jump(value);
    else spring.set(value);
  }, [value, spring, reduced]);

  return <motion.span className="tabular-nums">{text}</motion.span>;
}

/**
 * Amicro DitherDonutChart — interactive pixelated canvas donut with real-time spring physics,
 * styled strictly in Super Dark Blue (#050816), Purplish (#7C3AED), and White (#FFFFFF).
 */
export function DitherProgressDonut({ slices, onSelectTier }: DitherProgressDonutProps) {
  const [mode, setMode] = useState<'curriculum' | 'studied'>('curriculum');
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();

  const { shares, totalValue } = useMemo(() => {
    const raw = slices.map((s) =>
      mode === 'studied' ? Math.max(s.done, 0) : Math.max(s.total, 1)
    );
    const sum = raw.reduce((a, b) => a + b, 0);
    if (sum === 0) {
      return {
        shares: slices.map(() => 1 / Math.max(1, slices.length)),
        totalValue: 0,
      };
    }
    return {
      shares: raw.map((v) => v / sum),
      totalValue: sum,
    };
  }, [slices, mode]);

  const hoverRef = useRef<number | null>(null);
  useEffect(() => {
    hoverRef.current = hoverIdx;
  }, [hoverIdx]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 200;
    canvas.width = size * dpr;
    canvas.height = size * dpr;

    let rafId = 0;
    let tick = 0;

    const draw = () => {
      tick += reduced ? 0 : 0.025;
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);

      let startAngle = -Math.PI / 2;
      const gap = 0.07;
      const activeHover = hoverRef.current;

      for (let i = 0; i < shares.length; i++) {
        const share = shares[i];
        if (share <= 0.002) continue;

        const sweep = share * Math.PI * 2;
        const aStart = startAngle + gap / 2;
        const aEnd = Math.max(aStart + 0.01, startAngle + sweep - gap / 2);

        ctx.save();
        const isHovered = activeHover === i;
        const isAnyHovered = activeHover !== null;

        if (isHovered) {
          const mid = (aStart + aEnd) / 2;
          ctx.translate(Math.cos(mid) * 5, Math.sin(mid) * 5);
        }

        ctx.beginPath();
        drawRoundedWedge(ctx, 100, 100, 56, 86, aStart, aEnd, 6);
        ctx.clip();

        // Strict 3-colour alternation: Purplish (#7c3aed) & White (#ffffff) at crisp opacities
        const isPurple = i % 2 === 0;
        const baseFill = isPurple ? '#7c3aed' : '#ffffff';
        const baseAlpha = isHovered
          ? 1
          : isAnyHovered
            ? 0.24
            : isPurple
              ? 0.92 - (i / 12)
              : 0.78 - (i / 14);

        ctx.globalAlpha = baseAlpha;
        ctx.fillStyle = baseFill;
        ctx.fillRect(0, 0, size, size);

        // Signature Amicro pixelated dither shimmer matrix
        ctx.globalAlpha = isHovered ? 0.28 : 0.16;
        ctx.fillStyle = isPurple ? '#ffffff' : '#050816';
        for (let y = 14; y < 186; y += 5) {
          for (let x = 14; x < 186; x += 5) {
            const n = hash(x + i * 7, y + Math.floor(tick));
            if (n > 0.64) {
              ctx.fillRect(x, y, 2, 2);
            }
          }
        }

        ctx.restore();
        startAngle += sweep;
      }

      ctx.restore();
      if (!reduced) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw();
    return () => cancelAnimationFrame(rafId);
  }, [shares, reduced]);

  const activeSlice = hoverIdx !== null ? slices[hoverIdx] : null;

  return (
    <div className="surface-card rounded-[28px] p-5 sm:p-6 space-y-5 text-white">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/12">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#7c3aed]" />
          <h2 className="text-base font-extrabold tracking-tight text-white">
            Dither Mastery Matrix
          </h2>
        </div>

        <div className="inline-flex rounded-full bg-white/[0.08] border border-white/15 p-1">
          {(['curriculum', 'studied'] as const).map((tab) => {
            const active = mode === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setMode(tab)}
                className={`relative rounded-full px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                  active ? 'text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="dither-donut-tab"
                    className="absolute inset-0 rounded-full bg-[#7c3aed]"
                    transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  />
                )}
                <span className="relative z-10 capitalize">{tab}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        {/* Pixelated Dither Canvas Donut */}
        <div className="md:col-span-5 relative flex items-center justify-center">
          <canvas
            ref={canvasRef}
            className="h-[200px] w-[200px]"
            aria-label="Tier mastery dither chart"
          />
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[10px] font-bold uppercase tracking-wider text-white/55">
              {activeSlice ? `Tier ${activeSlice.tier}` : mode === 'studied' ? 'Studied' : 'Total'}
            </span>
            <span className="text-2xl font-black text-white">
              <SpringCounter
                value={
                  activeSlice
                    ? mode === 'studied'
                      ? activeSlice.done
                      : activeSlice.total
                    : totalValue
                }
              />
            </span>
            <span className="text-[10.5px] font-semibold text-white/60">verses</span>
          </div>
        </div>

        {/* Interactive Legend Rows */}
        <div className="md:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {slices.map((s, idx) => {
            const isPurple = idx % 2 === 0;
            const pct = s.total > 0 ? Math.min(100, Math.round((s.done / s.total) * 100)) : 0;
            return (
              <button
                key={s.tier}
                type="button"
                onMouseEnter={() => setHoverIdx(idx)}
                onMouseLeave={() => setHoverIdx(null)}
                onClick={() => onSelectTier?.(s.tier)}
                className={`flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                  hoverIdx === idx
                    ? 'bg-white/12 border-[#7c3aed]'
                    : 'bg-white/[0.05] border-white/12 hover:border-white/25'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      isPurple ? 'bg-[#7c3aed]' : 'bg-white'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-white truncate">
                      T{s.tier} · {s.label}
                    </div>
                    <div className="text-[11px] font-semibold text-white/55 tabular-nums">
                      {s.done}/{s.total} verses
                    </div>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-white tabular-nums shrink-0">
                  {pct}%
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
