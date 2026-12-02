import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Gauge,
  Languages,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLearning } from '../context/LearningContext';
import {
  buildAlphabetMap,
  buildRuleMap,
  findVerseByKey,
  formatRuleIdFallback,
  getAdjacentVerses,
} from '../data/curriculumService';
import type {
  ArabicFontScale,
  ArabicRulesCatalog,
  HighlightMode,
  SortedVerse,
  TierNumber,
} from '../types/grammar';
import {
  analyzeArabicVerseWords,
  getWordStartTimeSeconds,
  resolveActiveWordFromSegments,
  type AnalyzedArabicWord,
} from '../utils/arabicAnalysis';
import { getColorTheme, getTierTheme } from '../utils/theme';
import { ArabicTextRenderer } from './ArabicTextRenderer';

interface VerseLessonViewProps {
  tier: TierNumber;
  alislamKey: string;
  rulesCatalog: ArabicRulesCatalog | null;
  onBackToPath: (tier: TierNumber) => void;
  onOpenVerse: (tier: TierNumber, alislamKey: string) => void;
  onOpenRule: (ruleId: string) => void;
}

const ROMAN_STAGE: Record<TierNumber, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
};

const FONT_SCALES: ArabicFontScale[] = ['S', 'M', 'L', 'XL'];
const HIGHLIGHT_MODES: { id: HighlightMode; label: string }[] = [
  { id: 'clean', label: 'Clean' },
  { id: 'harakat', label: 'Harakat' },
  { id: 'tajweed', label: 'Tajweed' },
  { id: 'waqf', label: 'Waqf' },
];

