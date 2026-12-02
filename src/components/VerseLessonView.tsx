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
  Languages,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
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
  const [showWordMeanings, setShowWordMeanings] = useState(true);

  // Load target verse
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

  // Load adjacent previous/next easiest verses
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

  // Reset audio cleanly whenever verse changes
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

  // Keep playbackRate synced to audio element
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Smooth 60fps audio clock sync while playing for crisp word-by-word highlighting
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

  // Auto-follow active spoken word in the Word-by-Word Inspector while playing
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
      // If recitation is playing, tapping any word jumps right to that word!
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
      <div className="mx-auto max-w-5xl px-4 sm:px-6 py-16 flex flex-col items-center justify-center gap-3 text-slate-500">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
        <p className="text-sm font-semibold">Preparing interactive verse studio...</p>
      </div>
    );
  }

  if (error || !verse) {
    return (
      <div className="mx-auto max-w-xl px-4 sm:px-6 py-12">
        <div className="glass-card rounded-3xl p-8 text-center space-y-4">
          <h1 className="text-lg font-extrabold text-slate-900">Verse Lesson Unavailable</h1>
          <p className="text-sm text-slate-500">{error || 'This verse could not be loaded.'}</p>
          <button
            type="button"
            onClick={() => onBackToPath(tier)}
            className="inline-flex items-center gap-2 rounded-2xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Learning Path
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

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6">
      {/* Hidden HTML5 Audio Element */}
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

      {/* Top Navigation & Breadcrumb Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onBackToPath(verse.tier)}
            className="glass-control inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold text-slate-800 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Tier {verse.tier} Path
          </button>

          <span className={`rounded-full px-3 py-1 text-xs font-extrabold ${tierTheme.badge}`}>
            Rank #{showRepeatedBismillah ? verse.rank : verse.uniqueRank ?? verse.rank}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!adjacent.prev}
            onClick={() => adjacent.prev && onOpenVerse(adjacent.prev.tier, adjacent.prev.alislamKey)}
            className="glass-control inline-flex items-center gap-1 rounded-2xl px-3 py-2 text-xs font-bold text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" />
            <span className="hidden sm:inline">Prev</span>
          </button>
          <button
            type="button"
            disabled={!adjacent.next}
            onClick={() => adjacent.next && onOpenVerse(adjacent.next.tier, adjacent.next.alislamKey)}
            className="glass-control inline-flex items-center gap-1 rounded-2xl px-3 py-2 text-xs font-bold text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <span className="hidden sm:inline">Next Easiest</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Interactive Verse Studio Card */}
      <section className="glass-card rounded-3xl p-5 sm:p-7 space-y-5 relative overflow-hidden">
        {/* Surah Header + Actions */}
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-900/[0.07]">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                Surah {verse.surah}. {verse.surahName}
              </h1>
              <span dir="rtl" lang="ar" className="font-arabic text-xl font-bold text-emerald-800">
                {verse.surahArabicName}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
              <span className="rounded-lg bg-slate-900 text-white px-2 py-0.5 font-bold tabular-nums">
                Alislam {verse.alislamKey}
              </span>
              {verse.standardKey !== verse.alislamKey && (
                <span className="rounded-lg bg-slate-900/[0.06] px-2 py-0.5 text-slate-600 tabular-nums">
                  Standard {verse.standardKey}
                </span>
              )}
              <span>•</span>
              <span>Complexity {verse.complexityScore.toFixed(1)} / 100</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => toggleVerseBookmarked(verse)}
              aria-pressed={isBookmarked}
              className={`inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold transition cursor-pointer ${
                isBookmarked
                  ? 'bg-amber-500/15 text-amber-900 ring-1 ring-amber-500/35'
                  : 'glass-control text-slate-700'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-amber-500 text-amber-600' : ''}`} />
              {isBookmarked ? 'Bookmarked' : 'Bookmark'}
            </button>

            <button
              type="button"
              onClick={() => toggleVerseCompleted(verse)}
              aria-pressed={isCompleted}
              className={`inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold transition cursor-pointer ${
                isCompleted
                  ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25'
                  : 'bg-slate-900 text-white hover:bg-slate-800 shadow-sm'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              {isCompleted ? 'Studied ✓' : 'Mark as Studied'}
            </button>
          </div>
        </div>

        {/* Display Controls: Font Size + Highlight Mode */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Highlight Mode */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
              Highlight:
            </span>
            <div className="glass-pill inline-flex items-center rounded-xl p-0.5">
              {HIGHLIGHT_MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setHighlightMode(m.id)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
                    highlightMode === m.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Word Meanings Interlinear Toggle + Font Scale */}
          <div className="flex flex-wrap items-center gap-2.5">
            {verse.wordTranslations && verse.wordTranslations.length > 0 && (
              <button
                type="button"
                onClick={() => setShowWordMeanings((v) => !v)}
                aria-pressed={showWordMeanings}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  showWordMeanings
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'glass-control text-slate-700'
                }`}
                title="Show English meaning directly beneath each Arabic word"
              >
                <Languages className="h-3.5 w-3.5" />
                {showWordMeanings ? 'Word-by-Word ON' : 'Flowing Script'}
              </button>
            )}

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mr-1">
                Script Size:
              </span>
              <div className="glass-pill inline-flex items-center rounded-xl p-0.5">
                {FONT_SCALES.map((scale) => (
                  <button
                    key={scale}
                    type="button"
                    onClick={() => setArabicFontScale(scale)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition cursor-pointer ${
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
          </div>
        </div>

        {/* Interactive Clickable Uthmani Arabic Canvas */}
        <div className="rounded-3xl bg-white/80 p-5 sm:p-7 ring-1 ring-slate-900/[0.07] shadow-inner">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-400">
            <span>
              {isPlaying
                ? 'Live word sync active — tap any word to jump recitation & inspect'
                : 'Tap any Arabic word below to inspect its meaning, letters & harakat'}
            </span>
            <div className="flex items-center gap-2">
              {isAudioSyncActive && (
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${
                    syncState.isRepeatingPhrase
                      ? 'bg-amber-500/15 text-amber-800 ring-1 ring-amber-500/35'
                      : 'bg-emerald-500/15 text-emerald-800 ring-1 ring-emerald-500/35'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isPlaying ? 'animate-pulse' : ''
                    } ${syncState.isRepeatingPhrase ? 'bg-amber-500' : 'bg-emerald-500'}`}
                  />
                  {syncState.isRepeatingPhrase ? 'Repeating Phrase' : 'Live Word Sync'}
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
            wordTranslations={verse.wordTranslations}
            wordTransliterations={verse.wordTransliterations}
            showInterlinear={showWordMeanings}
            activeSpokenWordIdx={syncState.activeSpokenWordIdx}
            isAudioSyncActive={isAudioSyncActive}
            isAudioPlaying={isPlaying}
            isRepeatingPhrase={syncState.isRepeatingPhrase}
            showLegend
            align="right"
          />
        </div>

        {/* Synchronized English Translation Panel */}
        {(verse.translationEn || (verse.wordTranslations && verse.wordTranslations.length > 0)) && (
          <div className="rounded-3xl bg-white/75 p-4 sm:p-5 ring-1 ring-slate-900/[0.07] space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                <Languages className="h-3.5 w-3.5" />
                Synced English Translation
              </div>
              {syncState.activeSpokenWordIdx !== null &&
                syncState.activeSpokenWordIdx >= 1 &&
                verse.wordTranslations?.[syncState.activeSpokenWordIdx - 1] && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-extrabold text-emerald-900 ring-1 ring-emerald-500/35">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    {verse.wordTranslations[syncState.activeSpokenWordIdx - 1]}
                  </span>
                )}
            </div>

            {/* Live Word-by-Word English Phrase Flow (LTR, synced 1-to-1 with Arabic audio) */}
            {verse.wordTranslations && verse.wordTranslations.length > 0 && (
              <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-1.5 leading-relaxed">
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

                    let phraseCls = 'text-slate-800 hover:bg-slate-900/[0.06]';
                    if (isCurrentSpoken) {
                      phraseCls = syncState.isRepeatingPhrase
                        ? 'bg-amber-500/22 text-amber-950 font-extrabold ring-1 ring-amber-500/60 shadow-xs scale-[1.03]'
                        : 'bg-emerald-500/22 text-emerald-950 font-extrabold ring-1 ring-emerald-500/60 shadow-xs scale-[1.03]';
                    } else if (isSelectedWord) {
                      phraseCls = isAudioSyncActive
                        ? 'bg-white text-slate-900 font-bold ring-1 ring-slate-900/25'
                        : 'bg-emerald-500/14 text-emerald-950 font-bold ring-1 ring-emerald-500/40';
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
                          isUpcomingSpoken && !isSelectedWord ? 'opacity-45' : 'opacity-100'
                        }`}
                      >
                        {phrase}
                      </button>
                    );
                  })}
              </div>
            )}

            {/* Full Fluent Verse Translation */}
            {verse.translationEn && (
              <div className="pt-2.5 border-t border-slate-900/[0.06] space-y-1">
                <p className="text-sm sm:text-[15px] leading-relaxed font-medium text-slate-700">
                  &ldquo;{verse.translationEn}&rdquo;
                </p>
                <p className="text-[11px] font-semibold text-slate-400">
                  Full Verse Meaning • Saheeh International &amp; Word-by-Word Gloss
                </p>
              </div>
            )}
          </div>
        )}

        {/* Recitation Audio Practice Bar */}
        <div className="rounded-2xl bg-white/75 p-3.5 sm:p-4 ring-1 ring-slate-900/[0.08] space-y-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={toggleAudio}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-600 text-white shadow-md shadow-emerald-600/25 hover:from-emerald-700 hover:to-teal-700 active:scale-95 transition cursor-pointer"
              aria-label={isPlaying ? 'Pause recitation' : 'Play verse recitation'}
            >
              {audioLoading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : isPlaying ? (
                <Pause className="h-5 w-5" />
              ) : (
                <Play className="h-5 w-5 ml-0.5" />
              )}
            </button>

            <button
              type="button"
              onClick={replayAudio}
              aria-label="Replay verse"
              title="Replay verse"
              className="glass-control flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-700 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                <span className="inline-flex items-center gap-1.5 truncate">
                  <Volume2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                  Recitation — Mishary Rashid Alafasy
                  {isPlaying && (
                    <span className="inline-flex items-end gap-0.5 h-3 ml-1" aria-hidden="true">
                      <span className="w-0.5 bg-emerald-600 rounded-full eq-bar-1" />
                      <span className="w-0.5 bg-emerald-600 rounded-full eq-bar-2" />
                      <span className="w-0.5 bg-emerald-600 rounded-full eq-bar-3" />
                    </span>
                  )}
                </span>
                <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                  {formatSeconds(currentTime)} /{' '}
                  {formatSeconds(
                    duration > 0 ? duration : verse.audioDurationMs ? verse.audioDurationMs / 1000 : 0
                  )}
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={
                  duration > 0 ? duration : verse.audioDurationMs ? verse.audioDurationMs / 1000 : 1
                }
                step={0.05}
                value={Math.min(
                  currentTime,
                  duration > 0 ? duration : verse.audioDurationMs ? verse.audioDurationMs / 1000 : 1
                )}
                onChange={(e) => {
                  const nextTime = Number(e.target.value);
                  if (audioRef.current) audioRef.current.currentTime = nextTime;
                  setCurrentTime(nextTime);
                }}
                aria-label="Seek recitation audio"
                className="audio-slider w-full h-2 rounded-full bg-slate-900/10"
              />
            </div>

            {/* Slow Reading Speed Toggle */}
            <button
              type="button"
              onClick={() => setPlaybackRate((r) => (r === 1 ? 0.75 : 1))}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold transition cursor-pointer shrink-0 ${
                playbackRate === 0.75
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'glass-control text-slate-700'
              }`}
              title="Toggle slow speed for reading practice"
            >
              <Gauge className="h-3.5 w-3.5" />
              {playbackRate === 0.75 ? '0.75x Slow' : '1.0x Normal'}
            </button>
          </div>

          {audioError && (
            <p className="text-xs font-semibold text-rose-700 bg-rose-50 rounded-xl px-3 py-1.5">
              {audioError}
            </p>
          )}
        </div>
      </section>

      {/* Word-by-Word Letter & Diacritic Inspector */}
      {selectedWord && (
        <section className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <Sparkles className="h-3.5 w-3.5" />
                Word-by-Word Inspector
              </div>
              <h2 className="mt-0.5 text-lg font-extrabold text-slate-900">
                Word {selectedWord.index + 1} of {analyzedWords.length}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoFollowInspector((v) => !v)}
                aria-pressed={autoFollowInspector}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  autoFollowInspector
                    ? 'bg-emerald-500/15 text-emerald-800 ring-1 ring-emerald-500/35'
                    : 'glass-control text-slate-600'
                }`}
                title="Automatically follow the currently recited word in the inspector"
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
                  className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 active:scale-95 transition cursor-pointer"
                  title="Jump recitation directly to this word"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Play Word
                </button>
              )}

              <button
                type="button"
                disabled={selectedWord.index <= 0}
                onClick={() => setSelectedWordIndex((i) => Math.max(0, i - 1))}
                className="glass-control inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev Word
              </button>
              <button
                type="button"
                disabled={selectedWord.index >= analyzedWords.length - 1}
                onClick={() =>
                  setSelectedWordIndex((i) => Math.min(analyzedWords.length - 1, i + 1))
                }
                className="glass-control inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 disabled:opacity-40 cursor-pointer"
              >
                Next Word
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Selected Word Spotlight Header */}
          <div className="rounded-2xl bg-white/80 p-4 ring-1 ring-slate-900/[0.07] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-2">
              {selectedWord.spokenWordIndex !== null &&
                (verse.wordTranslations?.[selectedWord.spokenWordIndex - 1] ||
                  verse.wordTransliterations?.[selectedWord.spokenWordIndex - 1]) && (
                  <div className="flex flex-wrap items-baseline gap-2">
                    {verse.wordTranslations?.[selectedWord.spokenWordIndex - 1] && (
                      <span className="text-base sm:text-lg font-extrabold text-slate-900">
                        &ldquo;{verse.wordTranslations[selectedWord.spokenWordIndex - 1]}&rdquo;
                      </span>
                    )}
                    {verse.wordTransliterations?.[selectedWord.spokenWordIndex - 1] && (
                      <span className="rounded-lg bg-emerald-500/12 px-2 py-0.5 text-xs font-bold italic text-emerald-800">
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
                      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${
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
                  <span className="rounded-full bg-slate-900/[0.06] px-3 py-1 text-xs font-semibold text-slate-600">
                    Core Arabic letters &amp; basic harakat
                  </span>
                )}
              </div>
            </div>

            <div
              dir="rtl"
              lang="ar"
              className="font-arabic text-4xl leading-[2.2] text-slate-900 self-end sm:self-center px-2"
            >
              {selectedWord.text}
            </div>
          </div>

          {/* RTL Letter-by-Letter Grapheme Cards */}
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
                      ? 'bg-sky-50/85 ring-sky-500/30'
                      : cluster.isHamzatWasl
                        ? 'bg-teal-50/80 ring-teal-500/30'
                        : 'bg-white/75 ring-slate-900/[0.07]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-bold text-slate-400 tabular-nums">
                      #{idx + 1}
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
                    <div className="text-xs font-extrabold text-slate-900 truncate">
                      {alphabetEntry?.name || cluster.baseName}
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span>{alphabetEntry?.transliteration || cluster.transliteration || '—'}</span>
                      <span dir="rtl" className="font-arabic text-xs text-slate-600">
                        {alphabetEntry?.arabicName || cluster.baseArabicName}
                      </span>
                    </div>

                    {cluster.diacritics.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-1">
                        {cluster.diacritics.map((d, dIdx) => (
                          <span
                            key={`${dIdx}-${d.name}`}
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                              d.kind === 'shaddah'
                                ? 'bg-rose-500/12 text-rose-800'
                                : d.kind === 'madd'
                                  ? 'bg-violet-500/12 text-violet-800'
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

                    {alphabetEntry?.makhraj && (
                      <div className="pt-0.5 text-[10px] text-slate-400 truncate" title={alphabetEntry.makhraj}>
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

      {/* Complexity Breakdown + Rules in This Verse Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* 5-Dimension Complexity Breakdown */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Linguistic Profile
              </div>
              <h2 className="mt-0.5 text-lg font-extrabold text-slate-900">
                5-Dimension Complexity
              </h2>
            </div>
            <div className={`rounded-2xl px-3 py-1.5 text-center ${tierTheme.badge}`}>
              <div className="text-lg font-extrabold leading-none tabular-nums">
                {verse.complexityScore.toFixed(1)}
              </div>
              <div className="text-[10px] font-bold uppercase tracking-wider mt-0.5">
                Tier {verse.tier}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {dimensionRows.map((dim) => {
              const clamped = Math.max(0, Math.min(100, dim.value));
              return (
                <div key={dim.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-700">{dim.label}</span>
                    <span className="text-slate-500 tabular-nums">{dim.value.toFixed(1)}</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/[0.08]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${dim.color}`}
                      style={{ width: `${clamped}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Verse Metrics Pills */}
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-900/[0.07]">
            <div className="rounded-xl bg-white/75 p-2.5 text-center ring-1 ring-slate-900/[0.06]">
              <div className="text-base font-extrabold text-slate-900 tabular-nums">
                {verse.metrics.wordCount}
              </div>
              <div className="text-[10px] font-bold uppercase text-slate-500">Words</div>
            </div>
            <div className="rounded-xl bg-white/75 p-2.5 text-center ring-1 ring-slate-900/[0.06]">
              <div className="text-base font-extrabold text-slate-900 tabular-nums">
                {verse.metrics.letterCount}
              </div>
              <div className="text-[10px] font-bold uppercase text-slate-500">Letters</div>
            </div>
            <div className="rounded-xl bg-white/75 p-2.5 text-center ring-1 ring-slate-900/[0.06]">
              <div className="text-base font-extrabold text-slate-900 tabular-nums">
                {verse.metrics.diacriticCount}
              </div>
              <div className="text-[10px] font-bold uppercase text-slate-500">Diacritics</div>
            </div>
            <div className="rounded-xl bg-white/75 p-2.5 text-center ring-1 ring-slate-900/[0.06]">
              <div className="text-base font-extrabold text-slate-900 tabular-nums">
                {verse.metrics.avgWordLength.toFixed(1)}
              </div>
              <div className="text-[10px] font-bold uppercase text-slate-500">Avg Word</div>
            </div>
            <div className="rounded-xl bg-white/75 p-2.5 text-center ring-1 ring-slate-900/[0.06]">
              <div className="text-base font-extrabold text-slate-900 tabular-nums">
                {verse.metrics.pauseMarkCount}
              </div>
              <div className="text-[10px] font-bold uppercase text-slate-500">Waqf Signs</div>
            </div>
            <div className="rounded-xl bg-white/75 p-2.5 text-center ring-1 ring-slate-900/[0.06]">
              <div className="text-base font-extrabold text-slate-900 tabular-nums">
                {verse.metrics.ruleCount}
              </div>
              <div className="text-[10px] font-bold uppercase text-slate-500">Rules</div>
            </div>
          </div>
        </div>

        {/* Interactive Rules in This Verse */}
        <div className="lg:col-span-7 glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <BookOpen className="h-3.5 w-3.5" />
                Detected Grammar &amp; Reading Rules
              </div>
              <h2 className="mt-0.5 text-lg font-extrabold text-slate-900">
                Rules Active in This Verse ({verse.detectedRuleIds.length})
              </h2>
            </div>
          </div>

          {verse.detectedRuleIds.length === 0 ? (
            <div className="rounded-2xl bg-white/70 p-6 text-center text-sm text-slate-500 ring-1 ring-slate-900/[0.06]">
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
                    className="rounded-2xl bg-white/80 p-3.5 ring-1 ring-slate-900/[0.07] space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenRule(ruleId)}
                        className="text-left group flex-1 min-w-0 cursor-pointer"
                      >
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${rTheme.badge}`}>
                            {rule?.category || ruleId.split('_')[0]}
                          </span>
                          {rule?.symbol && (
                            <span
                              dir="rtl"
                              className="rounded-md bg-slate-900/[0.06] px-1.5 py-0.5 font-arabic text-sm text-slate-800"
                            >
                              {rule.symbol}
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-baseline gap-2">
                          <span className="text-sm font-extrabold text-slate-900 group-hover:text-emerald-700 transition-colors">
                            {rule?.title || formatRuleIdFallback(ruleId)}
                          </span>
                          {rule?.arabicTitle && (
                            <span dir="rtl" className="font-arabic text-base text-slate-600">
                              {rule.arabicTitle}
                            </span>
                          )}
                        </div>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleRuleMastered(ruleId)}
                        aria-pressed={mastered}
                        className={`shrink-0 inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold transition cursor-pointer ${
                          mastered
                            ? 'bg-emerald-600 text-white shadow-xs'
                            : 'bg-slate-900/[0.06] text-slate-600 hover:bg-slate-900/[0.11]'
                        }`}
                      >
                        <Check className="h-3 w-3" />
                        {mastered ? 'Mastered' : 'Mark'}
                      </button>
                    </div>

                    {rule?.shortSummary && (
                      <p className="text-xs leading-relaxed text-slate-600">
                        {rule.shortSummary}
                      </p>
                    )}

                    <div className="flex items-center justify-between pt-0.5">
                      {rule?.howToSpot ? (
                        <p className="text-[11px] text-slate-500 truncate pr-3">
                          <span className="font-bold text-slate-700">Spot it:</span> {rule.howToSpot}
                        </p>
                      ) : (
                        <span />
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenRule(ruleId)}
                        className="shrink-0 text-[11px] font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
                      >
                        Full Guide →
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* External Study & Next Verse Footer */}
      <section className="glass-panel rounded-3xl p-4 sm:p-5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <a
          href={verse.alislamUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="glass-control inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold text-slate-800 hover:text-emerald-800 transition"
        >
          <ExternalLink className="h-4 w-4 text-emerald-600" />
          Open on Alislam.org ({verse.alislamKey})
        </a>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={!adjacent.prev}
            onClick={() => adjacent.prev && onOpenVerse(adjacent.prev.tier, adjacent.prev.alislamKey)}
            className="flex-1 sm:flex-initial glass-control inline-flex items-center justify-center gap-1.5 rounded-2xl px-4 py-3 text-xs sm:text-sm font-bold text-slate-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            Previous Verse
          </button>

          <button
            type="button"
            disabled={!adjacent.next}
            onClick={() => adjacent.next && onOpenVerse(adjacent.next.tier, adjacent.next.alislamKey)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3 text-xs sm:text-sm font-bold text-white shadow-md shadow-emerald-600/25 hover:from-emerald-700 hover:to-teal-700 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition"
          >
            Next Easiest Verse
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
