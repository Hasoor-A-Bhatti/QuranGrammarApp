import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, BookOpen, Compass, Flame, X, Zap } from 'lucide-react';
import { triggerHaptic } from '../../utils/nativeIos';
import { amicroPresets } from './presets';

interface DynamicStudyIslandProps {
  studiedCount: number;
  totalVerses: number;
  masteredRulesCount: number;
  totalXp: number;
  onOpenProgress: () => void;
  onOpenCourses: () => void;
}

/**
 * Amicro DynamicIsland — compact Liquid Glass telemetry capsule in the TopNav
 * that smoothly morphs via Motion layout spring into an expanded study HUD.
 */
export function DynamicStudyIsland({
  studiedCount,
  totalVerses,
  masteredRulesCount,
  totalXp,
  onOpenProgress,
  onOpenCourses,
}: DynamicStudyIslandProps) {
  const [expanded, setExpanded] = useState(false);
  const islandRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const spring = shouldReduceMotion ? { duration: 0 } : amicroPresets.island;

  const pct =
    totalVerses > 0 ? Math.min(100, Math.round((studiedCount / totalVerses) * 100)) : 0;

  useEffect(() => {
    if (!expanded) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExpanded(false);
    };
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (islandRef.current && !islandRef.current.contains(e.target as Node)) {
        setExpanded(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
    };
  }, [expanded]);

  return (
    <div ref={islandRef} className="relative z-40">
      {/* Compact Anchor Trigger */}
      <motion.button
        type="button"
        layout="position"
        whileTap={{ scale: 0.96 }}
        onClick={() => {
          triggerHaptic('selection');
          setExpanded((v) => !v);
        }}
        aria-expanded={expanded}
        aria-label="Study status island"
        className="inline-flex h-10 items-center gap-2.5 rounded-full bg-[#050816] border border-white/22 px-3.5 text-xs font-extrabold text-white shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.34),0_10px_24px_-8px_rgba(5,8,22,0.42)] hover:border-[#7c3aed] transition-colors cursor-pointer select-none tabular-nums"
      >
        <span className="relative flex h-2 w-2 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#7c3aed] opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-[#7c3aed]" />
        </span>
        <span className="inline-flex items-center gap-1 text-white">
          <Flame className="h-3.5 w-3.5 fill-[#7c3aed] text-[#7c3aed]" />
          {studiedCount}
        </span>
        <span className="h-3 w-px bg-white/20" aria-hidden="true" />
        <span className="inline-flex items-center gap-1 text-white">
          <Zap className="h-3.5 w-3.5 fill-[#7c3aed] text-[#7c3aed]" />
          {totalXp}
          <span className="hidden sm:inline text-white/70">XP</span>
        </span>
      </motion.button>

      {/* Morphed Floating Liquid Glass Study Island Panel */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, scale: 0.88, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: -6 }}
            transition={spring}
            role="dialog"
            aria-label="Study Telemetry"
            className="absolute right-0 mt-2.5 w-[296px] sm:w-[320px] origin-top-right rounded-[26px] bg-[#050816]/95 backdrop-blur-3xl border border-white/25 p-4 text-white shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.42),0_26px_64px_-12px_rgba(5,8,22,0.65)]"
          >
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-white/12">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#7c3aed] text-white shadow-[0_0_16px_rgba(124,58,237,0.55)]">
                  <Flame className="h-3.5 w-3.5 fill-current" />
                </span>
                <div>
                  <div className="text-xs font-extrabold tracking-tight text-white">
                    Study Telemetry
                  </div>
                  <div className="text-[11px] font-medium text-white/60 tabular-nums">
                    {pct}% curriculum mastered
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setExpanded(false)}
                aria-label="Close telemetry"
                className="flex h-7 w-7 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 py-3.5">
              <div className="rounded-2xl bg-white/[0.06] border border-white/12 p-2.5 text-center">
                <div className="text-base font-black text-white tabular-nums">{studiedCount}</div>
                <div className="text-[10px] font-semibold uppercase tracking-wide text-white/55">
                  Verses
                </div>
              </div>
              <div className="rounded-2xl bg-white/[0.06] border border-white/12 p-2.5 text-center">
                <div className="text-base font-black text-[#7c3aed] tabular-nums">{totalXp}</div>
                <div className="text-[10px] font-semibold uppercase tracking-wide text-white/55">
                  XP
                </div>
              </div>
              <div className="rounded-2xl bg-white/[0.06] border border-white/12 p-2.5 text-center">
                <div className="text-base font-black text-white tabular-nums">
                  {masteredRulesCount}
                </div>
                <div className="text-[10px] font-semibold uppercase tracking-wide text-white/55">
                  Rules
                </div>
              </div>
            </div>

            <div className="space-y-1.5 pb-3.5">
              <div className="flex items-center justify-between text-[11px] font-semibold text-white/70 tabular-nums">
                <span>Overall Mastery</span>
                <span>
                  {studiedCount}/{totalVerses}
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-white/14">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(pct, studiedCount > 0 ? 6 : 0)}%` }}
                  transition={amicroPresets.smooth}
                  className="h-full rounded-full bg-[#7c3aed]"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setExpanded(false);
                  onOpenCourses();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white/10 hover:bg-white/18 border border-white/20 py-2 text-xs font-bold text-white transition cursor-pointer"
              >
                <Compass className="h-3.5 w-3.5" />
                Courses
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  setExpanded(false);
                  onOpenProgress();
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#7c3aed] hover:brightness-110 py-2 text-xs font-bold text-white shadow-[0_6px_18px_-4px_rgba(124,58,237,0.55)] transition cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5" />
                Progress
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
