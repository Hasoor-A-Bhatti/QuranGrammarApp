import {
  Bookmark,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLearning } from '../context/LearningContext';
import {
  buildRuleMap,
  fetchTierData,
  formatRuleIdFallback,
} from '../data/curriculumService';
import type {
  ArabicRulesCatalog,
  CurriculumIndex,
  SortedVerse,
  TierData,
  TierNumber,
} from '../types/grammar';
import { normalizeArabicForSearch } from '../utils/arabicAnalysis';
import { triggerHaptic } from '../utils/nativeIos';
import { getColorTheme, getTierTheme } from '../utils/theme';
import { ArabicTextRenderer } from './ArabicTextRenderer';
import { GeometricPattern, MasteryRing } from './GeometricPattern';
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassButtonGroupSeparator,
} from './liquid-glass';
import { Switch } from './liquid-glass/controls/Switch';
import { GlassInput } from './liquid-glass/glass-input';
import { GlassSelect } from './liquid-glass/glass-select';

interface CurriculumPathViewProps {
  curriculumIndex: CurriculumIndex | null;
  rulesCatalog: ArabicRulesCatalog | null;
  selectedTier: TierNumber;
  initialRuleFilter: string | null;
  initialSurahFilter: number | null;
  onChangeTier: (tier: TierNumber) => void;
  onChangeFilters: (filters: { rule?: string | null; surah?: number | null }) => void;
  onOpenVerse: (tier: TierNumber, alislamKey: string) => void;
  onOpenRule: (ruleId: string) => void;
}

const PAGE_SIZE = 30;

const TIER_SHORT_LABELS: Record<TierNumber, string> = {
  1: 'Reading & Vowels',
  2: 'Cases & Plurals',
  3: 'Imperfect & Inna',
  4: 'Derived & Moods',
  5: 'Weak Verbs',
  6: 'Conditionals',
};

