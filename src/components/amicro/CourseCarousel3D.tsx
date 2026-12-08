import { useState } from 'react';
import { motion, useReducedMotion, type PanInfo } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Layers,
  Sparkles,
} from 'lucide-react';
import type { TierNumber, TierSummary } from '../../types/grammar';
import { triggerHaptic } from '../../utils/nativeIos';
import { getTierTheme } from '../../utils/theme';
import { GeometricPattern } from '../GeometricPattern';
import { amicroPresets } from './presets';

export type CarouselMode = 'coverflow' | 'arc' | 'grid';

interface CourseCarousel3DProps {
  tiers: TierSummary[];
  completedByTier: Record<number, number>;
  initialTier?: TierNumber;
  onOpenTier: (tier: TierNumber) => void;
}

const MODE_OPTIONS: { id: CarouselMode; label: string; icon: typeof Layers }[] = [
  { id: 'coverflow', label: 'CoverFlow', icon: Layers },
  { id: 'arc', label: 'Arc 3D', icon: Sparkles },
  { id: 'grid', label: 'Grid', icon: LayoutGrid },
];

/**
 * Amicro 3D Course Carousel — combines Amicro's CardCoverFlow, CardCarousel (3D Arc Fan),
 * and Grid with a live Motion `layoutId` morphing switcher, swipe gestures, and
 * Super Dark Blue (#050816) Liquid Glass course cards.
 */
