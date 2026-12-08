import {
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Crown,
  Loader2,
  Search,
  Star,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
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
  GlassCard,
} from './liquid-glass';
import { Switch } from './liquid-glass/controls/Switch';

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
    <div className="mx-auto max-w-6xl px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-10 space-y-6 sm:space-y-8">
      {/* Pure Apple Glass Course Tier Switcher */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-1">
        {([1, 2, 3, 4, 5, 6] as TierNumber[]).map((tNum) => {
          const summary = curriculumIndex?.tiers.find((x) => x.tier === tNum);
          const theme = getTierTheme(tNum, summary?.colorToken);
          const active = selectedTier === tNum;
          const isWhiteActive = active && theme.solidHex === '#ffffff';

          return (
            <button
              key={tNum}
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                onChangeTier(tNum);
              }}
              className={`snap-start shrink-0 min-h-[42px] inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all cursor-pointer ${
                active ? theme.pillActive : 'apple-pill-btn'
              }`}
            >
              <span
                className={`flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold ${
                  active
                    ? isWhiteActive
                      ? 'bg-[#070b18]/15 text-[#070b18]'
                      : 'bg-white/20 text-white'
                    : theme.badge
                }`}
              >
                {tNum}
              </span>
              <span>{TIER_SHORT_LABELS[tNum]}</span>
            </button>
          );
        })}
      </div>

      {/* Pure Apple WebGL2 Liquid Glass Unit Hero Banner */}
      <GlassCard
        material="tinted"
        blur={8}
        style={{ '--stagger-i': 0 } as CSSProperties}
        className="apple-stagger-item relative rounded-[28px] p-5 sm:p-8 bg-[#081024] text-white border border-white/22"
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden="true">
          <GeometricPattern variant={tierTheme.patternVariant} color="#ffffff" opacity={0.07} />
          {activeTierSummary?.arabicTitle && (
            <span
              dir="rtl"
              className="apple-calligraphy-float select-none font-arabic absolute -top-2 -right-2 text-[120px] sm:text-[170px] leading-none text-white/[0.06]"
            >
              {activeTierSummary.arabicTitle.split(' ')[0]}
            </span>
          )}
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider ${tierTheme.badgeSolid}`}
              >
                Tier {selectedTier}
              </span>
              <span className="text-xs font-semibold text-white/80 tabular-nums">
                {lessonsInTier.length} lessons · {tierTotal.toLocaleString()} verses
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {activeTierSummary?.title || `Tier ${selectedTier}`}
              </h1>
              {activeTierSummary?.arabicTitle && (
                <span dir="rtl" lang="ar" className="font-arabic text-2xl text-white/95">
                  {activeTierSummary.arabicTitle}
                </span>
              )}
            </div>

            {activeTierSummary?.description && (
              <p className="text-sm font-medium text-white/75 leading-relaxed line-clamp-1">
                {activeTierSummary.description}
              </p>
            )}
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <MasteryRing
              percent={tierPct}
              size={74}
              strokeWidth={6}
              progressColor={tierTheme.accentHex}
              trackColor="rgba(255,255,255,0.18)"
              label={`${tierPct}%`}
              sublabel={`${tierDone}/${tierTotal}`}
            />
          </div>
        </div>
      </GlassCard>

      {/* Pure Liquid Glass Lesson Cards (Lessons 1–6) */}
      {lessonsInTier.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <h2 className="text-lg font-extrabold tracking-tight text-[#070b18]">
              Lessons
            </h2>
            {selectedLessonId && (
              <button
                type="button"
                onClick={() => setSelectedLessonId('')}
                className="text-xs font-bold text-[#2563eb] hover:text-[#3b82f6] transition cursor-pointer"
              >
                Show all 6
              </button>
            )}
          </div>

          <div className="relative grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {lessonsInTier.map((ls, lsIdx) => {
              const active = selectedLessonId === ls.id;
              const lDone = completedByLesson[ls.id] || 0;
              const lPct = ls.verseCount > 0 ? Math.min(100, Math.round((lDone / ls.verseCount) * 100)) : 0;
              const isMastered = lPct === 100 && ls.verseCount > 0;

              return (
                <div
                  key={ls.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    triggerHaptic('selection');
                    setSelectedLessonId(active ? '' : ls.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      triggerHaptic('selection');
                      setSelectedLessonId(active ? '' : ls.id);
                    }
                  }}
                  style={{ backgroundColor: 'rgba(8, 15, 34, 0.90)', '--stagger-i': lsIdx + 1 } as CSSProperties}
                  className={`apple-stagger-item group surface-card surface-card-interactive rounded-[24px] p-4 text-left flex flex-col w-full items-stretch justify-between gap-3.5 cursor-pointer ${
                    active ? `ring-2 ${tierTheme.ring} border-white/40` : ''
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    {/* Flat Solid Circular Orb Node */}
                    <div
                      className="duo-node h-12 w-12 shrink-0"
                      style={{
                        backgroundColor: isMastered ? '#3b82f6' : tierTheme.solidHex,
                        color: tierTheme.solidHex === '#ffffff' && !isMastered ? '#070b18' : '#ffffff',
                        boxShadow: active || isMastered ? tierTheme.glowShadow : 'none',
                      }}
                    >
                      {isMastered ? (
                        <Crown className="h-5 w-5 fill-current" />
                      ) : active ? (
                        <Check className="h-5 w-5 stroke-[3]" />
                      ) : (
                        <Star className="h-5 w-5 fill-current" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-wide tabular-nums ${
                            active ? tierTheme.badgeSolid : tierTheme.badge
                          }`}
                        >
                          Lesson {ls.lessonNumber}
                        </span>
                        <span className="text-[11px] font-semibold text-white/60 tabular-nums">
                          {ls.verseCount} verses
                        </span>
                      </div>

                      <h3 className="text-[15px] font-bold leading-snug text-white group-hover:text-[#60a5fa] transition-colors">
                        {ls.title}
                      </h3>
                      <p dir="rtl" lang="ar" className="font-arabic text-base text-white/60 line-clamp-1">
                        {ls.arabicTitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 pt-2 border-t border-white/[0.10]">
                    <div className="duo-progress-track h-2 flex-1">
                      <div
                        className={`duo-progress-fill ${tierTheme.bar}`}
                        style={{ width: `${Math.max(lPct, lDone > 0 ? 6 : 0)}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-bold tabular-nums shrink-0 text-white/75">
                      {lDone}/{ls.verseCount}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Expanded Frosted Apple Liquid Glass Lesson Grammar Brief */}
          {activeLesson && (
            <GlassCard
              material="tinted"
              blur={8}
              className="apple-view-enter rounded-[26px] p-5 sm:p-6 space-y-4 bg-[#0a132a] text-white border border-white/20"
            >
              <div className="space-y-1 pb-3 border-b border-white/[0.10]">
                <div className="flex flex-wrap items-baseline gap-2.5">
                  <span className="inline-flex items-center gap-1.5 text-base font-extrabold text-white">
                    <BookOpen className="h-4 w-4 text-[#3b82f6]" />
                    Lesson {activeLesson.lessonNumber}: {activeLesson.title}
                  </span>
                  <span dir="rtl" lang="ar" className="font-arabic text-xl text-white/75">
                    {activeLesson.arabicTitle}
                  </span>
                </div>
                <p className="text-xs sm:text-sm font-medium text-white/80 max-w-3xl">
                  {activeLesson.objective}
                </p>
              </div>

              {activeLesson.patterns.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {activeLesson.patterns.map((pat) => (
                    <span
                      key={pat}
                      dir="rtl"
                      className="rounded-xl bg-white/10 px-3 py-1.5 font-arabic text-base text-white border border-white/20"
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
                    className="rounded-2xl bg-[#070b18]/55 border border-white/15 p-3.5 text-xs font-medium leading-relaxed text-white/90 flex items-start gap-2.5"
                  >
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-extrabold ${tierTheme.badgeSolid}`}>
                      {idx + 1}
                    </span>
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </GlassCard>
          )}
        </section>
      )}

      {/* Pure Apple WebGL2 Liquid Glass Filter Toolbar */}
      <GlassCard
        material="tinted"
        blur={8}
        className="rounded-[24px] p-4 sm:p-5 space-y-3 bg-[#0a132a] text-white border border-white/20"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-white/50" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Arabic, English, Surah, 112:3..."
              aria-label="Search verses"
              className="duo-input h-12 w-full pl-10 pr-9 text-sm placeholder:font-medium placeholder:text-white/45"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear verse search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-white/60 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by grammar rule"
              value={ruleFilter || '__all__'}
              onChange={(e) => handleRuleChange(e.target.value)}
              className="duo-input h-12 w-full px-3.5 text-sm cursor-pointer"
            >
              <option value="__all__">All Rules</option>
              {availableRulesInTier.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label} ({r.count})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by Surah"
              value={surahFilter || '__all__'}
              onChange={(e) => handleSurahChange(e.target.value)}
              className="duo-input h-12 w-full px-3.5 text-sm cursor-pointer"
            >
              <option value="__all__">All Surahs</option>
              {(curriculumIndex?.surahs ?? []).map((s) => (
                <option key={s.number} value={String(s.number)}>
                  {s.number}. {s.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2 flex items-center justify-start md:justify-end px-1">
            <Switch
              size="sm"
              color="#3b82f6"
              checked={hideCompleted}
              onChange={(next) => {
                triggerHaptic('selection');
                setHideCompleted(next);
              }}
              label="Unstudied"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {activeLesson && (
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold ${tierTheme.badge}`}>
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
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3b82f6]/18 border border-[#3b82f6]/40 px-3 py-1 text-xs font-bold text-[#93c5fd]">
                Rule: {ruleMap.get(ruleFilter)?.title || formatRuleIdFallback(ruleFilter)}
                <button
                  type="button"
                  onClick={() => handleRuleChange('')}
                  aria-label="Remove rule filter"
                  className="hover:opacity-70 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
            {surahFilter && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/12 border border-white/25 px-3 py-1 text-xs font-bold text-white">
                Surah {surahFilter}
                <button
                  type="button"
                  onClick={() => handleSurahChange('')}
                  aria-label="Remove surah filter"
                  className="hover:opacity-70 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-bold text-[#60a5fa] hover:text-[#93c5fd] cursor-pointer ml-1"
            >
              Reset
            </button>
          </div>
        )}
      </GlassCard>

      {/* Pure Crystal Glass Verse Cards */}
      {loadingTier ? (
        <div className="surface-card rounded-[24px] p-12 flex flex-col items-center justify-center gap-3 text-white/65">
          <Loader2 className="h-6 w-6 animate-spin text-[#3b82f6]" />
          <p className="text-sm font-bold">Loading Tier {selectedTier}...</p>
        </div>
      ) : tierError ? (
        <div className="surface-card rounded-[24px] p-8 text-center space-y-3">
          <p className="text-base font-extrabold text-white">Could not load Tier {selectedTier}</p>
          <p className="text-xs text-white/60">{tierError}</p>
        </div>
      ) : pageVerses.length === 0 ? (
        <div className="surface-card rounded-[24px] p-10 text-center space-y-4">
          <p className="text-base font-extrabold text-white">
            No matching verses in Tier {selectedTier}
          </p>
          <p className="text-xs text-white/60">
            Try switching lessons or clearing your filters.
          </p>
          {hasActiveFilters && (
            <div className="flex justify-center">
              <GlassButton
                size="md"
                material="tinted"
                className="bg-[#2563eb] text-white"
                onClick={clearAllFilters}
              >
                Clear Filters
              </GlassButton>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3.5">
          <div className="px-1.5 text-xs font-bold text-[#070b18]/65 tabular-nums">
            {filteredVerses.length.toLocaleString()} verses
          </div>

          {pageVerses.map((verse) => {
            const isCompleted = completedSet.has(verse.alislamKey);
            const isBookmarked = bookmarkedSet.has(verse.alislamKey);
            const displayRank = verse.uniqueRank ?? verse.rank;

            return (
              <div
                key={verse.alislamKey}
                onClick={() => {
                  triggerHaptic('light');
                  onOpenVerse(verse.tier, verse.alislamKey);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenVerse(verse.tier, verse.alislamKey);
                  }
                }}
                role="button"
                tabIndex={0}
                className={`group surface-card surface-card-interactive rounded-[24px] p-4 sm:p-5 cursor-pointer ${
                  isCompleted ? 'border-[#3b82f6]/55' : ''
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-white/[0.10]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center rounded-lg bg-white/10 text-white px-2.5 py-0.5 text-xs font-extrabold tabular-nums">
                      #{displayRank}
                    </span>
                    {verse.lessonNumber && (
                      <span className={`rounded-full px-2.5 py-0.5 text-[10.5px] font-bold uppercase tabular-nums ${tierTheme.badge}`}>
                        L{verse.lessonNumber}
                      </span>
                    )}
                    <span className="text-sm font-bold text-white group-hover:text-[#60a5fa] transition-colors">
                      {verse.surahName}
                    </span>
                    <span className="text-xs font-medium text-white/60 tabular-nums">
                      {verse.alislamKey}
                    </span>
                  </div>

                  {(isBookmarked || isCompleted) && (
                    <div className="flex items-center gap-2">
                      {isBookmarked && (
                        <Bookmark className="h-4 w-4 fill-[#3b82f6] text-[#3b82f6]" />
                      )}
                      {isCompleted && (
                        <CheckCircle2 className="h-4 w-4 text-[#3b82f6]" />
                      )}
                    </div>
                  )}
                </div>

                <div className="py-3 space-y-2">
                  <ArabicTextRenderer
                    text={verse.arabicText}
                    fontScale="M"
                    highlightMode="clean"
                    align="right"
                  />
                  {verse.translationEn && (
                    <p className="text-xs sm:text-sm font-medium text-white/75 leading-relaxed line-clamp-2">
                      {verse.translationEn}
                    </p>
                  )}
                </div>

                {verse.detectedRuleIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                    {verse.detectedRuleIds.slice(0, 3).map((ruleId) => {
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
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition hover:brightness-110 cursor-pointer ${rTheme.badge}`}
                        >
                          {def?.title || formatRuleIdFallback(ruleId)}
                        </button>
                      );
                    })}
                    {verse.detectedRuleIds.length > 3 && (
                      <span className="text-[11px] font-semibold text-white/50 px-1">
                        +{verse.detectedRuleIds.length - 3}
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {totalPages > 1 && (
            <div className="pt-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#070b18]/65 tabular-nums">
                <span>
                  Page {safePage} of {totalPages}
                </span>
                <span className="text-[#070b18]/30">·</span>
                <span>
                  {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filteredVerses.length)} of{' '}
                  {filteredVerses.length.toLocaleString()}
                </span>
              </div>

              <GlassButtonGroup
                size="md"
                material="tinted"
                className="bg-[#0b1226]/92 !text-white"
              >
                <GlassButtonGroupItem
                  disabled={safePage <= 1}
                  onClick={() => {
                    triggerHaptic('selection');
                    setPage((p) => Math.max(1, p - 1));
                  }}
                  aria-label="Previous page"
                >
                  <ChevronLeft />
                  <span>Previous</span>
                </GlassButtonGroupItem>
                <GlassButtonGroupSeparator />
                <GlassButtonGroupItem
                  disabled={safePage >= totalPages}
                  onClick={() => {
                    triggerHaptic('selection');
                    setPage((p) => Math.min(totalPages, p + 1));
                  }}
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
