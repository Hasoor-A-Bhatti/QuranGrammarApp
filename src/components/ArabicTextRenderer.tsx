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
 * Manuscript-pigment highlight styling for Harakat, Tajweed, and Waqf modes
 * over warm parchment glass — crisp contrast without neon glare.
 */
function getWordHighlightClass(word: AnalyzedArabicWord, mode: HighlightMode): string {
  if (mode === 'clean') {
    return 'text-stone-900';
  }

  if (mode === 'waqf') {
    if (word.isStandaloneSign) {
      return 'text-[#1f3d5c] bg-[#2a5078]/14 ring-1 ring-[#2a5078]/30 px-1.5 rounded-xl font-bold';
    }
    if (word.hasWaqf) {
      return 'text-[#1f3d5c] bg-[#2a5078]/10 underline decoration-[#2a5078]/65 decoration-2 underline-offset-8 px-1 rounded-lg';
    }
    return 'text-stone-700';
  }

  if (mode === 'tajweed') {
    if (word.isStandaloneSign) {
      return 'text-[#2a5078] px-1';
    }
    if (word.hasGhunnah) {
      return 'text-[#752e23] bg-[#9c4132]/11 px-1 rounded-lg';
    }
    if (word.hasQalqalah || word.hasIqlab) {
      return 'text-[#6f4a0e] bg-[#9c6b1c]/13 px-1 rounded-lg';
    }
    if (word.hasMadd) {
      return 'text-[#462c52] bg-[#5c3c6b]/11 px-1 rounded-lg';
    }
    return 'text-stone-900';
  }

  // mode === 'harakat'
  if (word.isStandaloneSign) {
    return 'text-[#2a5078] px-1';
  }
  if (word.hasShaddah) {
    return 'text-[#752e23] decoration-[#9c4132]/65 underline decoration-2 underline-offset-[10px]';
  }
  if (word.hasMadd) {
    return 'text-[#462c52] decoration-[#5c3c6b]/65 underline decoration-2 underline-offset-[10px]';
  }
  if (word.hasTanwin) {
    return 'text-[#173d2e] decoration-[#1e4d3b]/65 underline decoration-2 underline-offset-[10px]';
  }
  if (word.hasHamzatWasl) {
    return 'text-[#17444a] decoration-[#215c63]/65 underline decoration-dotted decoration-2 underline-offset-[10px]';
  }
  return 'text-stone-900';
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
              ? 'bg-[#9c6b1c]/18 text-[#4c3007] ring-2 ring-[#9c6b1c]/70 shadow-[0_4px_18px_rgba(156,107,28,0.22)] scale-[1.03]'
              : 'bg-[#1e4d3b]/16 text-[#123326] ring-2 ring-[#1e4d3b]/70 shadow-[0_4px_18px_rgba(30,77,59,0.22)] scale-[1.03]';
          } else if (isSelected) {
            stateCls = syncActive
              ? 'ring-2 ring-stone-900/30 bg-[#faf7f0] shadow-xs'
              : 'bg-[#1e4d3b]/12 text-[#123326] ring-1 ring-[#1e4d3b]/45';
          } else if (interactive) {
            stateCls = 'hover:bg-stone-900/[0.05]';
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
        <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-stone-600">
          {highlightMode === 'harakat' && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#9c4132]/[0.09] px-2.5 py-1 text-[#752e23]">
                <span className="h-2 w-2 rounded-full bg-[#9c4132]" />
                Shaddah
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5c3c6b]/[0.09] px-2.5 py-1 text-[#462c52]">
                <span className="h-2 w-2 rounded-full bg-[#5c3c6b]" />
                Madd / Dagger Alif
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1e4d3b]/[0.09] px-2.5 py-1 text-[#173d2e]">
                <span className="h-2 w-2 rounded-full bg-[#1e4d3b]" />
                Tanwin
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#215c63]/[0.09] px-2.5 py-1 text-[#17444a]">
                <span className="h-2 w-2 rounded-full bg-[#215c63]" />
                Hamzat al-Wasl
              </span>
            </>
          )}
          {highlightMode === 'tajweed' && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#9c4132]/[0.09] px-2.5 py-1 text-[#752e23]">
                <span className="h-2 w-2 rounded-full bg-[#9c4132]" />
                Ghunnah (نّ / مّ)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#9c6b1c]/[0.11] px-2.5 py-1 text-[#6f4a0e]">
                <span className="h-2 w-2 rounded-full bg-[#9c6b1c]" />
                Qalqalah / Iqlab
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#5c3c6b]/[0.09] px-2.5 py-1 text-[#462c52]">
                <span className="h-2 w-2 rounded-full bg-[#5c3c6b]" />
                Elongation (Madd)
              </span>
            </>
          )}
          {highlightMode === 'waqf' && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2a5078]/[0.10] px-2.5 py-1 text-[#1f3d5c]">
              <span className="h-2 w-2 rounded-full bg-[#2a5078]" />
              Quranic Pause &amp; Section Signs (ۖ ۗ ۚ ۙ ۘ ۛ ۩ ۞)
            </span>
          )}
        </div>
      )}
    </div>
  );
}