export function CourseCarousel3D({
  tiers,
  completedByTier,
  initialTier = 1,
  onOpenTier,
}: CourseCarousel3DProps) {
  const initialIndex = Math.max(
    0,
    tiers.findIndex((t) => t.tier === initialTier)
  );
  const [activeIndex, setActiveIndex] = useState(initialIndex >= 0 ? initialIndex : 0);
  const [mode, setMode] = useState<CarouselMode>('coverflow');
  const shouldReduceMotion = useReducedMotion();

  if (tiers.length === 0) return null;

  const safeIndex = Math.min(activeIndex, tiers.length - 1);

  const toPrev = () => {
    triggerHaptic('light');
    setActiveIndex((prev) => Math.max(0, prev - 1));
  };

  const toNext = () => {
    triggerHaptic('light');
    setActiveIndex((prev) => Math.min(tiers.length - 1, prev + 1));
  };

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (info.offset.x < -42 && safeIndex < tiers.length - 1) {
      toNext();
    } else if (info.offset.x > 42 && safeIndex > 0) {
      toPrev();
    }
  };

  const renderCardBody = (tier: TierSummary, isCenter: boolean) => {
    const theme = getTierTheme(tier.tier, tier.colorToken);
    const total = tier.uniqueVerseCount || tier.verseCount;
    const done = completedByTier[tier.tier] || 0;
    const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
    const lessonCount = tier.lessons?.length ?? 6;

    return (
      <>
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
          aria-hidden="true"
        >
          <GeometricPattern variant={theme.patternVariant} color="#ffffff" opacity={0.07} />
          <span
            dir="rtl"
            className="select-none font-arabic absolute -right-2 top-8 text-[92px] leading-none text-white/[0.07]"
          >
            {tier.arabicTitle.split(' ')[0]}
          </span>
        </div>

        {/* Top Bar */}
        <div className="relative z-10 flex items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold tracking-wider uppercase ${theme.badgeSolid}`}
          >
            0{tier.tier} · Tier {tier.tier}
          </span>
          <span
            className={`flex h-9 w-9 items-center justify-center rounded-full border transition-all ${
              isCenter
                ? 'bg-[#7c3aed] border-white/25 text-white shadow-[0_6px_18px_-4px_rgba(124,58,237,0.6)]'
                : 'bg-white/10 border-white/20 text-white'
            }`}
          >
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </div>

        {/* Center Typography */}
        <div className="relative z-10 my-4 space-y-1.5">
          <p
            dir="rtl"
            lang="ar"
            className="font-arabic text-2xl leading-snug text-white/95 line-clamp-1"
          >
            {tier.arabicTitle}
          </p>
          <h3 className="text-[17px] sm:text-[18px] font-extrabold tracking-tight leading-snug text-white">
            {tier.title}
          </h3>
          <p className="text-xs font-medium leading-relaxed text-white/65 line-clamp-2">
            {tier.description}
          </p>
        </div>

        {/* Bottom Progress Strip */}
        <div className="relative z-10 space-y-2 pt-3 border-t border-white/15">
          <div className="flex items-center justify-between text-[11.5px] font-bold text-white/80 tabular-nums">
            <span>
              {lessonCount} lessons · {total.toLocaleString()} verses
            </span>
            <span className="rounded-full bg-white/10 border border-white/20 px-2.5 py-0.5 text-[11px] text-white">
              {done > 0 ? `${pct}%` : 'Start'}
            </span>
          </div>
          <div className="grid grid-cols-6 gap-1.5" aria-hidden="true">
            {Array.from({ length: lessonCount }).map((_, idx) => {
              const segThreshold = ((idx + 1) / lessonCount) * 100;
              const filled = pct >= segThreshold || (done > 0 && idx === 0);
              return (
                <span
                  key={idx}
                  className={`h-1.5 rounded-full transition-colors ${
                    filled ? theme.bar : 'bg-white/15'
                  }`}
                />
              );
            })}
          </div>
        </div>
      </>
    );
  };

  return (
    <section className="space-y-4">
      {/* Header + Amicro Morphing Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-0.5">
        <div className="flex items-center gap-3">
          <h2 className="font-editorial text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#050816]">
            Courses
          </h2>
          <span className="hidden sm:inline-flex items-center rounded-full bg-[#050816] px-2.5 py-0.5 text-[11px] font-bold text-white tabular-nums">
            {safeIndex + 1} / {tiers.length}
          </span>
        </div>

        {/* Morphing Mode Switcher Pill */}
        <div
          role="tablist"
          aria-label="Course carousel style"
          className="inline-flex items-center rounded-full bg-[#050816] border border-white/15 p-1 shadow-[0_10px_28px_-10px_rgba(5,8,22,0.45)]"
        >
          {MODE_OPTIONS.map(({ id, label, icon: Icon }) => {
            const active = mode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  triggerHaptic('selection');
                  setMode(id);
                }}
                className={`relative inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[11.5px] font-bold transition-colors cursor-pointer ${
                  active ? 'text-white' : 'text-white/60 hover:text-white'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="amicro-carousel-mode-pill"
                    transition={shouldReduceMotion ? { duration: 0 } : amicroPresets.snappy}
                    className="absolute inset-0 rounded-full bg-[#7c3aed] shadow-[0_4px_14px_rgba(124,58,237,0.5)]"
                  />
                )}
                <Icon className="relative z-10 h-3.5 w-3.5" />
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode 1 & 2: Interactive 3D CoverFlow / 3D Arc Stage */}
      {mode !== 'grid' ? (
        <div className="relative flex flex-col items-center">
          <motion.div
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.18}
            onDragEnd={handleDragEnd}
            style={{ perspective: '1100px' }}
            className="relative w-full h-[310px] sm:h-[330px] flex items-center justify-center overflow-hidden select-none touch-pan-y cursor-grab active:cursor-grabbing"
          >
            <div className="relative w-full h-full flex items-center justify-center [transform-style:preserve-3d]">
              {tiers.map((tier, i) => {
                const offset = i - safeIndex;
                const absOffset = Math.abs(offset);
                const isCenter = offset === 0;
                const isPast = offset < 0;

                // Amicro CoverFlow vs Arc 3D motion geometry
                const animateTarget =
                  mode === 'coverflow'
                    ? {
                        x: offset * 170,
                        y: absOffset * 8,
                        rotateY: isCenter ? 0 : isPast ? 34 : -34,
                        rotateZ: 0,
                        scale: isCenter ? 1 : Math.max(0.76, 1 - absOffset * 0.13),
                        opacity: absOffset > 2 ? 0 : Math.max(0.32, 1 - absOffset * 0.34),
                      }
                    : {
                        x: offset * 210,
                        y: absOffset * absOffset * 18,
                        rotateY: 0,
                        rotateZ: offset * 9,
                        scale: isCenter ? 1.02 : Math.max(0.78, 1 - absOffset * 0.12),
                        opacity: absOffset > 2 ? 0 : Math.max(0.35, 1 - absOffset * 0.32),
                      };

                return (
                  <motion.div
                    key={tier.tier}
                    role="button"
                    tabIndex={isCenter ? 0 : -1}
                    initial={false}
                    animate={animateTarget}
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 230, damping: 26, mass: 0.9 }
                    }
                    style={{ zIndex: 40 - absOffset }}
                    onClick={() => {
                      if (isCenter) {
                        triggerHaptic('medium');
                        onOpenTier(tier.tier);
                      } else {
                        triggerHaptic('selection');
                        setActiveIndex(i);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        if (isCenter) {
                          triggerHaptic('medium');
                          onOpenTier(tier.tier);
                        } else {
                          setActiveIndex(i);
                        }
                      }
                    }}
                    className={`absolute w-[285px] sm:w-[328px] min-h-[246px] rounded-[28px] p-5 bg-[#050816] text-white text-left flex flex-col justify-between cursor-pointer select-none border transition-shadow ${
                      isCenter
                        ? 'border-white/35 shadow-[inset_0_1.5px_0.5px_rgba(255,255,255,0.48),0_28px_64px_-14px_rgba(5,8,22,0.58),0_0_0_1px_rgba(124,58,237,0.45)]'
                        : 'border-white/16 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.25),0_18px_38px_-14px_rgba(5,8,22,0.4)]'
                    }`}
                  >
                    {renderCardBody(tier, isCenter)}
                  </motion.div>
                );
              })}
            </div>
          </motion.div>

          {/* Amicro Signature Morphing Dot & Prev/Next Control Pill */}
          <div className="mt-1 inline-flex items-center gap-2.5 rounded-full bg-[#050816] border border-white/20 px-2.5 py-1.5 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.34),0_14px_30px_-10px_rgba(5,8,22,0.45)]">
            <button
              type="button"
              onClick={toPrev}
              disabled={safeIndex === 0}
              aria-label="Previous course tier"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-[#7c3aed] disabled:opacity-30 text-white transition cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-1.5 px-1">
              {tiers.map((tier, i) => {
                const active = i === safeIndex;
                return (
                  <button
                    key={tier.tier}
                    type="button"
                    onClick={() => {
                      triggerHaptic('selection');
                      setActiveIndex(i);
                    }}
                    aria-label={`Select Tier ${tier.tier}`}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      active
                        ? 'w-7 bg-[#7c3aed] shadow-[0_0_12px_rgba(124,58,237,0.65)]'
                        : 'w-2 bg-white/30 hover:bg-white/60'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={toNext}
              disabled={safeIndex === tiers.length - 1}
              aria-label="Next course tier"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 hover:bg-[#7c3aed] disabled:opacity-30 text-white transition cursor-pointer disabled:cursor-not-allowed"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      ) : (
        /* Mode 3: Full 6-Tier Liquid Glass Grid */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tiers.map((tier, idx) => (
            <motion.div
              key={tier.tier}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...amicroPresets.smooth, delay: idx * 0.035 }}
              role="button"
              tabIndex={0}
              onClick={() => {
                triggerHaptic('selection');
                onOpenTier(tier.tier);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  triggerHaptic('selection');
                  onOpenTier(tier.tier);
                }
              }}
              className="group surface-card surface-card-interactive relative rounded-[28px] p-5 text-left flex flex-col justify-between min-h-[234px] text-white cursor-pointer"
            >
              {renderCardBody(tier, false)}
            </motion.div>
          ))}
        </div>
      )}
    </section>
  );
}
