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
 * Strict 3-Colour (Blue, Pure White, Bright Orange) Highlighting for Harakat, Tajweed & Waqf.
 */
function getWordHighlightClass(word: AnalyzedArabicWord, mode: HighlightMode): string {
  if (mode === 'clean') {
    return 'text-white';
  }

  if (mode === 'waqf') {
    if (word.isStandaloneSign) {
      return 'text-[#93c5fd] bg-[#3b82f6]/20 ring-1 ring-[#3b82f6]/50 px-1.5 rounded-xl font-bold';
    }
    if (word.hasWaqf) {
      return 'text-[#93c5fd] bg-[#3b82f6]/18 underline decoration-[#3b82f6] decoration-2 underline-offset-8 px-1 rounded-lg';
    }
    return 'text-white/75';
  }

  if (mode === 'tajweed') {
    if (word.isStandaloneSign) {
      return 'text-[#93c5fd] px-1';
    }
    if (word.hasGhunnah) {
      return 'text-[#93c5fd] bg-[#3b82f6]/20 px-1 rounded-lg';
    }
    if (word.hasQalqalah || word.hasIqlab) {
      return 'text-[#93c5fd] bg-[#3b82f6]/20 px-1 rounded-lg';
    }
    if (word.hasMadd) {
      return 'text-white bg-white/15 px-1 rounded-lg';
    }
    return 'text-white';
  }

  // mode === 'harakat'
  if (word.isStandaloneSign) {
    return 'text-[#93c5fd] px-1';
  }
  if (word.hasShaddah) {
    return 'text-[#93c5fd] decoration-[#3b82f6] underline decoration-2 underline-offset-[10px]';
  }
  if (word.hasMadd) {
    return 'text-[#93c5fd] decoration-[#3b82f6] underline decoration-2 underline-offset-[10px]';
  }
  if (word.hasTanwin) {
    return 'text-white decoration-white/80 underline decoration-2 underline-offset-[10px]';
  }
  if (word.hasHamzatWasl) {
    return 'text-[#93c5fd] decoration-[#60a5fa] underline decoration-dotted decoration-2 underline-offset-[10px]';
  }
  return 'text-white';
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
              ? 'bg-[#3b82f6]/28 text-white ring-2 ring-[#3b82f6] shadow-[0_0_24px_rgba(59,130,246,0.45)] scale-[1.03]'
              : 'bg-[#3b82f6]/28 text-white ring-2 ring-[#3b82f6] shadow-[0_0_24px_rgba(59,130,246,0.5)] scale-[1.03]';
          } else if (isSelected) {
            stateCls = syncActive
              ? 'ring-2 ring-white/50 bg-white/14'
              : 'bg-[#3b82f6]/20 text-white ring-1 ring-[#3b82f6]/65';
          } else if (interactive) {
            stateCls = 'hover:bg-white/[0.1]';
          }

          const opacityCls = isUpcomingSpoken && !isSelected ? 'opacity-35' : 'opacity-100';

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
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-white/80">
          {highlightMode === 'harakat' && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3b82f6]/18 border border-[#3b82f6]/35 px-2.5 py-1 text-[#93c5fd]">
                <span className="h-2 w-2 rounded-full bg-[#3b82f6]" />
                Shaddah
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3b82f6]/18 border border-[#3b82f6]/35 px-2.5 py-1 text-[#93c5fd]">
                <span className="h-2 w-2 rounded-full bg-[#3b82f6]" />
                Madd / Hamzat al-Wasl
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 border border-white/25 px-2.5 py-1 text-white">
                <span className="h-2 w-2 rounded-full bg-white" />
                Tanwin
              </span>
            </>
          )}
          {highlightMode === 'tajweed' && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3b82f6]/18 border border-[#3b82f6]/35 px-2.5 py-1 text-[#93c5fd]">
                <span className="h-2 w-2 rounded-full bg-[#3b82f6]" />
                Ghunnah (نّ / مّ)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3b82f6]/18 border border-[#3b82f6]/35 px-2.5 py-1 text-[#93c5fd]">
                <span className="h-2 w-2 rounded-full bg-[#3b82f6]" />
                Qalqalah / Iqlab
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 border border-white/25 px-2.5 py-1 text-white">
                <span className="h-2 w-2 rounded-full bg-white" />
                Elongation (Madd)
              </span>
            </>
          )}
          {highlightMode === 'waqf' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3b82f6]/18 border border-[#3b82f6]/35 px-2.5 py-1 text-[#93c5fd]">
              <span className="h-2 w-2 rounded-full bg-[#3b82f6]" />
              Pause &amp; Section Signs (ۖ ۗ ۚ ۙ ۘ ۛ ۩ ۞)
            </span>
          )}
        </div>
      )}
    </div>
  );
}