function formatSeconds(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function VerseLessonView({
  tier,
  alislamKey,
  rulesCatalog,
  onBackToPath,
  onOpenVerse,
  onOpenRule,
}: VerseLessonViewProps) {
  const {
    arabicFontScale,
    setArabicFontScale,
    highlightMode,
    setHighlightMode,
    showRepeatedBismillah,
    completedSet,
    bookmarkedSet,
    masteredRuleSet,
    toggleVerseCompleted,
    toggleVerseBookmarked,
    toggleRuleMastered,
    recordLastStudied,
  } = useLearning();

  const [verse, setVerse] = useState<SortedVerse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [adjacent, setAdjacent] = useState<{ prev: SortedVerse | null; next: SortedVerse | null }>({
    prev: null,
    next: null,
  });
  const [selectedWordIndex, setSelectedWordIndex] = useState<number>(0);

  // Audio playback & live word-sync state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState<0.75 | 1>(1);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [autoFollowInspector, setAutoFollowInspector] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    findVerseByKey(alislamKey, tier)
      .then((found) => {
        if (cancelled) return;
        if (!found) {
          setError(`Verse ${alislamKey} could not be found in the curriculum.`);
          setVerse(null);
        } else {
          setVerse(found);
          setSelectedWordIndex(0);
          recordLastStudied(found);
        }
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : 'Unable to load verse lesson.');
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [tier, alislamKey, recordLastStudied]);

  useEffect(() => {
    if (!verse) {
      setAdjacent({ prev: null, next: null });
      return;
    }
    let cancelled = false;
    getAdjacentVerses(verse, showRepeatedBismillah)
      .then((res) => {
        if (!cancelled) setAdjacent(res);
      })
      .catch(() => {
        if (!cancelled) setAdjacent({ prev: null, next: null });
      });

    return () => {
      cancelled = true;
    };
  }, [verse, showRepeatedBismillah]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.pause();
      audio.currentTime = 0;
    }
    setIsPlaying(false);
    setAudioLoading(false);
    setAudioError(null);
    setCurrentTime(0);
    setDuration(0);
  }, [verse?.audioUrl]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    if (!isPlaying) return;
    let rafId = 0;

    const tick = () => {
      const audio = audioRef.current;
      if (audio) {
        setCurrentTime(audio.currentTime);
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setDuration(audio.duration);
        }
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [isPlaying]);

  const ruleMap = useMemo(() => buildRuleMap(rulesCatalog), [rulesCatalog]);
  const alphabetMap = useMemo(() => buildAlphabetMap(rulesCatalog), [rulesCatalog]);

  const analyzedWords = useMemo(
    () => (verse ? analyzeArabicVerseWords(verse.arabicText) : []),
    [verse]
  );

  const spokenWordCount = useMemo(
    () => analyzedWords.reduce((acc, w) => (w.spokenWordIndex !== null ? acc + 1 : acc), 0),
    [analyzedWords]
  );

  const isAudioSyncActive = isPlaying || currentTime > 0.02;

  const syncState = useMemo(() => {
    if (!verse || !isAudioSyncActive) {
      return { activeSpokenWordIdx: null as number | null, isRepeatingPhrase: false };
    }
    const { activeSpokenWordIdx, isRepeatingPhrase } = resolveActiveWordFromSegments(
      verse.segments,
      currentTime * 1000,
      duration * 1000,
      verse.audioDurationMs,
      spokenWordCount
    );
    return { activeSpokenWordIdx, isRepeatingPhrase };
  }, [verse, isAudioSyncActive, currentTime, duration, spokenWordCount]);

  useEffect(() => {
    if (!isPlaying || !autoFollowInspector) return;
    const spokenIdx = syncState.activeSpokenWordIdx;
    if (!spokenIdx || spokenIdx < 1 || spokenIdx > spokenWordCount) return;
    const matched = analyzedWords.find((w) => w.spokenWordIndex === spokenIdx);
    if (matched) {
      setSelectedWordIndex(matched.index);
    }
  }, [isPlaying, autoFollowInspector, syncState.activeSpokenWordIdx, spokenWordCount, analyzedWords]);

  const seekAndPlayWord = useCallback(
    async (word: AnalyzedArabicWord, forcePlay = true) => {
      const audio = audioRef.current;
      if (!audio || !verse) return;

      const targetSpoken = word.spokenWordIndex ?? (word.anchorSpokenIndex || 1);
      const effectiveDuration =
        duration > 0 ? duration : verse.audioDurationMs ? verse.audioDurationMs / 1000 : 0;
      const startSec = getWordStartTimeSeconds(
        verse.segments,
        targetSpoken,
        effectiveDuration,
        verse.audioDurationMs,
        spokenWordCount
      );

      if (startSec === null) return;

      setAudioError(null);
      try {
        setAudioLoading(true);
        audio.playbackRate = playbackRate;

        const seekNow = () => {
          audio.currentTime = startSec;
          setCurrentTime(startSec);
        };

        if (audio.readyState >= 1) {
          seekNow();
        } else {
          const onReady = () => {
            seekNow();
            audio.removeEventListener('loadedmetadata', onReady);
          };
          audio.addEventListener('loadedmetadata', onReady);
          audio.load();
        }

        if (forcePlay && audio.paused) {
          await audio.play();
          setIsPlaying(true);
        }
        setAudioLoading(false);
      } catch {
        setAudioLoading(false);
        setIsPlaying(false);
        setAudioError('Unable to stream recitation audio right now. Check your connection.');
      }
    },
    [verse, duration, spokenWordCount, playbackRate]
  );

  const handleSelectWord = useCallback(
    (word: AnalyzedArabicWord) => {
      setSelectedWordIndex(word.index);
      if (isPlaying) {
        void seekAndPlayWord(word, true);
      }
    },
    [isPlaying, seekAndPlayWord]
  );

  const selectedWord =
    analyzedWords[selectedWordIndex] ?? analyzedWords[0] ?? null;

  const toggleAudio = async () => {
    const audio = audioRef.current;
    if (!audio || !verse) return;

    setAudioError(null);
    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
      return;
    }

    try {
      setAudioLoading(true);
      audio.playbackRate = playbackRate;
      await audio.play();
      setIsPlaying(true);
      setAudioLoading(false);
    } catch {
      setAudioLoading(false);
      setIsPlaying(false);
      setAudioError('Unable to stream recitation audio right now. Check your connection.');
    }
  };

  const replayAudio = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    setAudioError(null);
    audio.currentTime = 0;
    try {
      setAudioLoading(true);
      audio.playbackRate = playbackRate;
      await audio.play();
      setIsPlaying(true);
      setAudioLoading(false);
    } catch {
      setAudioLoading(false);
      setIsPlaying(false);
      setAudioError('Unable to replay recitation audio.');
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16 flex flex-col items-center justify-center gap-3 text-stone-500">
        <Loader2 className="h-6 w-6 animate-spin text-[#1e4d3b]" />
        <p className="font-display text-base text-stone-700">Opening verse folio...</p>
      </div>
    );
  }

  if (error || !verse) {
    return (
      <div className="mx-auto max-w-xl px-4 sm:px-6 py-12">
        <div className="glass-card rounded-[26px] p-8 text-center space-y-4">
          <h1 className="font-display text-xl font-semibold text-stone-900">
            Verse Lesson Unavailable
          </h1>
          <p className="text-sm text-stone-500">{error || 'This verse could not be loaded.'}</p>
          <button
            type="button"
            onClick={() => onBackToPath(tier)}
            className="inline-flex items-center gap-2 rounded-full bg-stone-900 px-5 py-2.5 text-sm font-semibold text-[#faf7f0] cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Reading Path
          </button>
        </div>
      </div>
    );
  }

  const tierTheme = getTierTheme(verse.tier);
  const isCompleted = completedSet.has(verse.alislamKey);
  const isBookmarked = bookmarkedSet.has(verse.alislamKey);

  const dimensionRows = [
    { key: 'reading', label: 'Reading & Harakat', value: verse.dimensions.reading, color: 'bg-[#1e4d3b]' },
    { key: 'tajweed', label: 'Tajweed Articulation', value: verse.dimensions.tajweed, color: 'bg-[#9c6b1c]' },
    { key: 'waqf', label: 'Waqf & Phrasing', value: verse.dimensions.waqf, color: 'bg-[#2a5078]' },
    { key: 'morphology', label: 'Morphology (Sarf)', value: verse.dimensions.morphology, color: 'bg-[#5c3c6b]' },
    { key: 'syntax', label: 'Syntax (Nahw)', value: verse.dimensions.syntax, color: 'bg-[#9c4132]' },
  ];

  const effectiveTotalSec =
    duration > 0 ? duration : verse.audioDurationMs ? verse.audioDurationMs / 1000 : 0;

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-7 lg:px-10 py-6 sm:py-8 space-y-6">
      <audio
        ref={audioRef}
        src={verse.audioUrl}
        preload="none"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
        onEnded={() => {
          setIsPlaying(false);
          setCurrentTime(0);
        }}
        onError={() => {
          setAudioLoading(false);
          setIsPlaying(false);
          setAudioError('Audio stream unavailable for this verse.');
        }}
      />

      {/* Quiet Editorial Breadcrumb & Verse Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onBackToPath(verse.tier)}
            className="glass-control inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-stone-700 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Stage {ROMAN_STAGE[verse.tier]} Path
          </button>

          <span className={`font-display rounded-full px-3 py-1 text-xs font-semibold ${tierTheme.badge}`}>
            Rank #{showRepeatedBismillah ? verse.rank : verse.uniqueRank ?? verse.rank}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!adjacent.prev}
            onClick={() => adjacent.prev && onOpenVerse(adjacent.prev.tier, adjacent.prev.alislamKey)}
            className="glass-control inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-semibold text-stone-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Prev</span>
          </button>
          <button
            type="button"
            disabled={!adjacent.next}
            onClick={() => adjacent.next && onOpenVerse(adjacent.next.tier, adjacent.next.alislamKey)}
            className="glass-control inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-semibold text-stone-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <span className="hidden sm:inline">Next Verse</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Primary Reading Folio Card */}
      <section className="glass-card rounded-[28px] p-5 sm:p-7 space-y-5">
        {/* Surah Title & Study Controls */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-stone-900/[0.07]">
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h1 className="font-display text-2xl sm:text-[26px] font-semibold tracking-tight text-stone-900">
                Surah {verse.surah}. {verse.surahName}
              </h1>
              <span dir="rtl" lang="ar" className="font-arabic text-2xl text-[#1e4d3b]">
                {verse.surahArabicName}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-stone-500">
              <span className="rounded-md bg-stone-900 text-[#faf7f0] px-2 py-0.5 text-[11px] font-semibold tabular-nums">
                Alislam {verse.alislamKey}
              </span>
              {verse.standardKey !== verse.alislamKey && (
                <span className="rounded-md bg-stone-900/[0.06] px-2 py-0.5 text-[11px] text-stone-600 tabular-nums">
                  Standard {verse.standardKey}
                </span>
              )}
              <span>·</span>
              <span className="tabular-nums">Complexity {verse.complexityScore.toFixed(1)} / 100</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleVerseBookmarked(verse)}
              aria-pressed={isBookmarked}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                isBookmarked
                  ? 'bg-[#9c6b1c]/14 text-[#6f4a0e] ring-1 ring-[#9c6b1c]/30'
                  : 'glass-control text-stone-700'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-[#9c6b1c] text-[#9c6b1c]' : ''}`} />
              {isBookmarked ? 'Saved' : 'Save'}
            </button>

            <button
              type="button"
              onClick={() => toggleVerseCompleted(verse)}
              aria-pressed={isCompleted}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                isCompleted
                  ? 'bg-[#1e4d3b] text-[#faf7f0] shadow-xs'
                  : 'bg-stone-900 text-[#faf7f0] hover:bg-stone-800'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isCompleted ? 'Studied' : 'Mark Studied'}
            </button>
          </div>
        </div>

        {/* Display Controls Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-stone-500">Annotations</span>
            <div className="glass-pill inline-flex items-center rounded-full p-0.5">
              {HIGHLIGHT_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setHighlightMode(m.id)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                    highlightMode === m.id
                      ? 'bg-stone-900 text-[#faf7f0] shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-stone-500">Script</span>
            <div className="glass-pill inline-flex items-center rounded-full p-0.5">
              {FONT_SCALES.map((scale) => (
                <button
                  key={scale}
                  type="button"
                  onClick={() => setArabicFontScale(scale)}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    arabicFontScale === scale
                      ? 'bg-[#1e4d3b] text-[#faf7f0] shadow-xs'
                      : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {scale}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Flowing Uthmani Calligraphy Sheet (High-Legibility Vellum Glass) */}
        <div className="glass-vellum rounded-3xl p-5 sm:p-7 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-stone-400">
            <span>
              {isPlaying
                ? 'Live sync active — tap any word to jump recitation'
                : 'Tap any word to inspect its meaning, letters & harakat'}
            </span>
            <div className="flex items-center gap-2">
              {isAudioSyncActive && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide ${
                    syncState.isRepeatingPhrase
                      ? 'bg-[#9c6b1c]/15 text-[#6f4a0e] ring-1 ring-[#9c6b1c]/30'
                      : 'bg-[#1e4d3b]/12 text-[#173d2e] ring-1 ring-[#1e4d3b]/25'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isPlaying ? 'animate-pulse' : ''
                    } ${syncState.isRepeatingPhrase ? 'bg-[#9c6b1c]' : 'bg-[#1e4d3b]'}`}
                  />
                  {syncState.isRepeatingPhrase ? 'Repeating phrase' : 'Following live'}
                </span>
              )}
              <span>Uthmani Script</span>
            </div>
          </div>

          <ArabicTextRenderer
            text={verse.arabicText}
            fontScale={arabicFontScale}
            highlightMode={highlightMode}
            interactive
            selectedWordIndex={selectedWord?.index ?? 0}
            onSelectWord={handleSelectWord}
            activeSpokenWordIdx={syncState.activeSpokenWordIdx}
            isAudioSyncActive={isAudioSyncActive}
            isAudioPlaying={isPlaying}
            isRepeatingPhrase={syncState.isRepeatingPhrase}
            showLegend
            align="right"
          />
        </div>

        {/* Synchronized English Translation Strip (Right Underneath Arabic — Zero Scrolling Needed) */}
        {(verse.translationEn || (verse.wordTranslations && verse.wordTranslations.length > 0)) && (
          <div className="glass-vellum rounded-3xl p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-600">
                <Languages className="h-3.5 w-3.5 text-[#1e4d3b]" />
                Synced English Meaning
              </div>
              {syncState.activeSpokenWordIdx !== null &&
                syncState.activeSpokenWordIdx >= 1 &&
                verse.wordTranslations?.[syncState.activeSpokenWordIdx - 1] && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1e4d3b]/12 px-3 py-0.5 text-xs font-semibold text-[#173d2e] ring-1 ring-[#1e4d3b]/25">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#1e4d3b] animate-pulse" />
                    {verse.wordTranslations[syncState.activeSpokenWordIdx - 1]}
                  </span>
                )}
            </div>

            {verse.wordTranslations && verse.wordTranslations.length > 0 && (
              <div className="flex flex-wrap items-baseline gap-x-1 gap-y-1.5 leading-relaxed">
                {analyzedWords
                  .filter((w) => w.spokenWordIndex !== null)
                  .map((word) => {
                    const spokenIdx = word.spokenWordIndex as number;
                    const phrase = verse.wordTranslations?.[spokenIdx - 1];
                    if (!phrase) return null;

                    const isSelectedWord = selectedWord?.index === word.index;
                    const isCurrentSpoken =
                      isAudioSyncActive &&
                      syncState.activeSpokenWordIdx !== null &&
                      syncState.activeSpokenWordIdx === spokenIdx;
                    const isPastSpoken =
                      isAudioSyncActive &&
                      syncState.activeSpokenWordIdx !== null &&
                      spokenIdx < syncState.activeSpokenWordIdx;
                    const isUpcomingSpoken =
                      isAudioSyncActive &&
                      syncState.activeSpokenWordIdx !== null &&
                      !isCurrentSpoken &&
                      !isPastSpoken;

                    let phraseCls = 'text-stone-800 hover:bg-stone-900/[0.05]';
                    if (isCurrentSpoken) {
                      phraseCls = syncState.isRepeatingPhrase
                        ? 'bg-[#9c6b1c]/18 text-[#4c3007] font-semibold ring-1 ring-[#9c6b1c]/55 scale-[1.03]'
                        : 'bg-[#1e4d3b]/16 text-[#123326] font-semibold ring-1 ring-[#1e4d3b]/55 scale-[1.03]';
                    } else if (isSelectedWord) {
                      phraseCls = isAudioSyncActive
                        ? 'bg-[#faf7f0] text-stone-900 font-semibold ring-1 ring-stone-900/25'
                        : 'bg-[#1e4d3b]/10 text-[#123326] font-semibold ring-1 ring-[#1e4d3b]/35';
                    }

                    return (
                      <button
                        key={`en-${word.index}`}
                        type="button"
                        onClick={() => handleSelectWord(word)}
                        title={
                          verse.wordTransliterations?.[spokenIdx - 1]
                            ? `${word.text} (${verse.wordTransliterations[spokenIdx - 1]})`
                            : word.text
                        }
                        className={`inline-flex items-center rounded-lg px-2 py-0.5 text-sm font-medium transition-all duration-150 cursor-pointer ${phraseCls} ${
                          isUpcomingSpoken && !isSelectedWord ? 'opacity-40' : 'opacity-100'
                        }`}
                      >
                        {phrase}
                      </button>
                    );
                  })}
              </div>
            )}

            {verse.translationEn && (
              <div className="pt-2.5 border-t border-stone-900/[0.06] flex flex-col sm:flex-row sm:items-baseline justify-between gap-1.5">
                <p className="font-display italic text-[15px] leading-relaxed text-stone-700">
                  &ldquo;{verse.translationEn}&rdquo;
                </p>
                <span className="text-[11px] font-medium text-stone-400 shrink-0">
                  Saheeh International
                </span>
              </div>
            )}
          </div>
        )}

        {/* Integrated Recitation Audio Bar */}
        <div className="glass-panel rounded-2xl p-3.5 sm:p-4 space-y-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleAudio}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1e4d3b] text-[#faf7f0] shadow-sm hover:bg-[#163a2c] active:scale-95 transition cursor-pointer"
              aria-label={isPlaying ? 'Pause recitation' : 'Play verse recitation'}
            >
              {audioLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5 ml-0.5 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={replayAudio}
              aria-label="Replay verse"
              title="Replay verse"
              className="glass-control flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-stone-700 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Volume2 className="h-3.5 w-3.5 text-[#1e4d3b] shrink-0" />
                  Mishary Rashid Alafasy
                  {isPlaying && (
                    <span className="inline-flex items-end gap-0.5 h-3 ml-1" aria-hidden="true">
                      <span className="w-0.5 bg-[#1e4d3b] rounded-full eq-bar-1" />
                      <span className="w-0.5 bg-[#1e4d3b] rounded-full eq-bar-2" />
                      <span className="w-0.5 bg-[#1e4d3b] rounded-full eq-bar-3" />
                    </span>
                  )}
                </span>
                <span className="text-[11px] text-stone-500 tabular-nums shrink-0">
                  {formatSeconds(currentTime)} / {formatSeconds(effectiveTotalSec)}
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={effectiveTotalSec || 1}
                step={0.05}
                value={Math.min(currentTime, effectiveTotalSec || 1)}
                onChange={(e) => {
                  const nextTime = Number(e.target.value);
                  if (audioRef.current) audioRef.current.currentTime = nextTime;
                  setCurrentTime(nextTime);
                }}
                aria-label="Seek recitation audio"
                className="audio-slider w-full h-1.5 rounded-full bg-stone-900/12"
              />
            </div>

            <button
              type="button"
              onClick={() => setPlaybackRate((r) => (r === 1 ? 0.75 : 1))}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition cursor-pointer shrink-0 ${
                playbackRate === 0.75
                  ? 'bg-[#1e4d3b] text-[#faf7f0]'
                  : 'glass-control text-stone-700'
              }`}
              title="Toggle slow speed for reading practice"
            >
              <Gauge className="h-3.5 w-3.5" />
              {playbackRate === 0.75 ? '0.75× Slow' : '1.0×'}
            </button>
          </div>

          {audioError && (
            <p className="text-xs font-medium text-[#752e23] bg-[#f8efec] rounded-xl px-3 py-1.5">
              {audioError}
            </p>
          )}
        </div>
      </section>

      {/* Word-by-Word Letter & Diacritic Desk */}
      {selectedWord && (
        <section className="glass-card rounded-[28px] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-stone-900/[0.07]">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900">
                Word {selectedWord.index + 1}{' '}
                <span className="text-stone-400 font-normal">of {analyzedWords.length}</span>
              </h2>
              <p className="text-xs text-stone-500">
                Letter-by-letter decomposition, articulation point, and diacritics
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoFollowInspector((v) => !v)}
                aria-pressed={autoFollowInspector}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  autoFollowInspector
                    ? 'bg-[#1e4d3b]/12 text-[#173d2e] ring-1 ring-[#1e4d3b]/25'
                    : 'glass-control text-stone-600'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    autoFollowInspector ? 'bg-[#1e4d3b]' : 'bg-stone-400'
                  }`}
                />
                Auto-Follow
              </button>

              {selectedWord.spokenWordIndex !== null && (
                <button
                  type="button"
                  onClick={() => void seekAndPlayWord(selectedWord, true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-[#faf7f0] hover:bg-stone-800 active:scale-95 transition cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Play Word
                </button>
              )}

              <button
                type="button"
                disabled={selectedWord.index <= 0}
                onClick={() => setSelectedWordIndex((i) => Math.max(0, i - 1))}
                className="glass-control inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-stone-700 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <button
                type="button"
                disabled={selectedWord.index >= analyzedWords.length - 1}
                onClick={() =>
                  setSelectedWordIndex((i) => Math.min(analyzedWords.length - 1, i + 1))
                }
                className="glass-control inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-stone-700 disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Selected Word Spotlight */}
          <div className="glass-vellum rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              {selectedWord.spokenWordIndex !== null &&
                (verse.wordTranslations?.[selectedWord.spokenWordIndex - 1] ||
                  verse.wordTransliterations?.[selectedWord.spokenWordIndex - 1]) && (
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    {verse.wordTranslations?.[selectedWord.spokenWordIndex - 1] && (
                      <span className="font-display text-lg sm:text-xl font-semibold text-stone-900">
                        &ldquo;{verse.wordTranslations[selectedWord.spokenWordIndex - 1]}&rdquo;
                      </span>
                    )}
                    {verse.wordTransliterations?.[selectedWord.spokenWordIndex - 1] && (
                      <span className="rounded-full bg-[#1e4d3b]/10 px-2.5 py-0.5 text-xs font-semibold italic text-[#173d2e]">
                        {verse.wordTransliterations[selectedWord.spokenWordIndex - 1]}
                      </span>
                    )}
                  </div>
                )}

              <div className="flex flex-wrap items-center gap-1.5">
                {selectedWord.features.length > 0 ? (
                  selectedWord.features.map((f) => (
                    <span
                      key={f.label}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        getColorTheme(f.tone).badge
                      }`}
                    >
                      <span>{f.label}</span>
                      <span dir="rtl" className="font-arabic text-sm">
                        {f.arabicLabel}
                      </span>
                    </span>
                  ))
                ) : (
                  <span className="rounded-full bg-stone-900/[0.05] px-2.5 py-0.5 text-xs font-medium text-stone-600">
                    Core Arabic letters &amp; basic harakat
                  </span>
                )}
              </div>
            </div>

            <div
              dir="rtl"
              lang="ar"
              className="font-arabic text-4xl leading-[2.2] text-stone-900 self-end sm:self-center px-2"
            >
              {selectedWord.text}
            </div>
          </div>

          {/* RTL Letter-by-Letter Cards */}
          <div
            dir="rtl"
            className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5"
          >
            {selectedWord.clusters.map((cluster, idx) => {
              const alphabetEntry = alphabetMap.get(cluster.baseChar);
              return (
                <div
                  key={`${idx}-${cluster.cluster}`}
                  dir="ltr"
                  className={`rounded-2xl p-3 ring-1 flex flex-col justify-between gap-2 ${
                    cluster.isWaqfSign
                      ? 'bg-[#edf2f7]/85 ring-[#2a5078]/25'
                      : cluster.isHamzatWasl
                        ? 'bg-[#edf5f5]/85 ring-[#215c63]/25'
                        : 'glass-vellum ring-stone-900/[0.07]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-semibold text-stone-400 tabular-nums">
                      {idx + 1}
                    </span>
                    <span
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-3xl leading-[1.9] text-stone-900 px-1"
                    >
                      {cluster.cluster}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-stone-900 truncate">
                      {alphabetEntry?.name || cluster.baseName}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-stone-500">
                      <span>{alphabetEntry?.transliteration || cluster.transliteration || '—'}</span>
                      <span dir="rtl" className="font-arabic text-xs text-stone-600">
                        {alphabetEntry?.arabicName || cluster.baseArabicName}
                      </span>
                    </div>

                    {cluster.diacritics.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {cluster.diacritics.map((d, dIdx) => (
                          <span
                            key={`${dIdx}-${d.name}`}
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                              d.kind === 'shaddah'
                                ? 'bg-[#9c4132]/10 text-[#752e23]'
                                : d.kind === 'madd'
                                  ? 'bg-[#5c3c6b]/10 text-[#462c52]'
                                  : d.kind === 'tanwin'
                                    ? 'bg-[#1e4d3b]/10 text-[#173d2e]'
                                    : d.kind === 'waqf'
                                      ? 'bg-[#2a5078]/10 text-[#1f3d5c]'
                                      : 'bg-stone-900/[0.06] text-stone-700'
                            }`}
                          >
                            {d.name}
                          </span>
                        ))}
                      </div>
                    )}

                    {alphabetEntry?.makhraj && (
                      <div className="pt-0.5 text-[10px] text-stone-400 truncate" title={alphabetEntry.makhraj}>
                        {alphabetEntry.makhraj}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Complexity Profile + Active Grammar Rules */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 glass-card rounded-[28px] p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-stone-900/[0.07]">
            <div>
              <h2 className="font-display text-lg font-semibold text-stone-900">
                Linguistic Profile
              </h2>
              <p className="text-xs text-stone-500">Five-axis complexity breakdown</p>
            </div>
            <div className={`rounded-2xl px-3 py-1.5 text-center ${tierTheme.badge}`}>
              <div className="font-display text-lg font-semibold leading-none tabular-nums">
                {verse.complexityScore.toFixed(1)}
              </div>
              <div className="text-[10px] font-semibold mt-0.5">
                Stage {ROMAN_STAGE[verse.tier]}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {dimensionRows.map((dim) => {
              const clamped = Math.max(0, Math.min(100, dim.value));
              return (
                <div key={dim.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-stone-700">{dim.label}</span>
                    <span className="text-stone-500 tabular-nums">{dim.value.toFixed(1)}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-900/[0.08]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${dim.color}`}
                      style={{ width: `${clamped}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-3 gap-2 pt-3 border-t border-stone-900/[0.07]">
            {[
              { label: 'Words', value: verse.metrics.wordCount },
              { label: 'Letters', value: verse.metrics.letterCount },
              { label: 'Diacritics', value: verse.metrics.diacriticCount },
              { label: 'Avg Word', value: verse.metrics.avgWordLength.toFixed(1) },
              { label: 'Waqf', value: verse.metrics.pauseMarkCount },
              { label: 'Rules', value: verse.metrics.ruleCount },
            ].map((m) => (
              <div
                key={m.label}
                className="glass-vellum rounded-xl p-2.5 text-center"
              >
                <div className="font-display text-base font-semibold text-stone-900 tabular-nums">
                  {m.value}
                </div>
                <div className="text-[10px] font-medium text-stone-500">{m.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Active Rules in This Verse */}
        <div className="lg:col-span-7 glass-card rounded-[28px] p-5 sm:p-6 space-y-4">
          <div className="pb-3 border-b border-stone-900/[0.07]">
            <h2 className="font-display text-lg font-semibold text-stone-900">
              Rules in This Verse ({verse.detectedRuleIds.length})
            </h2>
            <p className="text-xs text-stone-500">
              Click any rule to study its complete pronunciation and grammar guide
            </p>
          </div>

          {verse.detectedRuleIds.length === 0 ? (
            <div className="py-8 text-center text-sm text-stone-500">
              Pure foundational letter reading practice.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
              {verse.detectedRuleIds.map((ruleId) => {
                const rule = ruleMap.get(ruleId);
                const rTheme = getColorTheme(rule?.colorToken);
                const mastered = masteredRuleSet.has(ruleId);

                return (
                  <div
                    key={ruleId}
                    className="glass-vellum rounded-2xl p-3.5 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenRule(ruleId)}
                        className="text-left group flex-1 min-w-0 cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${rTheme.badge}`}>
                            {rule?.category || ruleId.split('_')[0]}
                          </span>
                          {rule?.symbol && (
                            <span
                              dir="rtl"
                              className="rounded-md bg-stone-900/[0.05] px-1.5 py-0.5 font-arabic text-sm text-stone-800"
                            >
                              {rule.symbol}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-baseline gap-2">
                          <span className="font-display text-sm font-semibold text-stone-900 group-hover:text-[#1e4d3b] transition-colors">
                            {rule?.title || formatRuleIdFallback(ruleId)}
                          </span>
                          {rule?.arabicTitle && (
                            <span dir="rtl" className="font-arabic text-base text-stone-600">
                              {rule.arabicTitle}
                            </span>
                          )}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleRuleMastered(ruleId)}
                        aria-pressed={mastered}
                        className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                          mastered
                            ? 'bg-[#1e4d3b] text-[#faf7f0]'
                            : 'bg-stone-900/[0.06] text-stone-600 hover:bg-stone-900/[0.11]'
                        }`}
                      >
                        <Check className="h-3 w-3" />
                        {mastered ? 'Mastered' : 'Mark'}
                      </button>
                    </div>

                    {rule?.shortSummary && (
                      <p className="text-xs leading-relaxed text-stone-600">
                        {rule.shortSummary}
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-0.5">
                      {rule?.howToSpot ? (
                        <p className="text-[11px] text-stone-500 truncate pr-3">
                          <span className="font-semibold text-stone-700">Spot it:</span> {rule.howToSpot}
                        </p>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenRule(ruleId)}
                        className="shrink-0 text-[11px] font-semibold text-[#1e4d3b] hover:underline underline-offset-4 cursor-pointer"
                      >
                        Read guide →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* External Reference & Next Verse Footer */}
      <section className="glass-panel rounded-[26px] p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <a
          href={verse.alislamUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="glass-control inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs sm:text-sm font-semibold text-stone-800 hover:text-[#1e4d3b] transition"
        >
          <ExternalLink className="h-4 w-4 text-[#1e4d3b]" />
          Open on Alislam.org ({verse.alislamKey})
        </a>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={!adjacent.prev}
            onClick={() => adjacent.prev && onOpenVerse(adjacent.prev.tier, adjacent.prev.alislamKey)}
            className="flex-1 sm:flex-initial glass-control inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs sm:text-sm font-semibold text-stone-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>

          <button
            type="button"
            disabled={!adjacent.next}
            onClick={() => adjacent.next && onOpenVerse(adjacent.next.tier, adjacent.next.alislamKey)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-full bg-[#1e4d3b] px-5 py-2.5 text-xs sm:text-sm font-semibold text-[#faf7f0] shadow-xs hover:bg-[#163a2c] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
          >
            Next Easiest Verse
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
