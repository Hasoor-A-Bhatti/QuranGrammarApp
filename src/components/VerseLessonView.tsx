import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Gauge,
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
  fetchTierData,
  findVerseByKey,
  formatRuleIdFallback,
  getAdjacentVerses,
} from '../data/curriculumService';
import type {
  ArabicFontScale,
  ArabicRulesCatalog,
  HighlightMode,
  SortedVerse,
  TierLesson,
  TierNumber,
} from '../types/grammar';
import {
  analyzeArabicVerseWords,
  getWordStartTimeSeconds,
  resolveActiveWordFromSegments,
  type AnalyzedArabicWord,
} from '../utils/arabicAnalysis';
import { getColorTheme, getTierTheme } from '../utils/theme';
import { triggerHaptic } from '../utils/nativeIos';
import { ArabicTextRenderer } from './ArabicTextRenderer';
import { GeometricPattern } from './GeometricPattern';
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassTabs,
} from './liquid-glass';
import { RangeSlider } from './liquid-glass/controls/RangeSlider';
import { Switch } from './liquid-glass/controls/Switch';
import { toast } from './liquid-glass/glass-toast';

interface VerseLessonViewProps {
  tier: TierNumber;
  alislamKey: string;
  rulesCatalog: ArabicRulesCatalog | null;
  onBackToPath: (tier: TierNumber) => void;
  onOpenVerse: (tier: TierNumber, alislamKey: string) => void;
  onOpenRule: (ruleId: string) => void;
}

const FONT_SCALE_OPTIONS: { value: ArabicFontScale; label: string }[] = [
  { value: 'S', label: 'S' },
  { value: 'M', label: 'M' },
  { value: 'L', label: 'L' },
  { value: 'XL', label: 'XL' },
];

