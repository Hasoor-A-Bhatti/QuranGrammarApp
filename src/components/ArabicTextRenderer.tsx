import { useEffect, useMemo, useRef } from 'react';
import type { ArabicFontScale, HighlightMode } from '../types/grammar';
import {
  analyzeArabicVerseWords,
  type AnalyzedArabicWord,
} from '../utils/arabicAnalysis';

interface ArabicTextRendererProps {
  text: string;
  fontScale?: ArabicFontScale;
  highlightMode?: HighlightMode;
  interactive?: boolean;
  selectedWordIndex?: number | null;
  onSelectWord?: (word: AnalyzedArabicWord) => void;
  /** Live audio sync: 1-based spoken word index currently being recited */
  activeSpokenWordIdx?: number | null;
  /** True while audio is playing or scrubbed mid-verse */
  isAudioSyncActive?: boolean;
  /** True while audio is actively playing (enables subtle auto-scroll on long verses) */
  isAudioPlaying?: boolean;
  /** True when the reciter repeats a phrase mid-verse */
  isRepeatingPhrase?: boolean;
  showLegend?: boolean;
  align?: 'right' | 'center';
  className?: string;
}

const FONT_SCALE_CLASSES: Record<ArabicFontScale, string> = {
  S: 'text-xl sm:text-2xl leading-[2.35]',
  M: 'text-2xl sm:text-3xl leading-[2.45]',
  L: 'text-3xl sm:text-4xl leading-[2.55]',
  XL: 'text-4xl sm:text-5xl leading-[2.65]',
};

/**
 * Crisp Liquid Glass highlight styling for Harakat, Tajweed, and Waqf modes.
 */
function getWordHighlightClass(word: AnalyzedArabicWord, mode: HighlightMode): string {
  if (mode === 'clean') {
    return 'text-slate-900';
  }

  if (mode === 'waqf') {
    if (word.isStandaloneSign) {
      return 'text-sky-800 bg-sky-500/15 ring-1 ring-sky-500/35 px-1.5 rounded-xl font-bold';
    }
    if (word.hasWaqf) {
      return 'text-sky-800 bg-sky-500/10 underline decoration-sky-500/70 decoration-2 underline-offset-8 px-1 rounded-lg';
    }
    return 'text-slate-700';
  }

  if (mode === 'tajweed') {
    if (word.isStandaloneSign) {
      return 'text-sky-700 px-1';
    }
    if (word.hasGhunnah) {
      return 'text-rose-800 bg-rose-500/12 px-1 rounded-lg';
    }
    if (word.hasQalqalah || word.hasIqlab) {
      return 'text-amber-800 bg-amber-500/15 px-1 rounded-lg';
    }
    if (word.hasMadd) {
      return 'text-violet-800 bg-violet-500/12 px-1 rounded-lg';
    }
    return 'text-slate-900';
  }

  // mode === 'harakat'
  if (word.isStandaloneSign) {
    return 'text-sky-700 px-1';
  }
  if (word.hasShaddah) {
    return 'text-rose-700 decoration-rose-500/70 underline decoration-2 underline-offset-[10px]';
  }
  if (word.hasMadd) {
    return 'text-violet-700 decoration-violet-500/70 underline decoration-2 underline-offset-[10px]';
  }
  if (word.hasTanwin) {
    return 'text-emerald-700 decoration-emerald-500/70 underline decoration-2 underline-offset-[10px]';
  }
  if (word.hasHamzatWasl) {
    return 'text-teal-700 decoration-teal-500/70 underline decoration-dotted decoration-2 underline-offset-[10px]';
  }
  return 'text-slate-900';
}

