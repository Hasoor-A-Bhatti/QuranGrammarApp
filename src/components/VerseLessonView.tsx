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
import { AppleSoundWave, BlurText, MorphLoader, PlayPauseMorphButton } from './amicro';
import {
  GlassBadge,
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
  GlassCard,
  GlassSlideToConfirm,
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
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-12">
        <GlassCard
          material="tinted"
          blur={8}
          className="glass-card-surface rounded-[26px] p-12 flex flex-col items-center justify-center gap-4 text-white border border-white/22"
        >
          <MorphLoader size={42} />
          <p className="text-sm font-bold text-white/80">Loading verse...</p>
        </GlassCard>
      </div>
    );
  }

  if (error || !verse) {
    return (
      <div className="mx-auto max-w-xl px-4 sm:px-6 py-12">
        <div className="surface-card rounded-[24px] p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-white">
            Verse Unavailable
          </h1>
          <p className="text-sm text-white/75">{error || 'This verse could not be loaded.'}</p>
          <div className="flex justify-center">
            <GlassButton
              size="md"
              material="tinted"
              className="bg-[#7c3aed] !text-white"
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
    { key: 'reading', label: 'Reading & Harakat', value: verse.dimensions.reading, color: 'bg-[#7c3aed]' },
    { key: 'tajweed', label: 'Tajweed Articulation', value: verse.dimensions.tajweed, color: 'bg-[#7c3aed]' },
    { key: 'waqf', label: 'Waqf & Phrasing', value: verse.dimensions.waqf, color: 'bg-white' },
    { key: 'morphology', label: 'Morphology (Sarf)', value: verse.dimensions.morphology, color: 'bg-[#7c3aed]' },
    { key: 'syntax', label: 'Syntax (Nahw)', value: verse.dimensions.syntax, color: 'bg-[#7c3aed]' },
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

      {/* Lesson Progress Bar */}
      {lesson && lessonProgress && (
        <div className="space-y-1.5 px-0.5 pt-2">
          <div className="canvas-ink-muted flex items-center justify-between text-xs font-extrabold tabular-nums">
            <span>Lesson {lesson.lessonNumber}</span>
            <span className="canvas-ink">
              {lessonProgress.index} / {lessonProgress.total}
            </span>
          </div>
          <div className="duo-progress-track canvas-track h-3.5 w-full">
            <div
              className="duo-progress-fill bg-[#7c3aed]"
              style={{
                width: `${Math.max(6, Math.round((lessonProgress.index / lessonProgress.total) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Apple Liquid Glass Lesson Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          <GlassButton
            size="md"
            material="tinted"
            className="!px-3.5 glass-card-surface !text-white"
            icon={<ArrowLeft />}
            iconPosition="start"
            onClick={() => {
              triggerHaptic('selection');
              onBackToPath(verse.tier);
            }}
          >
            Tier {verse.tier}
          </GlassButton>

          <span className="rounded-full glass-card-surface border border-white/25 px-2.5 py-1 text-xs font-extrabold text-white tabular-nums shadow-[inset_0_1px_0_rgba(255,255,255,0.3)]">
            #{verse.uniqueRank ?? verse.rank}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <GlassButtonGroup
            size="md"
            material="tinted"
            className="glass-card-surface !text-white"
          >
            <GlassButtonGroupItem
              disabled={!adjacent.prev}
              onClick={() => {
                triggerHaptic('selection');
                if (adjacent.prev) onOpenVerse(adjacent.prev.tier, adjacent.prev.alislamKey);
              }}
              aria-label="Previous verse"
              reveal="Prev"
            >
              <ChevronLeft />
            </GlassButtonGroupItem>
            <GlassButtonGroupSeparator />
            <GlassButtonGroupItem
              disabled={!adjacent.next}
              onClick={() => {
                triggerHaptic('selection');
                if (adjacent.next) onOpenVerse(adjacent.next.tier, adjacent.next.alislamKey);
              }}
              aria-label="Next verse"
              reveal="Next"
            >
              <ChevronRight />
            </GlassButtonGroupItem>
          </GlassButtonGroup>

          <GlassButton
            size="md"
            material="tinted"
            className={
              isBookmarked
                ? '!px-3 sm:!px-3.5 bg-[#7c3aed] text-white'
                : '!px-3 sm:!px-3.5 glass-card-surface !text-white'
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
                ? '!px-3.5 sm:!px-4 bg-[#7c3aed] text-white'
                : '!px-3.5 sm:!px-4 glass-card-surface text-white'
            }
            icon={<CheckCircle2 />}
            iconPosition="start"
            aria-pressed={isCompleted}
            onClick={() => {
              triggerHaptic(!isCompleted ? 'success' : 'light');
              toggleVerseCompleted(verse);
              if (!isCompleted) {
                toast.success('Verse marked studied (+10 XP)', {
                  description: `${verse.surahName} ${verse.alislamKey}`,
                });
              }
            }}
          >
            {isCompleted ? 'Studied' : 'Mark Done'}
          </GlassButton>
        </div>
      </div>

      {/* Pure Apple WebGL2 Liquid Glass Verse Reading Sheet */}
      <GlassCard
        material="tinted"
        blur={9}
        className="glass-card-surface relative rounded-[28px] text-white border border-white/22"
      >
        <div className="overflow-hidden rounded-[inherit]">
        {/* Pure Translucent Glass Surah Header (Zero Gradients) */}
        <div className="relative overflow-hidden border-b border-white/15 bg-white/[0.04] px-5 sm:px-7 py-5 text-white">
          <GeometricPattern variant={tierTheme.patternVariant} color="#ffffff" opacity={0.09} />
          <span
            dir="rtl"
            lang="ar"
            aria-hidden="true"
            className="pointer-events-none select-none font-arabic text-7xl sm:text-8xl leading-none text-white/[0.08] absolute -right-2 -bottom-4"
          >
            {verse.surahArabicName}
          </span>
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <GlassBadge
                  speed={0.3}
                  className="!h-[24px] !w-[74px] !bg-[#7c3aed] text-white"
                >
                  {`Tier ${verse.tier}`}
                </GlassBadge>
                {lesson && (
                  <span className="text-xs font-semibold text-white/75 tabular-nums">
                    Lesson {lesson.lessonNumber}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-baseline gap-2.5 min-w-0">
                <h1 className="font-editorial text-xl sm:text-2xl font-extrabold tracking-tight text-white">
                  <BlurText key={verse.alislamKey} text={verse.surahName} />
                </h1>
                <span dir="rtl" lang="ar" className="font-arabic text-2xl text-white/90">
                  {verse.surahArabicName}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs font-extrabold text-white/80 tabular-nums shrink-0">
              <span className="rounded-xl bg-white/10 border border-white/20 px-2.5 py-0.5 text-white">
                {verse.alislamKey}
              </span>
              {verse.standardKey !== verse.alislamKey && (
                <span className="text-white/75">Std {verse.standardKey}</span>
              )}
            </div>
          </div>
        </div>

        <div className="p-4 sm:p-7 space-y-5 bg-white/[0.02]">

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
            {isAudioSyncActive && (
              <div className="flex justify-end">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-semibold border ${
                    syncState.isRepeatingPhrase
                      ? 'bg-white/10 text-white border-white/25'
                      : 'bg-white/10 text-white border-white/25'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isPlaying ? 'animate-pulse' : ''
                    } ${syncState.isRepeatingPhrase ? 'bg-[#7c3aed]' : 'bg-[#7c3aed]'}`}
                  />
                  {syncState.isRepeatingPhrase ? 'Repeating' : 'Following'}
                </span>
              </div>
            )}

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
            <div className="pt-4 border-t border-white/15 space-y-3">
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

                      let phraseCls = 'text-white/80 hover:bg-white/10';
                      if (isCurrentSpoken) {
                        phraseCls = syncState.isRepeatingPhrase
                          ? 'bg-[#7c3aed]/25 text-white font-semibold ring-1 ring-[#7c3aed]'
                          : 'bg-[#7c3aed]/25 text-white font-semibold ring-1 ring-[#7c3aed]';
                      } else if (isSelectedWord) {
                        phraseCls = 'bg-white/15 text-white font-semibold ring-1 ring-white/35';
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
                            isUpcomingSpoken && !isSelectedWord ? 'opacity-55' : 'opacity-100'
                          }`}
                        >
                          {phrase}
                        </button>
                      );
                    })}
                </div>
              )}

              {verse.translationEn && (
                <p className="text-[15px] leading-relaxed text-white/80">
                  {verse.translationEn}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Pure Obsidian Glass Audio Recitation Bar */}
        <div className="surface-vellum rounded-2xl p-3.5 sm:p-4 space-y-3">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 shrink-0">
              {audioLoading ? (
                <button
                  type="button"
                  disabled
                  aria-label="Loading recitation"
                  className="btn-3d btn-3d-purple bg-[#7c3aed] text-white h-11 w-11 !p-0"
                >
                  <Loader2 className="h-5 w-5 animate-spin" />
                </button>
              ) : (
                <PlayPauseMorphButton
                  isPlaying={isPlaying}
                  onClick={() => {
                    triggerHaptic('light');
                    void toggleAudio();
                  }}
                />
              )}

              <button
                type="button"
                onClick={replayAudio}
                aria-label="Replay verse"
                title="Replay verse"
                className="btn-3d btn-3d-dark h-11 w-11 !p-0"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            <div className="min-w-0 flex-1 px-1">
              <div className="flex items-center gap-2 text-xs font-extrabold text-white truncate">
                <Volume2 className="h-4 w-4 text-[#7c3aed] shrink-0" />
                <span className="truncate">Mishary Alafasy</span>
                {isPlaying && (
                  <AppleSoundWave active={isPlaying} colorClass="bg-[#7c3aed]" className="shrink-0" />
                )}
              </div>
              <div className="text-[11px] font-bold text-white/75 tabular-nums">
                {formatSeconds(currentTime)} / {formatSeconds(effectiveTotalSec)}
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                setPlaybackRate((r) => (r === 1 ? 0.75 : 1));
              }}
              title="Toggle slow speed for reading practice"
              className={`btn-3d h-11 px-3 text-xs shrink-0 ${
                playbackRate === 0.75 ? 'btn-3d-purple bg-[#7c3aed] text-white' : 'btn-3d-dark'
              }`}
            >
              <Gauge className="h-4 w-4" />
              {playbackRate === 0.75 ? '0.75×' : '1.0×'}
            </button>
          </div>

          <div className="px-0.5 [&>div]:!max-w-none">
            <RangeSlider
              size="sm"
              theme="dark"
              color="#7c3aed"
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
            <p className="text-xs font-bold text-white bg-white/10 border border-white/25 rounded-xl px-3 py-1.5">
              {audioError}
            </p>
          )}
        </div>
        </div>
        </div>
      </GlassCard>

      {/* WebGL2 Liquid Glass Word Breakdown Inspector */}
      {selectedWord && (
        <GlassCard
          material="tinted"
          blur={8}
          className="glass-card-surface rounded-[26px] p-5 sm:p-6 space-y-4 text-white border border-white/22"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-white/15">
            <h2 className="text-base font-bold text-white">
              Word {selectedWord.index + 1}{' '}
              <span className="text-white/75 font-medium">of {analyzedWords.length}</span>
            </h2>

            {/* Unified 32px Control Row */}
            <div className="flex flex-wrap items-center gap-2.5">
              <Switch
                size="sm"
                theme="dark"
                color="#7c3aed"
                checked={autoFollowInspector}
                onChange={setAutoFollowInspector}
                label="Auto-Follow"
              />

              {selectedWord.spokenWordIndex !== null && (
                <GlassButton
                  size="sm"
                  material="tinted"
                  className="bg-[#7c3aed] !text-white"
                  icon={<Volume2 />}
                  iconPosition="start"
                  onClick={() => void seekAndPlayWord(selectedWord, true)}
                >
                  Play Word
                </GlassButton>
              )}

              <GlassButtonGroup
                size="sm"
                material="tinted"
                className="glass-card-surface !text-white"
              >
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
                      <span className="text-lg font-bold text-white">
                        {verse.wordTranslations[selectedWord.spokenWordIndex - 1]}
                      </span>
                    )}
                    {verse.wordTransliterations?.[selectedWord.spokenWordIndex - 1] && (
                      <span className="rounded-full bg-[#7c3aed] px-2.5 py-0.5 text-xs font-semibold text-white">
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
              className="font-arabic text-4xl leading-[2.2] text-white self-end sm:self-center px-2"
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
                      ? 'bg-[#7c3aed]/18 ring-[#7c3aed]/45'
                      : cluster.isHamzatWasl
                        ? 'bg-[#7c3aed]/18 ring-[#7c3aed]/45'
                        : 'surface-vellum ring-white/15'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-semibold text-white/70 tabular-nums">
                      {idx + 1}
                    </span>
                    <span
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-3xl leading-[1.9] text-white px-1"
                    >
                      {cluster.cluster}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="text-xs font-semibold text-white truncate">
                      {alphabetEntry?.name || cluster.baseName}
                    </div>
                    <div className="text-[11px] text-white/75">
                      {alphabetEntry?.transliteration || cluster.transliteration || '—'}
                    </div>

                    {cluster.diacritics.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {cluster.diacritics.map((d, dIdx) => (
                          <span
                            key={`${dIdx}-${d.name}`}
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold border ${
                              d.kind === 'shaddah' ||
                              d.kind === 'madd' ||
                              d.kind === 'tanwin' ||
                              d.kind === 'waqf'
                                ? 'bg-[#7c3aed] text-white border-white/20'
                                : 'bg-white/10 text-white/80 border-white/20'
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
        </GlassCard>
      )}

      {/* Lesson Context Card */}
      {lesson && (
        <section className="surface-card rounded-[24px] p-5 sm:p-6 space-y-3.5">
          <div className="pb-3 border-b border-white/15 space-y-0.5">
            <div className="flex flex-wrap items-baseline gap-2">
              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                <BookOpen className="h-4 w-4 text-[#7c3aed]" />
                Lesson {lesson.lessonNumber}: {lesson.title}
              </span>
              <span dir="rtl" lang="ar" className="font-arabic text-base text-white/75">
                {lesson.arabicTitle}
              </span>
            </div>
            <p className="text-xs text-white/80 leading-relaxed">{lesson.objective}</p>
          </div>

          {lesson.patterns.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              {lesson.patterns.map((pat) => (
                <span
                  key={pat}
                  dir="rtl"
                  className="rounded-lg bg-white/10 px-2.5 py-1 font-arabic text-sm text-white border border-white/20"
                >
                  {pat}
                </span>
              ))}
            </div>
          )}

          <ul className="space-y-1 text-xs sm:text-[13px] text-white/85 list-disc pl-4 marker:text-[#7c3aed]">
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
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/15">
            <h2 className="text-base font-bold text-white">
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
                <div key={dim.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-white/85">{dim.label}</span>
                    <span className="text-white/75 tabular-nums">{dim.value.toFixed(0)}</span>
                  </div>
                  <div className="duo-progress-track h-2 w-full">
                    <div
                      className={`duo-progress-fill ${dim.color}`}
                      style={{ width: `${clamped}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/15 text-xs text-white/75 tabular-nums">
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
          <div className="pb-3 border-b border-white/15">
            <h2 className="text-base font-bold text-white">
              Rules ({verse.detectedRuleIds.length})
            </h2>
          </div>

          {verse.detectedRuleIds.length === 0 ? (
            <div className="py-8 text-center text-sm text-white/75">
              Basic letter &amp; vowel reading.
            </div>
          ) : (
            <div className="divide-y divide-white/12 max-h-[420px] overflow-y-auto pr-1">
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
                        <span className="text-sm font-semibold text-white group-hover:underline decoration-[#7c3aed] decoration-2 underline-offset-4 transition-colors">
                          {rule?.title || formatRuleIdFallback(ruleId)}
                        </span>
                        {rule?.arabicTitle && (
                          <span dir="rtl" className="font-arabic text-base text-white/75">
                            {rule.arabicTitle}
                          </span>
                        )}
                      </div>
                      {rule?.shortSummary && (
                        <p className="text-xs leading-relaxed text-white/75 line-clamp-2">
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
                          ? 'bg-[#7c3aed] text-white shadow-[0_4px_14px_rgba(124,58,237,0.45)]'
                          : 'apple-pill-btn text-white/80 hover:text-white'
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

      {/* WebGL2 Liquid Glass Slide-to-Confirm Verse Completion */}
      {!isCompleted && (
        <section className="rounded-[28px] glass-card-surface backdrop-blur-2xl border border-white/22 p-3.5 sm:p-4 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.34),0_20px_48px_-16px_rgba(5,8,22,0.38)]">
          <GlassSlideToConfirm
            size="md"
            fillClassName="bg-[#7c3aed] text-white"
            pendingLabel="Saving"
            successLabel="Studied +10 XP"
            hint
            shimmer
            onConfirm={() => {
              triggerHaptic('success');
              toggleVerseCompleted(verse);
              toast.success('Verse marked studied (+10 XP)', {
                description: `${verse.surahName} ${verse.alislamKey}`,
              });
            }}
          >
            Slide to complete verse (+10 XP)
          </GlassSlideToConfirm>
        </section>
      )}

      {/* Next Verse & External Reference Footer */}
      <section className="pt-2 flex flex-wrap items-center justify-between gap-3">
        <a
          href={verse.alislamUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-3d btn-3d-dark px-4 py-2.5 text-xs"
        >
          <ExternalLink className="h-4 w-4" />
          Alislam.org ({verse.alislamKey})
        </a>

        <div className="flex items-center gap-2.5">
          <GlassButton
            size="md"
            material="tinted"
            className="glass-card-surface !text-white"
            icon={<ArrowLeft />}
            iconPosition="start"
            disabled={!adjacent.prev}
            onClick={() => {
              triggerHaptic('selection');
              if (adjacent.prev) onOpenVerse(adjacent.prev.tier, adjacent.prev.alislamKey);
            }}
          >
            Previous
          </GlassButton>

          <GlassButton
            size="md"
            material="tinted"
            className="bg-[#7c3aed] text-white"
            icon={<ArrowRight />}
            disabled={!adjacent.next}
            onClick={() => {
              triggerHaptic('medium');
              if (adjacent.next) onOpenVerse(adjacent.next.tier, adjacent.next.alislamKey);
            }}
          >
            Next Verse
          </GlassButton>
        </div>
      </section>
    </div>
  );
}
