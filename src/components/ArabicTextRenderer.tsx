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
  /** Optional 1-to-1 English gloss per spoken word (indexed by spokenWordIndex - 1) */
  wordTranslations?: string[];
  /** Optional 1-to-1 transliteration per spoken word (indexed by spokenWordIndex - 1) */
  wordTransliterations?: string[];
  /** When true, displays each Arabic word with its English gloss stacked cleanly beneath it */
  showInterlinear?: boolean;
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

function getWordHighlightClass(word: AnalyzedArabicWord, mode: HighlightMode): string {
  if (mode === 'clean') {
    return 'text-slate-900';
  }

  if (mode === 'waqf') {
    if (word.isStandaloneSign) {
      return 'text-sky-700 bg-sky-500/15 ring-1 ring-sky-500/35 px-1.5 rounded-xl font-bold';
    }
    if (word.hasWaqf) {
      return 'text-sky-900 bg-sky-500/12 underline decoration-sky-400 decoration-2 underline-offset-8 px-1 rounded-lg';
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
      return 'text-amber-800 bg-amber-500/14 px-1 rounded-lg';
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
    return 'text-rose-900 decoration-rose-400/70 underline decoration-2 underline-offset-[10px]';
  }
  if (word.hasMadd) {
    return 'text-violet-900 decoration-violet-400/70 underline decoration-2 underline-offset-[10px]';
  }
  if (word.hasTanwin) {
    return 'text-emerald-900 decoration-emerald-500/70 underline decoration-2 underline-offset-[10px]';
  }
  if (word.hasHamzatWasl) {
    return 'text-teal-900 decoration-teal-400/70 underline decoration-dotted decoration-2 underline-offset-[10px]';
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
  wordTranslations,
  wordTransliterations,
  showInterlinear = false,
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
  const useInterlinear = Boolean(showInterlinear && wordTranslations && wordTranslations.length > 0);

  // Gently keep the currently recited word visible on long Tier 5-6 verses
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
      {useInterlinear ? (
        <div
          dir="rtl"
          className={`flex flex-wrap items-stretch gap-x-2.5 gap-y-3 py-2 ${
            align === 'center' ? 'justify-center' : 'justify-start'
          }`}
        >
          {words.map((word) => {
            const isSelected = interactive && selectedWordIndex === word.index;
            const highlightCls = getWordHighlightClass(word, highlightMode);
            const gloss =
              word.spokenWordIndex !== null && wordTranslations
                ? wordTranslations[word.spokenWordIndex - 1] || ''
                : '';
            const translit =
              word.spokenWordIndex !== null && wordTransliterations
                ? wordTransliterations[word.spokenWordIndex - 1] || ''
                : '';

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

            if (word.isStandaloneSign) {
              return (
                <button
                  key={`${word.index}-${word.text}`}
                  type="button"
                  onClick={() => onSelectWord?.(word)}
                  className={`inline-flex flex-col items-center justify-center rounded-2xl px-2 py-1.5 transition-all duration-150 cursor-pointer ${
                    isSelected
                      ? 'bg-sky-500/15 ring-2 ring-sky-500/50'
                      : 'hover:bg-slate-900/[0.05]'
                  } ${isUpcomingSpoken && !isSelected ? 'opacity-40' : 'opacity-100'}`}
                >
                  <span lang="ar" className={`font-arabic ${FONT_SCALE_CLASSES[fontScale]} leading-[1.7] ${highlightCls}`}>
                    {word.text}
                  </span>
                  <span dir="ltr" className="text-[10px] font-bold text-sky-700">
                    waqf
                  </span>
                </button>
              );
            }

            let cardStateCls = 'bg-slate-900/[0.025] ring-1 ring-slate-900/[0.06] hover:bg-white hover:ring-slate-900/[0.12]';
            if (isCurrentSpoken) {
              cardStateCls = isRepeatingPhrase
                ? 'bg-amber-500/18 ring-2 ring-amber-500 shadow-[0_6px_22px_-4px_rgba(245,158,11,0.35)] scale-[1.04]'
                : 'bg-emerald-500/18 ring-2 ring-emerald-500 shadow-[0_6px_22px_-4px_rgba(16,185,129,0.32)] scale-[1.04]';
            } else if (isSelected) {
              cardStateCls = syncActive
                ? 'bg-white ring-2 ring-slate-900/35 shadow-xs'
                : 'bg-emerald-500/12 ring-2 ring-emerald-500/55 shadow-sm';
            }

            const opacityCls = isUpcomingSpoken && !isSelected ? 'opacity-45' : 'opacity-100';

            return (
              <button
                key={`${word.index}-${word.text}`}
                ref={(node) => {
                  if (isCurrentSpoken) activeWordElRef.current = node;
                }}
                type="button"
                onClick={() => onSelectWord?.(word)}
                aria-pressed={isSelected}
                aria-current={isCurrentSpoken ? 'true' : undefined}
                className={`inline-flex flex-col items-center justify-between gap-1 rounded-2xl px-3 py-2 transition-all duration-150 cursor-pointer min-w-[4.5rem] max-w-[13rem] ${cardStateCls} ${opacityCls}`}
              >
                <span
                  lang="ar"
                  className={`font-arabic ${FONT_SCALE_CLASSES[fontScale]} leading-[1.85] ${highlightCls}`}
                >
                  {word.text}
                </span>
                {translit && (
                  <span
                    dir="ltr"
                    className={`text-[10px] font-semibold italic leading-tight ${
                      isCurrentSpoken ? 'text-emerald-800' : 'text-slate-400'
                    }`}
                  >
                    {translit}
                  </span>
                )}
                {gloss && (
                  <span
                    dir="ltr"
                    className={`text-[11px] sm:text-xs font-bold leading-snug text-center ${
                      isCurrentSpoken
                        ? isRepeatingPhrase
                          ? 'text-amber-950'
                          : 'text-emerald-950'
                        : 'text-slate-700'
                    }`}
                  >
                    {gloss}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      ) : (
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
                ? 'bg-amber-500/22 text-amber-950 ring-2 ring-amber-500/80 shadow-[0_0_20px_rgba(245,158,11,0.28)] scale-[1.03]'
                : 'bg-emerald-500/22 text-emerald-950 ring-2 ring-emerald-500/80 shadow-[0_0_20px_rgba(16,185,129,0.28)] scale-[1.03]';
            } else if (isSelected) {
              stateCls = syncActive
                ? 'ring-2 ring-slate-900/35 bg-white/90 shadow-xs'
                : 'bg-emerald-500/18 text-emerald-950 ring-2 ring-emerald-500/55 shadow-sm';
            } else if (interactive) {
              stateCls = 'hover:bg-slate-900/[0.06]';
            }

            const opacityCls = isUpcomingSpoken && !isSelected ? 'opacity-45' : 'opacity-100';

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
      )}

      {showLegend && highlightMode !== 'clean' && (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-slate-600">
          {highlightMode === 'harakat' && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2.5 py-1 text-rose-800">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                Shaddah
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/10 px-2.5 py-1 text-violet-800">
                <span className="h-2 w-2 rounded-full bg-violet-500" />
                Madd / Dagger Alif
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-2.5 py-1 text-emerald-800">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                Tanwin
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/10 px-2.5 py-1 text-teal-800">
                <span className="h-2 w-2 rounded-full bg-teal-500" />
                Hamzat al-Wasl
              </span>
            </>
          )}
          {highlightMode === 'tajweed' && (
            <>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/10 px-2.5 py-1 text-rose-800">
                <span className="h-2 w-2 rounded-full bg-rose-500" />
                Ghunnah (نّ / مّ)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/12 px-2.5 py-1 text-amber-900">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                Qalqalah / Iqlab
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-500/10 px-2.5 py-1 text-violet-800">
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