export function ArabicTextRenderer({
  text,
  fontScale = 'L',
  highlightMode = 'clean',
  interactive = false,
  selectedWordIndex = null,
  onSelectWord,
  activeSpokenWordIdx = null,
  isAudioSyncActive = false,
  isAudioPlaying = false,
  isRepeatingPhrase = false,
  showLegend = false,
  align = 'right',
  className = '',
}: ArabicTextRendererProps) {
  const words = useMemo(() => analyzeArabicVerseWords(text), [text]);
  const activeWordElRef = useRef<HTMLButtonElement | HTMLSpanElement | null>(null);

  useEffect(() => {
    if (!isAudioPlaying || !activeSpokenWordIdx || activeSpokenWordIdx < 1) return;
    const el = activeWordElRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const outOfView = rect.top < 72 || rect.bottom > window.innerHeight - 96;
    if (outOfView) {
      el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [isAudioPlaying, activeSpokenWordIdx]);

  return (
    <div className={className}>
      <div
        dir="rtl"
        lang="ar"
        className={`font-arabic py-2 ${FONT_SCALE_CLASSES[fontScale]} ${
          align === 'center' ? 'text-center' : 'text-right'
        }`}
      >
        {words.map((word, i) => {
          const isSelected = interactive && selectedWordIndex === word.index;
          const highlightCls = getWordHighlightClass(word, highlightMode);

          const syncActive = isAudioSyncActive && activeSpokenWordIdx !== null;
          const isCurrentSpoken =
            syncActive &&
            word.spokenWordIndex !== null &&
            word.spokenWordIndex === activeSpokenWordIdx;
          const isPastSpoken =
            syncActive &&
            (word.spokenWordIndex === null
              ? word.anchorSpokenIndex > 0 && word.anchorSpokenIndex < activeSpokenWordIdx
              : word.spokenWordIndex < activeSpokenWordIdx);
          const isUpcomingSpoken = syncActive && !isCurrentSpoken && !isPastSpoken;

          let stateCls = '';
          if (isCurrentSpoken) {
            stateCls = isRepeatingPhrase
              ? 'bg-amber-400/25 text-amber-950 ring-2 ring-amber-500/75 shadow-[0_4px_18px_rgba(245,158,11,0.25)] scale-[1.03]'
              : 'bg-emerald-500/18 text-emerald-950 ring-2 ring-emerald-500/75 shadow-[0_4px_18px_rgba(16,185,129,0.25)] scale-[1.03]';
          } else if (isSelected) {
            stateCls = syncActive
              ? 'ring-2 ring-slate-900/25 bg-white/95 shadow-xs'
              : 'bg-emerald-500/14 text-emerald-950 ring-1 ring-emerald-500/45';
          } else if (interactive) {
            stateCls = 'hover:bg-slate-900/[0.05]';
          }

          const opacityCls = isUpcomingSpoken && !isSelected ? 'opacity-40' : 'opacity-100';

          if (interactive && onSelectWord) {
            return (
              <span key={`${word.index}-${word.text}`} className="inline">
                <button
                  ref={(node) => {
                    if (isCurrentSpoken) activeWordElRef.current = node;
                  }}
                  type="button"
                  onClick={() => onSelectWord(word)}
                  aria-pressed={isSelected}
                  aria-current={isCurrentSpoken ? 'true' : undefined}
                  className={`inline-block rounded-xl px-1.5 py-0.5 transition-all duration-150 cursor-pointer align-baseline ${highlightCls} ${stateCls} ${opacityCls}`}
                >
                  {word.text}
                </button>
                {i < words.length - 1 ? ' ' : ''}
              </span>
            );
          }

          return (
            <span key={`${word.index}-${word.text}`} className="inline">
              <span
                ref={(node) => {
                  if (isCurrentSpoken) activeWordElRef.current = node;
                }}
                className={`inline-block rounded-lg px-1 transition-all duration-150 ${highlightCls} ${stateCls} ${opacityCls}`}
              >
                {word.text}
              </span>
              {i < words.length - 1 ? ' ' : ''}
            </span>
          );
        })}
      </div>

      {showLegend && highlightMode !== 'clean' && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-600">
          {highlightMode === 'harakat' && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/12 px-2.5 py-1 text-rose-700">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                Shaddah
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/12 px-2.5 py-1 text-violet-700">
                <span className="h-2 w-2 rounded-full bg-violet-500" />
                Madd / Dagger Alif
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-1 text-emerald-700">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Tanwin
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/12 px-2.5 py-1 text-teal-700">
                <span className="h-2 w-2 rounded-full bg-teal-500" />
                Hamzat al-Wasl
              </span>
            </>
          )}
          {highlightMode === 'tajweed' && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/12 px-2.5 py-1 text-rose-700">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                Ghunnah (نّ / مّ)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 px-2.5 py-1 text-amber-800">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Qalqalah / Iqlab
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/12 px-2.5 py-1 text-violet-700">
                <span className="h-2 w-2 rounded-full bg-violet-500" />
                Elongation (Madd)
              </span>
            </>
          )}
          {highlightMode === 'waqf' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/12 px-2.5 py-1 text-sky-800">
              <span className="h-2 w-2 rounded-full bg-sky-500" />
              Quranic Pause &amp; Section Signs (ۖ ۗ ۚ ۙ ۘ ۛ ۩ ۞)
            </span>
          )}
        </div>
      )}
    </div>
  );
}