const HIGHLIGHT_MODE_OPTIONS: { value: HighlightMode; label: string }[] = [
  { value: 'clean', label: 'Clean' },
  { value: 'harakat', label: 'Harakat' },
  { value: 'tajweed', label: 'Tajweed' },
  { value: 'waqf', label: 'Waqf' },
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
  const [lesson, setLesson] = useState<TierLesson | null>(null);
  const [lessonProgress, setLessonProgress] = useState<{ index: number; total: number } | null>(null);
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
      setLesson(null);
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

    if (verse.lessonId) {
      fetchTierData(verse.tier)
        .then((td) => {
          if (cancelled) return;
          setLesson(td.lessons?.find((l) => l.id === verse.lessonId) ?? null);
          const sameLesson = td.verses.filter((v) => v.lessonId === verse.lessonId);
          const pos = sameLesson.findIndex((v) => v.alislamKey === verse.alislamKey);
          setLessonProgress(
            pos >= 0 ? { index: pos + 1, total: sameLesson.length } : null
          );
        })
        .catch(() => {
          if (!cancelled) {
            setLesson(null);
            setLessonProgress(null);
          }
        });
    } else {
      setLesson(null);
      setLessonProgress(null);
    }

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
      triggerHaptic('selection');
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
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        <p className="text-sm font-medium text-slate-700">Loading verse...</p>
      </div>
    );
  }

  if (error || !verse) {
    return (
      <div className="mx-auto max-w-xl px-4 sm:px-6 py-12">
        <div className="surface-card rounded-[24px] p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">
            Verse Unavailable
          </h1>
          <p className="text-sm text-slate-500">{error || 'This verse could not be loaded.'}</p>
          <div className="flex justify-center">
            <GlassButton
              size="md"
              material="tinted"
              className="bg-slate-900 text-white"
              icon={<ArrowLeft />}
              iconPosition="start"
              onClick={() => onBackToPath(tier)}
            >
              Back to Path
            </GlassButton>
          </div>
        </div>
      </div>
    );
  }

  const tierTheme = getTierTheme(verse.tier);
  const isCompleted = completedSet.has(verse.alislamKey);
  const isBookmarked = bookmarkedSet.has(verse.alislamKey);

  const dimensionRows = [
    { key: 'reading', label: 'Reading & Harakat', value: verse.dimensions.reading, color: 'bg-gradient-to-r from-emerald-500 to-teal-500' },
    { key: 'tajweed', label: 'Tajweed Articulation', value: verse.dimensions.tajweed, color: 'bg-gradient-to-r from-amber-500 to-orange-500' },
    { key: 'waqf', label: 'Waqf & Phrasing', value: verse.dimensions.waqf, color: 'bg-gradient-to-r from-sky-500 to-blue-500' },
    { key: 'morphology', label: 'Morphology (Sarf)', value: verse.dimensions.morphology, color: 'bg-gradient-to-r from-violet-500 to-purple-500' },
    { key: 'syntax', label: 'Syntax (Nahw)', value: verse.dimensions.syntax, color: 'bg-gradient-to-r from-rose-500 to-pink-500' },
  ];

  const effectiveTotalSec =
    duration > 0 ? duration : verse.audioDurationMs ? verse.audioDurationMs / 1000 : 0;

  return (
    <div className="mx-auto max-w-4xl px-3.5 sm:px-6 lg:px-8 pt-2 sm:pt-3 pb-10 space-y-5 sm:space-y-6">
      <audio
        ref={audioRef}
        src={verse.audioUrl}
        playsInline
        preload="metadata"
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

      {/* Babbel-Style Top Lesson Progress Track */}
      {lesson && lessonProgress && (
        <div className="space-y-1.5 px-1">
          <div className="flex items-center justify-between text-[11.5px] font-semibold text-slate-500">
            <span>
              T{lesson.tier} Lesson {lesson.lessonNumber} · {lesson.title}
            </span>
            <span className="tabular-nums">
              {lessonProgress.index} / {lessonProgress.total}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/[0.08]">
            <div
              className={`h-full rounded-full transition-all duration-500 ${tierTheme.bar}`}
              style={{
                width: `${Math.max(4, Math.round((lessonProgress.index / lessonProgress.total) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Floating macOS/iOS Liquid Glass Toolbar (clears TopNav + Dynamic Island cleanly) */}
      <div className="sticky top-[calc(3.6rem+env(safe-area-inset-top,0px))] md:top-[62px] z-20 flex flex-wrap items-center justify-between gap-2 py-1">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <GlassButton
            size="md"
            material="clear"
            tint={0.84}
            className="!px-3 sm:!px-4 !text-slate-900 data-[glass-tone=dark]:!text-slate-900 data-[glass-tone=light]:!text-slate-900"
            icon={<ArrowLeft />}
            iconPosition="start"
            onClick={() => onBackToPath(verse.tier)}
          >
            T{verse.tier}
          </GlassButton>

          <span className={`rounded-full px-2.5 sm:px-3 py-1 text-xs font-bold tabular-nums ${tierTheme.badge}`}>
            #{verse.uniqueRank ?? verse.rank}
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <GlassButtonGroup
            size="md"
            material="clear"
            tint={0.84}
            className="!text-slate-900 data-[glass-tone=dark]:!text-slate-900 data-[glass-tone=light]:!text-slate-900"
          >
            <GlassButtonGroupItem
              disabled={!adjacent.prev}
              onClick={() => adjacent.prev && onOpenVerse(adjacent.prev.tier, adjacent.prev.alislamKey)}
              aria-label="Previous verse"
              reveal="Prev"
            >
              <ChevronLeft />
            </GlassButtonGroupItem>
            <GlassButtonGroupSeparator />
            <GlassButtonGroupItem
              disabled={!adjacent.next}
              onClick={() => adjacent.next && onOpenVerse(adjacent.next.tier, adjacent.next.alislamKey)}
              aria-label="Next verse"
              reveal="Next"
            >
              <ChevronRight />
            </GlassButtonGroupItem>
          </GlassButtonGroup>

          <GlassButton
            size="md"
            material={isBookmarked ? 'tinted' : 'clear'}
            tint={isBookmarked ? undefined : 0.84}
            className={
              isBookmarked
                ? '!px-3 sm:!px-4 bg-amber-500 text-white'
                : '!px-3 sm:!px-4 !text-slate-900 data-[glass-tone=dark]:!text-slate-900 data-[glass-tone=light]:!text-slate-900'
            }
            icon={<Bookmark className={isBookmarked ? 'fill-current' : ''} />}
            iconPosition="start"
            aria-pressed={isBookmarked}
            aria-label={isBookmarked ? 'Remove saved verse' : 'Save verse'}
            onClick={() => {
              triggerHaptic('light');
              toggleVerseBookmarked(verse);
              toast(isBookmarked ? 'Removed from saved' : 'Verse saved', {
                description: `${verse.surahName} ${verse.alislamKey}`,
              });
            }}
          >
            <span className="hidden sm:inline">{isBookmarked ? 'Saved' : 'Save'}</span>
          </GlassButton>

          <GlassButton
            size="md"
            material="tinted"
            className={
              isCompleted
                ? '!px-3.5 sm:!px-5 bg-emerald-600 text-white'
                : '!px-3.5 sm:!px-5 bg-slate-900 text-white'
            }
            icon={<CheckCircle2 />}
            iconPosition="start"
            aria-pressed={isCompleted}
            onClick={() => {
              triggerHaptic(!isCompleted ? 'success' : 'light');
              toggleVerseCompleted(verse);
              if (!isCompleted) {
                toast.success('Verse marked studied', {
                  description: `${verse.surahName} ${verse.alislamKey}`,
                });
              }
            }}
          >
            {isCompleted ? 'Studied' : 'Done'}
          </GlassButton>
        </div>
      </div>

      {/* Illuminated Verse Reading Sheet with Jewel Crown Header */}
      <section className="surface-card rounded-[28px] overflow-hidden">
        {/* Jewel Architectural Crown Header */}
        <div
          className="relative px-5 sm:px-7 py-5 text-white overflow-hidden"
          style={{ backgroundImage: tierTheme.jewelGradient }}
        >
          <GeometricPattern variant={tierTheme.patternVariant} color="#ffffff" opacity={0.14} />
          <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                {verse.surah}. {verse.surahName}
              </h1>
              <span dir="rtl" lang="ar" className="font-arabic text-2xl text-white/90">
                {verse.surahArabicName}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-white/85 tabular-nums">
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 ring-1 ring-white/20">
                {verse.metrics.wordCount} words
              </span>
              <span>Alislam {verse.alislamKey}</span>
              {verse.standardKey !== verse.alislamKey && (
                <>
                  <span>·</span>
                  <span>Standard {verse.standardKey}</span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-7 space-y-5 bg-white">

        {/* Display Controls — Dual LiquidGlass Segmented Lens Tabs (iPhone-safe wrap) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="overflow-x-auto no-scrollbar max-w-full">
            <GlassTabs
              aria-label="Highlight mode"
              size="sm"
              value={highlightMode}
              onValueChange={(v) => setHighlightMode(v as HighlightMode)}
              options={HIGHLIGHT_MODE_OPTIONS}
            />
          </div>

          <div className="self-start sm:self-auto">
            <GlassTabs
              aria-label="Arabic font size"
              size="sm"
              value={arabicFontScale}
              onValueChange={(v) => setArabicFontScale(v as ArabicFontScale)}
              options={FONT_SCALE_OPTIONS}
            />
          </div>
        </div>

        {/* Unified High-Contrast Arabic + Synced English Reading Surface */}
        <div className="surface-vellum rounded-[22px] p-5 sm:p-7 space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium text-slate-400">
              <span>
                {isPlaying
                  ? 'Tap any word to jump recitation'
                  : 'Tap any word to inspect letters & meaning'}
              </span>
              {isAudioSyncActive && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                    syncState.isRepeatingPhrase
                      ? 'bg-amber-500/15 text-amber-800'
                      : 'bg-emerald-500/12 text-emerald-800'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isPlaying ? 'animate-pulse' : ''
                    } ${syncState.isRepeatingPhrase ? 'bg-amber-500' : 'bg-emerald-500'}`}
                  />
                  {syncState.isRepeatingPhrase ? 'Repeating' : 'Following'}
                </span>
              )}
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

          {(verse.translationEn || (verse.wordTranslations && verse.wordTranslations.length > 0)) && (
            <div className="pt-4 border-t border-slate-900/[0.07] space-y-3">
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

                      let phraseCls = 'text-slate-700 hover:bg-slate-900/[0.05]';
                      if (isCurrentSpoken) {
                        phraseCls = syncState.isRepeatingPhrase
                          ? 'bg-amber-400/25 text-amber-950 font-semibold ring-1 ring-amber-500/60'
                          : 'bg-emerald-500/18 text-emerald-950 font-semibold ring-1 ring-emerald-500/60';
                      } else if (isSelectedWord) {
                        phraseCls = isAudioSyncActive
                          ? 'bg-white text-slate-900 font-semibold ring-1 ring-slate-900/20'
                          : 'bg-emerald-500/12 text-emerald-950 font-semibold ring-1 ring-emerald-500/35';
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
                <p className="text-[15px] leading-relaxed text-slate-700">
                  {verse.translationEn}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Native Apple Music-Style Recitation Bar with WebGL2 RangeSlider (iPhone-optimized) */}
        <div className="rounded-2xl bg-slate-50/95 border border-slate-900/[0.07] p-3.5 sm:p-4 space-y-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 shrink-0">
              <GlassButton
                size="md"
                material="tinted"
                className="w-10 !px-0 bg-emerald-600 text-white"
                onClick={() => {
                  triggerHaptic('light');
                  void toggleAudio();
                }}
                aria-label={isPlaying ? 'Pause recitation' : 'Play verse recitation'}
                icon={
                  audioLoading ? (
                    <Loader2 className="animate-spin" />
                  ) : isPlaying ? (
                    <Pause />
                  ) : (
                    <Play className="fill-current" />
                  )
                }
              />

              <GlassButton
                size="md"
                material="tinted"
                className="w-10 !px-0 bg-white text-slate-700"
                onClick={replayAudio}
                aria-label="Replay verse"
                title="Replay verse"
                icon={<RotateCcw />}
              />
            </div>

            <div className="min-w-0 flex-1 px-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 truncate">
                <Volume2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">Mishary Alafasy</span>
                {isPlaying && (
                  <span className="inline-flex items-end gap-0.5 h-3 ml-0.5 shrink-0" aria-hidden="true">
                    <span className="w-0.5 bg-emerald-600 rounded-full eq-bar-1" />
                    <span className="w-0.5 bg-emerald-600 rounded-full eq-bar-2" />
                    <span className="w-0.5 bg-emerald-600 rounded-full eq-bar-3" />
                  </span>
                )}
              </div>
              <div className="text-[11px] font-medium text-slate-500 tabular-nums">
                {formatSeconds(currentTime)} / {formatSeconds(effectiveTotalSec)}
              </div>
            </div>

            <GlassButton
              size="md"
              material="tinted"
              className={
                playbackRate === 0.75
                  ? '!px-3 bg-emerald-600 text-white shrink-0'
                  : '!px-3 bg-white text-slate-700 shrink-0'
              }
              icon={<Gauge />}
              iconPosition="start"
              onClick={() => setPlaybackRate((r) => (r === 1 ? 0.75 : 1))}
              title="Toggle slow speed for reading practice"
            >
              {playbackRate === 0.75 ? '0.75×' : '1.0×'}
            </GlassButton>
          </div>

          <div className="px-0.5 [&>div]:!max-w-none">
            <RangeSlider
              size="sm"
              color="#059669"
              label=""
              showValue={false}
              min={0}
              max={Math.max(effectiveTotalSec, 1)}
              step={0.05}
              value={Math.min(currentTime, Math.max(effectiveTotalSec, 1))}
              onChange={(nextTime) => {
                if (audioRef.current) audioRef.current.currentTime = nextTime;
                setCurrentTime(nextTime);
              }}
            />
          </div>

          {audioError && (
            <p className="text-xs font-medium text-rose-700 bg-rose-50/90 rounded-xl px-3 py-1.5">
              {audioError}
            </p>
          )}
        </div>
        </div>
      </section>

      {/* Word Breakdown Inspector */}
      {selectedWord && (
        <section className="surface-card rounded-[24px] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-900/[0.06]">
            <h2 className="text-base font-bold text-slate-900">
              Word {selectedWord.index + 1}{' '}
              <span className="text-slate-400 font-medium">of {analyzedWords.length}</span>
            </h2>

            {/* Unified 32px Control Row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <Switch
                size="sm"
                color="#059669"
                checked={autoFollowInspector}
                onChange={setAutoFollowInspector}
                label="Auto-Follow"
              />

              {selectedWord.spokenWordIndex !== null && (
                <GlassButton
                  size="sm"
                  material="tinted"
                  className="bg-slate-900 text-white"
                  icon={<Volume2 />}
                  iconPosition="start"
                  onClick={() => void seekAndPlayWord(selectedWord, true)}
                >
                  Play Word
                </GlassButton>
              )}

              <GlassButtonGroup size="sm" material="tinted" className="bg-white text-slate-700">
                <GlassButtonGroupItem
                  disabled={selectedWord.index <= 0}
                  onClick={() => setSelectedWordIndex((i) => Math.max(0, i - 1))}
                  aria-label="Previous word"
                >
                  <ChevronLeft />
                </GlassButtonGroupItem>
                <GlassButtonGroupSeparator />
                <GlassButtonGroupItem
                  disabled={selectedWord.index >= analyzedWords.length - 1}
                  onClick={() =>
                    setSelectedWordIndex((i) => Math.min(analyzedWords.length - 1, i + 1))
                  }
                  aria-label="Next word"
                >
                  <ChevronRight />
                </GlassButtonGroupItem>
              </GlassButtonGroup>
            </div>
          </div>

          {/* Selected Word Spotlight */}
          <div className="surface-vellum rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              {selectedWord.spokenWordIndex !== null &&
                (verse.wordTranslations?.[selectedWord.spokenWordIndex - 1] ||
                  verse.wordTransliterations?.[selectedWord.spokenWordIndex - 1]) && (
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    {verse.wordTranslations?.[selectedWord.spokenWordIndex - 1] && (
                      <span className="text-lg font-bold text-slate-900">
                        {verse.wordTranslations[selectedWord.spokenWordIndex - 1]}
                      </span>
                    )}
                    {verse.wordTransliterations?.[selectedWord.spokenWordIndex - 1] && (
                      <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                        {verse.wordTransliterations[selectedWord.spokenWordIndex - 1]}
                      </span>
                    )}
                  </div>
                )}

              {selectedWord.features.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {selectedWord.features.map((f) => (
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
                  ))}
                </div>
              )}
            </div>

            <div
              dir="rtl"
              lang="ar"
              className="font-arabic text-4xl leading-[2.2] text-slate-900 self-end sm:self-center px-2"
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
                  title={alphabetEntry?.makhraj}
                  className={`rounded-2xl p-3 ring-1 flex flex-col justify-between gap-2 ${
                    cluster.isWaqfSign
                      ? 'bg-sky-50/85 ring-sky-500/25'
                      : cluster.isHamzatWasl
                        ? 'bg-teal-50/85 ring-teal-500/25'
                        : 'surface-vellum ring-slate-900/[0.06]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-semibold text-slate-400 tabular-nums">
                      {idx + 1}
                    </span>
                    <span
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-3xl leading-[1.9] text-slate-900 px-1"
                    >
                      {cluster.cluster}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-slate-900 truncate">
                      {alphabetEntry?.name || cluster.baseName}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {alphabetEntry?.transliteration || cluster.transliteration || '—'}
                    </div>

                    {cluster.diacritics.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {cluster.diacritics.map((d, dIdx) => (
                          <span
                            key={`${dIdx}-${d.name}`}
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                              d.kind === 'shaddah'
                                ? 'bg-rose-500/12 text-rose-700'
                                : d.kind === 'madd'
                                  ? 'bg-violet-500/12 text-violet-700'
                                  : d.kind === 'tanwin'
                                    ? 'bg-emerald-500/12 text-emerald-800'
                                    : d.kind === 'waqf'
                                      ? 'bg-sky-500/12 text-sky-800'
                                      : 'bg-slate-900/[0.06] text-slate-700'
                            }`}
                          >
                            {d.name}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Textbook Lesson Context Card (Alan Jones + Haywood & Nahmad) */}
      {lesson && (
        <section className="surface-card rounded-[24px] p-5 sm:p-6 space-y-3.5">
          <div className="flex flex-wrap items-start justify-between gap-2 pb-3 border-b border-slate-900/[0.06]">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <BookOpen className="h-4 w-4 text-emerald-600" />
                  T{lesson.tier} Lesson {lesson.lessonNumber}: {lesson.title}
                </span>
                <span dir="rtl" lang="ar" className="font-arabic text-base text-slate-500">
                  {lesson.arabicTitle}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{lesson.objective}</p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {lesson.textbookRefs.map((ref) => (
                <span
                  key={ref}
                  className="rounded-full bg-slate-900/[0.05] px-2.5 py-0.5 text-[11px] font-semibold text-slate-600"
                >
                  {ref}
                </span>
              ))}
            </div>
          </div>

          {lesson.patterns.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {lesson.patterns.map((pat) => (
                <span
                  key={pat}
                  dir="rtl"
                  className="rounded-lg bg-slate-50 px-2.5 py-1 font-arabic text-sm text-slate-800 ring-1 ring-slate-900/[0.07]"
                >
                  {pat}
                </span>
              ))}
            </div>
          )}

          <ul className="space-y-1 text-xs sm:text-[13px] text-slate-600 list-disc pl-4">
            {lesson.keyGrammarPoints.map((pt) => (
              <li key={pt} className="leading-relaxed">
                {pt}
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Complexity Breakdown + Active Rules */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 surface-card rounded-[24px] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-slate-900/[0.06]">
            <h2 className="text-base font-bold text-slate-900">
              Complexity
            </h2>
            <span className={`rounded-full px-3 py-1 text-xs font-bold tabular-nums ${tierTheme.badge}`}>
              T{verse.tier} · {verse.complexityScore.toFixed(1)}
            </span>
          </div>

          <div className="space-y-3">
            {dimensionRows.map((dim) => {
              const clamped = Math.max(0, Math.min(100, dim.value));
              return (
                <div key={dim.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-slate-700">{dim.label}</span>
                    <span className="text-slate-500 tabular-nums">{dim.value.toFixed(0)}</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/[0.08]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${dim.color}`}
                      style={{ width: `${clamped}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-900/[0.06] text-xs text-slate-500 tabular-nums">
            <span>{verse.metrics.wordCount} words</span>
            <span>·</span>
            <span>{verse.metrics.letterCount} letters</span>
            <span>·</span>
            <span>{verse.metrics.diacriticCount} marks</span>
            <span>·</span>
            <span>{verse.metrics.pauseMarkCount} waqf</span>
          </div>
        </div>

        {/* Active Rules in This Verse */}
        <div className="lg:col-span-7 surface-card rounded-[24px] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-900/[0.06]">
            <h2 className="text-base font-bold text-slate-900">
              Rules ({verse.detectedRuleIds.length})
            </h2>
            <span className="text-xs text-slate-400">Tap a rule to open guide</span>
          </div>

          {verse.detectedRuleIds.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Basic letter &amp; vowel reading.
            </div>
          ) : (
            <div className="divide-y divide-slate-900/[0.06] max-h-[420px] overflow-y-auto pr-1">
              {verse.detectedRuleIds.map((ruleId) => {
                const rule = ruleMap.get(ruleId);
                const mastered = masteredRuleSet.has(ruleId);

                return (
                  <div
                    key={ruleId}
                    className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenRule(ruleId)}
                      className="text-left group flex-1 min-w-0 cursor-pointer space-y-0.5"
                    >
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="text-sm font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors">
                          {rule?.title || formatRuleIdFallback(ruleId)}
                        </span>
                        {rule?.arabicTitle && (
                          <span dir="rtl" className="font-arabic text-base text-slate-500">
                            {rule.arabicTitle}
                          </span>
                        )}
                      </div>
                      {rule?.shortSummary && (
                        <p className="text-xs leading-relaxed text-slate-500 line-clamp-2">
                          {rule.shortSummary}
                        </p>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        toggleRuleMastered(ruleId);
                        if (!mastered) {
                          toast.success('Rule mastered', {
                            description: rule?.title || formatRuleIdFallback(ruleId),
                          });
                        }
                      }}
                      aria-pressed={mastered}
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        mastered
                          ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                          : 'apple-pill-btn text-slate-600'
                      }`}
                    >
                      <Check className="h-3 w-3" />
                      {mastered ? 'Mastered' : 'Mark'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* External Reference & Next Verse Footer (40px row) */}
      <section className="pt-2 flex flex-wrap items-center justify-between gap-3">
        <GlassButton
          asChild
          size="md"
          material="tinted"
          className="bg-white text-slate-800"
          icon={<ExternalLink />}
          iconPosition="start"
        >
          <a href={verse.alislamUrl} target="_blank" rel="noopener noreferrer">
            Alislam.org ({verse.alislamKey})
          </a>
        </GlassButton>

        <div className="flex items-center gap-2.5">
          <GlassButton
            size="md"
            material="tinted"
            className="bg-white text-slate-800"
            icon={<ArrowLeft />}
            iconPosition="start"
            disabled={!adjacent.prev}
            onClick={() => adjacent.prev && onOpenVerse(adjacent.prev.tier, adjacent.prev.alislamKey)}
          >
            Previous
          </GlassButton>

          <GlassButton
            size="md"
            material="tinted"
            className="bg-emerald-600 text-white"
            icon={<ArrowRight />}
            disabled={!adjacent.next}
            onClick={() => adjacent.next && onOpenVerse(adjacent.next.tier, adjacent.next.alislamKey)}
          >
            Next Verse
          </GlassButton>
        </div>
      </section>
    </div>
  );
}
