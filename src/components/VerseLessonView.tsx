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
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
        <p className="text-sm font-medium text-slate-700">Loading verse...</p>
      </div>
    );
  }

  if (error || !verse) {
    return (
      <div className="mx-auto max-w-xl px-4 sm:px-6 py-12">
        <div className="glass-card rounded-[26px] p-8 text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">
            Verse Unavailable
          </h1>
          <p className="text-sm text-slate-500">{error || 'This verse could not be loaded.'}</p>
          <button
            type="button"
            onClick={() => onBackToPath(tier)}
            className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Path
          </button>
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
    <div className="mx-auto max-w-4xl px-4 sm:px-7 lg:px-10 py-7 sm:py-9 space-y-7">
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

      {/* Breadcrumb & Stepper */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onBackToPath(verse.tier)}
            className="glass-control inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            T{verse.tier}
          </button>

          <span className={`rounded-full px-3 py-1 text-xs font-bold tabular-nums ${tierTheme.badge}`}>
            #{showRepeatedBismillah ? verse.rank : verse.uniqueRank ?? verse.rank}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!adjacent.prev}
            onClick={() => adjacent.prev && onOpenVerse(adjacent.prev.tier, adjacent.prev.alislamKey)}
            className="glass-control inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Prev</span>
          </button>
          <button
            type="button"
            disabled={!adjacent.next}
            onClick={() => adjacent.next && onOpenVerse(adjacent.next.tier, adjacent.next.alislamKey)}
            className="glass-control inline-flex items-center gap-1 rounded-full px-3.5 py-2 text-xs font-semibold text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Primary Verse Reading Card */}
      <section className={`glass-card ${tierTheme.cardTint} rounded-[28px] p-5 sm:p-7 space-y-5`}>
        {/* Surah Header & Study Controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-900/[0.06]">
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {verse.surah}. {verse.surahName}
              </h1>
              <span dir="rtl" lang="ar" className="font-arabic text-xl text-emerald-700">
                {verse.surahArabicName}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500 tabular-nums">
              <span>Alislam {verse.alislamKey}</span>
              {verse.standardKey !== verse.alislamKey && (
                <>
                  <span>·</span>
                  <span>Standard {verse.standardKey}</span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleVerseBookmarked(verse)}
              aria-pressed={isBookmarked}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                isBookmarked
                  ? 'bg-amber-500/15 text-amber-800 ring-1 ring-amber-500/35'
                  : 'glass-control text-slate-700'
              }`}
            >
              <Bookmark className={`h-3.5 w-3.5 ${isBookmarked ? 'fill-amber-500 text-amber-500' : ''}`} />
              {isBookmarked ? 'Saved' : 'Save'}
            </button>

            <button
              type="button"
              onClick={() => toggleVerseCompleted(verse)}
              aria-pressed={isCompleted}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                isCompleted
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              {isCompleted ? 'Studied' : 'Mark Studied'}
            </button>
          </div>
        </div>

        {/* Display Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="glass-pill inline-flex items-center rounded-full p-0.5">
            {HIGHLIGHT_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setHighlightMode(m.id)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                  highlightMode === m.id
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <div className="glass-pill inline-flex items-center rounded-full p-0.5">
            {FONT_SCALES.map((scale) => (
              <button
                key={scale}
                type="button"
                onClick={() => setArabicFontScale(scale)}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                  arabicFontScale === scale
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {scale}
              </button>
            ))}
          </div>
        </div>

        {/* Unified Arabic + Synced English Reading Surface */}
        <div className="glass-vellum rounded-[24px] p-5 sm:p-7 space-y-5">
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

        {/* Integrated Recitation Audio Bar */}
        <div className="glass-panel rounded-2xl p-3.5 sm:p-4 space-y-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleAudio}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/25 hover:from-emerald-600 hover:to-teal-700 active:scale-95 transition cursor-pointer"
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
              className="glass-control flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-700 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Volume2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  Mishary Rashid Alafasy
                  {isPlaying && (
                    <span className="inline-flex items-end gap-0.5 h-3 ml-1" aria-hidden="true">
                      <span className="w-0.5 bg-emerald-600 rounded-full eq-bar-1" />
                      <span className="w-0.5 bg-emerald-600 rounded-full eq-bar-2" />
                      <span className="w-0.5 bg-emerald-600 rounded-full eq-bar-3" />
                    </span>
                  )}
                </span>
                <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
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
                className="audio-slider w-full h-1.5 rounded-full bg-slate-900/12"
              />
            </div>

            <button
              type="button"
              onClick={() => setPlaybackRate((r) => (r === 1 ? 0.75 : 1))}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold transition cursor-pointer shrink-0 ${
                playbackRate === 0.75
                  ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                  : 'glass-control text-slate-700'
              }`}
              title="Toggle slow speed for reading practice"
            >
              <Gauge className="h-3.5 w-3.5" />
              {playbackRate === 0.75 ? '0.75× Slow' : '1.0×'}
            </button>
          </div>

          {audioError && (
            <p className="text-xs font-medium text-rose-700 bg-rose-50/90 rounded-xl px-3 py-1.5">
              {audioError}
            </p>
          )}
        </div>
      </section>

      {/* Word Breakdown */}
      {selectedWord && (
        <section className="glass-card rounded-[28px] p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-900/[0.06]">
            <h2 className="text-base font-bold text-slate-900">
              Word {selectedWord.index + 1}{' '}
              <span className="text-slate-400 font-medium">of {analyzedWords.length}</span>
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoFollowInspector((v) => !v)}
                aria-pressed={autoFollowInspector}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  autoFollowInspector
                    ? 'bg-emerald-500/12 text-emerald-800 ring-1 ring-emerald-500/25'
                    : 'glass-control text-slate-600'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    autoFollowInspector ? 'bg-emerald-500' : 'bg-slate-400'
                  }`}
                />
                Auto-Follow
              </button>

              {selectedWord.spokenWordIndex !== null && (
                <button
                  type="button"
                  onClick={() => void seekAndPlayWord(selectedWord, true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 active:scale-95 transition cursor-pointer"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Play Word
                </button>
              )}

              <button
                type="button"
                disabled={selectedWord.index <= 0}
                onClick={() => setSelectedWordIndex((i) => Math.max(0, i - 1))}
                className="glass-control inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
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
                className="glass-control inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-40 cursor-pointer"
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
                        : 'glass-vellum ring-slate-900/[0.06]'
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

      {/* Complexity Breakdown + Active Rules */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-5 glass-card rounded-[28px] p-5 sm:p-6 space-y-5">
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
        <div className="lg:col-span-7 glass-card rounded-[28px] p-5 sm:p-6 space-y-4">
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
                      onClick={() => toggleRuleMastered(ruleId)}
                      aria-pressed={mastered}
                      className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                        mastered
                          ? 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/20'
                          : 'bg-slate-900/[0.06] text-slate-600 hover:bg-slate-900/[0.11]'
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

      {/* External Reference & Next Verse Footer */}
      <section className="glass-panel rounded-[26px] p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <a
          href={verse.alislamUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="glass-control inline-flex items-center justify-center gap-2 rounded-full px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 hover:text-emerald-700 transition"
        >
          <ExternalLink className="h-4 w-4 text-emerald-600" />
          Alislam.org ({verse.alislamKey})
        </a>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={!adjacent.prev}
            onClick={() => adjacent.prev && onOpenVerse(adjacent.prev.tier, adjacent.prev.alislamKey)}
            className="flex-1 sm:flex-initial glass-control inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous
          </button>

          <button
            type="button"
            disabled={!adjacent.next}
            onClick={() => adjacent.next && onOpenVerse(adjacent.next.tier, adjacent.next.alislamKey)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md shadow-emerald-600/25 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
          >
            Next Verse
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