export function CurriculumPathView({
  curriculumIndex,
  rulesCatalog,
  selectedTier,
  initialRuleFilter,
  initialSurahFilter,
  onChangeTier,
  onChangeFilters,
  onOpenVerse,
  onOpenRule,
}: CurriculumPathViewProps) {
  const { completedSet, bookmarkedSet, completedByTier } = useLearning();

  const [tierData, setTierData] = useState<TierData | null>(null);
  const [loadingTier, setLoadingTier] = useState(true);
  const [tierError, setTierError] = useState<string | null>(null);

  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [ruleFilter, setRuleFilter] = useState<string>(initialRuleFilter || '');
  const [surahFilter, setSurahFilter] = useState<string>(
    initialSurahFilter ? String(initialSurahFilter) : ''
  );
  const [hideCompleted, setHideCompleted] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSelectedLessonId('');
  }, [selectedTier]);

  useEffect(() => {
    setRuleFilter(initialRuleFilter || '');
  }, [initialRuleFilter]);

  useEffect(() => {
    setSurahFilter(initialSurahFilter ? String(initialSurahFilter) : '');
  }, [initialSurahFilter]);

  useEffect(() => {
    let cancelled = false;
    setLoadingTier(true);
    setTierError(null);

    fetchTierData(selectedTier)
      .then((data) => {
        if (cancelled) return;
        setTierData(data);
        setLoadingTier(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setTierError(err instanceof Error ? err.message : `Unable to load Tier ${selectedTier}`);
        setLoadingTier(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedTier]);

  useEffect(() => {
    setPage(1);
  }, [selectedTier, selectedLessonId, searchQuery, ruleFilter, surahFilter, hideCompleted]);

  const ruleMap = useMemo(() => buildRuleMap(rulesCatalog), [rulesCatalog]);

  const activeTierSummary = useMemo(
    () => curriculumIndex?.tiers.find((t) => t.tier === selectedTier) ?? null,
    [curriculumIndex, selectedTier]
  );

  const lessonsInTier = useMemo(
    () => tierData?.lessons ?? activeTierSummary?.lessons ?? [],
    [tierData, activeTierSummary]
  );

  const activeLesson = useMemo(
    () => lessonsInTier.find((l) => l.id === selectedLessonId) ?? null,
    [lessonsInTier, selectedLessonId]
  );

  // Completed count per lesson in this tier
  const completedByLesson = useMemo(() => {
    const map: Record<string, number> = {};
    if (!tierData) return map;
    for (const v of tierData.verses) {
      if (v.lessonId && completedSet.has(v.alislamKey)) {
        map[v.lessonId] = (map[v.lessonId] || 0) + 1;
      }
    }
    return map;
  }, [tierData, completedSet]);

  const availableRulesInTier = useMemo(() => {
    if (!tierData) return [];
    const counts = new Map<string, number>();
    for (const v of tierData.verses) {
      if (selectedLessonId && v.lessonId !== selectedLessonId) continue;
      for (const r of v.detectedRuleIds) {
        counts.set(r, (counts.get(r) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .map(([id, count]) => ({
        id,
        count,
        label: ruleMap.get(id)?.title || formatRuleIdFallback(id),
      }))
      .sort((a, b) => b.count - a.count);
  }, [tierData, selectedLessonId, ruleMap]);

  const ruleSelectOptions = useMemo(
    () => [
      { value: '__all__', label: 'All Detected Rules' },
      ...availableRulesInTier.map((r) => ({
        value: r.id,
        label: `${r.label} (${r.count})`,
      })),
    ],
    [availableRulesInTier]
  );

  const surahSelectOptions = useMemo(
    () => [
      { value: '__all__', label: 'All Surahs' },
      ...(curriculumIndex?.surahs ?? []).map((s) => ({
        value: String(s.number),
        label: `${s.number}. ${s.name}`,
      })),
    ],
    [curriculumIndex]
  );

  const filteredVerses = useMemo<SortedVerse[]>(() => {
    if (!tierData) return [];

    const rawQ = searchQuery.trim();
    const lowerQ = rawQ.toLowerCase();
    const normArabicQ = rawQ ? normalizeArabicForSearch(rawQ) : '';
    const surahNum = surahFilter ? Number(surahFilter) : null;

    return tierData.verses.filter((verse) => {
      if (selectedLessonId && verse.lessonId !== selectedLessonId) return false;
      if (hideCompleted && completedSet.has(verse.alislamKey)) return false;
      if (ruleFilter && !verse.detectedRuleIds.includes(ruleFilter)) return false;
      if (surahNum && verse.surah !== surahNum) return false;

      if (rawQ) {
        const matchesMeta =
          verse.alislamKey === rawQ ||
          verse.standardKey === rawQ ||
          String(verse.rank) === rawQ ||
          verse.surahName.toLowerCase().includes(lowerQ) ||
          verse.surahArabicName.includes(rawQ) ||
          verse.arabicText.includes(rawQ) ||
          Boolean(verse.translationEn && verse.translationEn.toLowerCase().includes(lowerQ));
        if (matchesMeta) return true;

        if (normArabicQ && normalizeArabicForSearch(verse.arabicText).includes(normArabicQ)) {
          return true;
        }
        return false;
      }

      return true;
    });
  }, [
    tierData,
    selectedLessonId,
    searchQuery,
    ruleFilter,
    surahFilter,
    hideCompleted,
    completedSet,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredVerses.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageVerses = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredVerses.slice(start, start + PAGE_SIZE);
  }, [filteredVerses, safePage]);

  const tierTheme = getTierTheme(selectedTier, activeTierSummary?.colorToken);
  const tierTotal = activeTierSummary?.uniqueVerseCount || tierData?.verses.length || 0;
  const tierDone = completedByTier[selectedTier] || 0;
  const tierPct = tierTotal > 0 ? Math.min(100, Math.round((tierDone / tierTotal) * 100)) : 0;

  const handleRuleChange = (nextRule: string) => {
    const cleaned = nextRule === '__all__' ? '' : nextRule;
    setRuleFilter(cleaned);
    onChangeFilters({ rule: cleaned || null, surah: surahFilter ? Number(surahFilter) : null });
  };

  const handleSurahChange = (nextSurah: string) => {
    const cleaned = nextSurah === '__all__' ? '' : nextSurah;
    setSurahFilter(cleaned);
    onChangeFilters({ rule: ruleFilter || null, surah: cleaned ? Number(cleaned) : null });
  };

  const clearAllFilters = () => {
    setSelectedLessonId('');
    setSearchQuery('');
    setRuleFilter('');
    setSurahFilter('');
    setHideCompleted(false);
    onChangeFilters({ rule: null, surah: null });
  };

  const hasActiveFilters = Boolean(
    selectedLessonId || searchQuery || ruleFilter || surahFilter || hideCompleted
  );

  return (
    <div className="mx-auto max-w-6xl px-3.5 sm:px-6 lg:px-8 pt-2.5 sm:pt-4 pb-10 space-y-5 sm:space-y-7">
      {/* Compact Course Tier Switcher */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
        {([1, 2, 3, 4, 5, 6] as TierNumber[]).map((tNum) => {
          const summary = curriculumIndex?.tiers.find((x) => x.tier === tNum);
          const theme = getTierTheme(tNum, summary?.colorToken);
          const active = selectedTier === tNum;

          return (
            <button
              key={tNum}
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                onChangeTier(tNum);
              }}
              className={`snap-start shrink-0 min-h-[40px] inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                active
                  ? theme.pillActive
                  : 'apple-pill-btn text-slate-700 hover:text-slate-900'
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold ${
                  active ? 'bg-white/25 text-white' : theme.badge
                }`}
              >
                {tNum}
              </span>
              <span>{TIER_SHORT_LABELS[tNum]}</span>
            </button>
          );
        })}
      </div>

      {/* Jewel Architectural Course Header */}
      <section
        className="jewel-stage rounded-[24px] sm:rounded-[28px] p-5 sm:p-8 text-white"
        style={{ backgroundImage: tierTheme.jewelGradient }}
      >
        <GeometricPattern variant={tierTheme.patternVariant} color="#ffffff" opacity={0.14} />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-white/18 px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-white ring-1 ring-white/25">
                Course Tier {selectedTier}
              </span>
              <span className="rounded-full bg-black/22 px-3 py-0.5 text-[11px] font-semibold text-white/90 tabular-nums">
                {lessonsInTier.length} Lessons · {tierTotal.toLocaleString()} Standalone Verses
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {activeTierSummary?.title || `Tier ${selectedTier}`}
              </h1>
              {activeTierSummary?.arabicTitle && (
                <span dir="rtl" lang="ar" className="font-arabic text-2xl text-white/85">
                  {activeTierSummary.arabicTitle}
                </span>
              )}
            </div>

            <p className="text-sm text-white/80 leading-relaxed">
              {activeTierSummary?.description}
            </p>
          </div>

          <div className="flex items-center gap-4 self-start md:self-center">
            <MasteryRing
              percent={tierPct}
              size={78}
              strokeWidth={6}
              progressColor="#ffffff"
              trackColor="rgba(255,255,255,0.22)"
              label={`${tierPct}%`}
              sublabel="Done"
            />
          </div>
        </div>
      </section>

      {/* Babbel-Style 6-Lesson Chapter Track */}
      {lessonsInTier.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Course Lessons
              </h2>
              <p className="text-xs text-slate-500">
                Select a lesson to focus its grammar brief and curated verses
              </p>
            </div>
            {selectedLessonId && (
              <button
                type="button"
                onClick={() => setSelectedLessonId('')}
                className="text-xs font-semibold text-emerald-700 hover:underline underline-offset-4 cursor-pointer"
              >
                Show all {lessonsInTier.length} lessons
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {lessonsInTier.map((ls) => {
              const active = selectedLessonId === ls.id;
              const lDone = completedByLesson[ls.id] || 0;
              const lPct = ls.verseCount > 0 ? Math.min(100, Math.round((lDone / ls.verseCount) * 100)) : 0;

              return (
                <button
                  key={ls.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection');
                    setSelectedLessonId(active ? '' : ls.id);
                  }}
                  className={`group surface-card surface-card-interactive rounded-[22px] p-4 text-left flex flex-col justify-between gap-3 cursor-pointer ${
                    active
                      ? `${tierTheme.cardTint} ring-2 ${tierTheme.ring} -translate-y-0.5`
                      : ''
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold tabular-nums ${
                          active ? tierTheme.badgeSolid : tierTheme.badge
                        }`}
                      >
                        Lesson {ls.lessonNumber}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                        {ls.verseCount}v · {ls.minWords}–{ls.maxWords}w
                      </span>
                    </div>

                    <div>
                      <h3 className="text-[14.5px] font-bold leading-snug text-slate-900 group-hover:text-emerald-700 transition-colors">
                        {ls.title}
                      </h3>
                      <p dir="rtl" lang="ar" className="font-arabic text-base text-slate-500 mt-0.5 line-clamp-1">
                        {ls.arabicTitle}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-slate-900/[0.06]">
                    <div className="flex items-center justify-between text-[10.5px] font-medium text-slate-500">
                      <span className="truncate pr-2">{ls.textbookRefs[0]}</span>
                      <span className="tabular-nums shrink-0 font-semibold">
                        {lDone}/{ls.verseCount}
                      </span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-slate-900/[0.08]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${tierTheme.bar}`}
                        style={{ width: `${lPct}%` }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Lesson Textbook Grammar Brief */}
          {activeLesson && (
            <div className={`surface-card ${tierTheme.cardTint} rounded-[24px] p-5 sm:p-6 space-y-4`}>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-900/[0.07]">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-baseline gap-2.5">
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900">
                      <BookOpen className="h-4 w-4 text-emerald-600" />
                      Lesson {activeLesson.lessonNumber}: {activeLesson.title}
                    </span>
                    <span dir="rtl" lang="ar" className="font-arabic text-lg text-slate-500">
                      {activeLesson.arabicTitle}
                    </span>
                  </div>
                  <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed max-w-3xl">
                    {activeLesson.objective}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {activeLesson.textbookRefs.map((ref) => (
                    <span
                      key={ref}
                      className="rounded-full bg-white px-3 py-1 text-[11px] font-semibold text-slate-600 ring-1 ring-slate-900/[0.07]"
                    >
                      {ref}
                    </span>
                  ))}
                </div>
              </div>

              {activeLesson.patterns.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {activeLesson.patterns.map((pat) => (
                    <span
                      key={pat}
                      dir="rtl"
                      className="rounded-xl bg-white px-3 py-1.5 font-arabic text-base text-slate-900 ring-1 ring-slate-900/[0.08]"
                    >
                      {pat}
                    </span>
                  ))}
                </div>
              )}

              <ul className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {activeLesson.keyGrammarPoints.map((pt, idx) => (
                  <li
                    key={pt}
                    className="surface-vellum rounded-2xl p-3.5 text-xs leading-relaxed text-slate-700 flex items-start gap-2.5"
                  >
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${tierTheme.badge}`}>
                      {idx + 1}
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      )}

      {/* Unified 48px WebGL2 LiquidGlass Filter Toolbar */}
      <section className="surface-card rounded-[24px] p-4 sm:p-5 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5">
            <GlassInput
              size="lg"
              value={searchQuery}
              onValueChange={setSearchQuery}
              start={<Search className="h-4 w-4 text-slate-400" />}
              placeholder="Search Arabic, English, Surah, 112:3..."
              clearLabel="Clear verse search"
              aria-label="Search verses"
            />
          </div>

          <div className="md:col-span-3">
            <GlassSelect
              label={<span className="sr-only">Filter by grammar rule</span>}
              placeholder="All Detected Rules"
              value={ruleFilter || '__all__'}
              onValueChange={(v) => handleRuleChange(v ?? '__all__')}
              options={ruleSelectOptions}
              className="!w-full !gap-0"
            />
          </div>

          <div className="md:col-span-2">
            <GlassSelect
              label={<span className="sr-only">Filter by Surah</span>}
              placeholder="All Surahs"
              value={surahFilter || '__all__'}
              onValueChange={(v) => handleSurahChange(v ?? '__all__')}
              options={surahSelectOptions}
              className="!w-full !gap-0"
            />
          </div>

          <div className="md:col-span-2 flex items-center justify-start md:justify-end px-1">
            <Switch
              size="sm"
              color={tierTheme.accentHex}
              checked={hideCompleted}
              onChange={setHideCompleted}
              label="Unstudied"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {activeLesson && (
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${tierTheme.badge}`}>
                Lesson {activeLesson.lessonNumber}: {activeLesson.title}
                <button
                  type="button"
                  onClick={() => setSelectedLessonId('')}
                  aria-label="Remove lesson filter"
                  className="hover:opacity-70 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
            {ruleFilter && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-3 py-1 text-xs font-semibold text-emerald-800">
                Rule: {ruleMap.get(ruleFilter)?.title || formatRuleIdFallback(ruleFilter)}
                <button
                  type="button"
                  onClick={() => handleRuleChange('')}
                  aria-label="Remove rule filter"
                  className="hover:text-emerald-950 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
            {surahFilter && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/12 px-3 py-1 text-xs font-semibold text-sky-800">
                Surah {surahFilter}
                <button
                  type="button"
                  onClick={() => handleSurahChange('')}
                  aria-label="Remove surah filter"
                  className="hover:text-sky-950 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-semibold text-slate-500 hover:text-slate-900 underline underline-offset-4 cursor-pointer"
            >
              Reset all
            </button>
          </div>
        )}
      </section>

      {/* Curated Standalone Verse Cards */}
      {loadingTier ? (
        <div className="surface-card rounded-[24px] p-12 flex flex-col items-center justify-center gap-3 text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-emerald-600" />
          <p className="text-sm font-medium">Loading Tier {selectedTier} lessons...</p>
        </div>
      ) : tierError ? (
        <div className="surface-card rounded-[24px] p-8 text-center space-y-3">
          <p className="text-base font-bold text-slate-800">Could not load Tier {selectedTier}</p>
          <p className="text-xs text-slate-500">{tierError}</p>
        </div>
      ) : pageVerses.length === 0 ? (
        <div className="surface-card rounded-[24px] p-10 text-center space-y-4">
          <p className="text-base font-bold text-slate-900">
            No matching verses in Tier {selectedTier}
          </p>
          <p className="text-xs text-slate-500">
            Try switching lessons or clearing your filters.
          </p>
          {hasActiveFilters && (
            <div className="flex justify-center">
              <GlassButton
                size="md"
                material="tinted"
                className="bg-slate-900 text-white"
                onClick={clearAllFilters}
              >
                Clear Filters
              </GlassButton>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1 text-xs font-semibold text-slate-500 tabular-nums">
            <span>
              {activeLesson
                ? `Lesson ${activeLesson.lessonNumber} · ${filteredVerses.length} verses`
                : `Tier ${selectedTier} · ${filteredVerses.length.toLocaleString()} verses`}
            </span>
            <span>Sorted shortest &amp; clearest first</span>
          </div>

          {pageVerses.map((verse) => {
            const isCompleted = completedSet.has(verse.alislamKey);
            const isBookmarked = bookmarkedSet.has(verse.alislamKey);
            const displayRank = verse.uniqueRank ?? verse.rank;

            return (
              <div
                key={verse.alislamKey}
                onClick={() => onOpenVerse(verse.tier, verse.alislamKey)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenVerse(verse.tier, verse.alislamKey);
                  }
                }}
                role="button"
                tabIndex={0}
                className={`verse-row-cv group surface-card surface-card-interactive rounded-[22px] p-5 hover:-translate-y-0.5 cursor-pointer ${
                  isCompleted ? 'ring-1 ring-emerald-500/35' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-900/[0.06]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-lg bg-slate-900 text-white px-2 py-0.5 text-xs font-bold tabular-nums">
                      #{displayRank}
                    </span>
                    {verse.lessonNumber && (
                      <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold tabular-nums ${tierTheme.badge}`}>
                        L{verse.lessonNumber}
                      </span>
                    )}
                    <span className="text-sm font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors">
                      {verse.surahName}
                    </span>
                    <span className="text-xs font-medium text-slate-400 tabular-nums">
                      {verse.alislamKey}
                    </span>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <span className="text-xs font-medium text-slate-500 tabular-nums">
                      {verse.metrics.wordCount} {verse.metrics.wordCount === 1 ? 'word' : 'words'}
                    </span>
                    {isBookmarked && (
                      <Bookmark className="h-4 w-4 fill-amber-500 text-amber-500" />
                    )}
                    {isCompleted && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    )}
                  </div>
                </div>

                <div className="py-2.5 space-y-1.5">
                  <ArabicTextRenderer
                    text={verse.arabicText}
                    fontScale="M"
                    highlightMode="clean"
                    align="right"
                  />
                  {verse.translationEn && (
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed line-clamp-2">
                      {verse.translationEn}
                    </p>
                  )}
                </div>

                {verse.detectedRuleIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-2">
                    {verse.detectedRuleIds.slice(0, 4).map((ruleId) => {
                      const def = ruleMap.get(ruleId);
                      const rTheme = getColorTheme(def?.colorToken);
                      return (
                        <button
                          key={ruleId}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenRule(ruleId);
                          }}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition hover:brightness-95 cursor-pointer ${rTheme.badge}`}
                        >
                          {def?.title || formatRuleIdFallback(ruleId)}
                        </button>
                      );
                    })}
                    {verse.detectedRuleIds.length > 4 && (
                      <span className="text-[11px] font-medium text-slate-400 px-1">
                        +{verse.detectedRuleIds.length - 4} more
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {totalPages > 1 && (
            <div className="pt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 tabular-nums">
                <span>
                  Page {safePage} of {totalPages}
                </span>
                <span className="text-slate-300">·</span>
                <span>
                  Verses {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filteredVerses.length)} of{' '}
                  {filteredVerses.length.toLocaleString()}
                </span>
              </div>

              <GlassButtonGroup size="md" material="tinted" className="bg-white text-slate-800">
                <GlassButtonGroupItem
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft />
                  <span>Previous</span>
                </GlassButtonGroupItem>
                <GlassButtonGroupSeparator />
                <GlassButtonGroupItem
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next page"
                >
                  <span>Next</span>
                  <ChevronRight />
                </GlassButtonGroupItem>
              </GlassButtonGroup>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
