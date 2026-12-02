import {
  Bookmark,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Filter,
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
import { getColorTheme, getTierTheme } from '../utils/theme';
import { ArabicTextRenderer } from './ArabicTextRenderer';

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

const ROMAN_STAGE: Record<TierNumber, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
};

const PAGE_SIZE = 36;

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
  const {
    showRepeatedBismillah,
    setShowRepeatedBismillah,
    completedSet,
    bookmarkedSet,
  } = useLearning();

  const [tierData, setTierData] = useState<TierData | null>(null);
  const [loadingTier, setLoadingTier] = useState(true);
  const [tierError, setTierError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [ruleFilter, setRuleFilter] = useState<string>(initialRuleFilter || '');
  const [surahFilter, setSurahFilter] = useState<string>(
    initialSurahFilter ? String(initialSurahFilter) : ''
  );
  const [hideCompleted, setHideCompleted] = useState(false);
  const [page, setPage] = useState(1);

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

  // Reset pagination whenever filters or tier change
  useEffect(() => {
    setPage(1);
  }, [selectedTier, searchQuery, ruleFilter, surahFilter, showRepeatedBismillah, hideCompleted]);

  const ruleMap = useMemo(() => buildRuleMap(rulesCatalog), [rulesCatalog]);

  const activeTierSummary = useMemo(
    () => curriculumIndex?.tiers.find((t) => t.tier === selectedTier) ?? null,
    [curriculumIndex, selectedTier]
  );

  // Collect rules present in this tier for the filter dropdown
  const availableRulesInTier = useMemo(() => {
    if (!tierData) return [];
    const counts = new Map<string, number>();
    for (const v of tierData.verses) {
      if (!showRepeatedBismillah && v.isRepeatedBismillah) continue;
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
  }, [tierData, showRepeatedBismillah, ruleMap]);

  const filteredVerses = useMemo<SortedVerse[]>(() => {
    if (!tierData) return [];

    const rawQ = searchQuery.trim();
    const lowerQ = rawQ.toLowerCase();
    const normArabicQ = rawQ ? normalizeArabicForSearch(rawQ) : '';
    const surahNum = surahFilter ? Number(surahFilter) : null;

    return tierData.verses.filter((verse) => {
      if (!showRepeatedBismillah && verse.isRepeatedBismillah) return false;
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
    searchQuery,
    ruleFilter,
    surahFilter,
    showRepeatedBismillah,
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

  const handleRuleChange = (nextRule: string) => {
    setRuleFilter(nextRule);
    onChangeFilters({ rule: nextRule || null, surah: surahFilter ? Number(surahFilter) : null });
  };

  const handleSurahChange = (nextSurah: string) => {
    setSurahFilter(nextSurah);
    onChangeFilters({ rule: ruleFilter || null, surah: nextSurah ? Number(nextSurah) : null });
  };

  const clearAllFilters = () => {
    setSearchQuery('');
    setRuleFilter('');
    setSurahFilter('');
    setHideCompleted(false);
    onChangeFilters({ rule: null, surah: null });
  };

  const hasActiveFilters = Boolean(searchQuery || ruleFilter || surahFilter || hideCompleted);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-7 lg:px-10 py-6 sm:py-9 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-stone-500">
            Progressive Reading Curriculum · Easiest to Most Complex
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-stone-900">
            Reading Path
          </h1>
        </div>

        {/* Toggle Unique vs All 6,348 */}
        <div className="glass-pill inline-flex items-center rounded-full p-1 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setShowRepeatedBismillah(false)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              !showRepeatedBismillah
                ? 'bg-stone-900 text-[#faf7f0] shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            Unique (6,236)
          </button>
          <button
            type="button"
            onClick={() => setShowRepeatedBismillah(true)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              showRepeatedBismillah
                ? 'bg-stone-900 text-[#faf7f0] shadow-xs'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            With Bismillahs (6,348)
          </button>
        </div>
      </div>

      {/* 6-Stage Selector Pills */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        {(curriculumIndex?.tiers ?? [1, 2, 3, 4, 5, 6].map((n) => ({
          tier: n as TierNumber,
          slug: `tier-${n}`,
          title: `Stage ${ROMAN_STAGE[n as TierNumber]}`,
          arabicTitle: '',
          description: '',
          colorToken: undefined,
          minScore: 0,
          maxScore: 100,
          verseCount: 0,
          uniqueVerseCount: 0,
          rankStart: 0,
          rankEnd: 0,
          dataPath: '',
        }))).map((t) => {
          const theme = getTierTheme(t.tier, t.colorToken);
          const active = selectedTier === t.tier;
          const count = showRepeatedBismillah ? t.verseCount : t.uniqueVerseCount || t.verseCount;

          return (
            <button
              key={t.tier}
              type="button"
              onClick={() => onChangeTier(t.tier)}
              className={`shrink-0 flex items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left transition-all cursor-pointer ${
                active
                  ? theme.pillActive
                  : 'glass-control text-stone-700 hover:text-stone-900'
              }`}
            >
              <span
                className={`font-display flex h-7 w-7 items-center justify-center rounded-lg text-xs font-semibold ${
                  active ? 'bg-white/20 text-[#faf7f0]' : theme.badge
                }`}
              >
                {ROMAN_STAGE[t.tier]}
              </span>
              <div>
                <div className="text-xs font-semibold leading-tight">{t.title}</div>
                <div
                  className={`text-[11px] tabular-nums ${
                    active ? 'text-[#faf7f0]/80' : 'text-stone-500'
                  }`}
                >
                  {count > 0 ? `${count.toLocaleString()} verses` : `Score ${t.minScore}–${t.maxScore}`}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Stage Banner + Filters Toolbar */}
      <div className="glass-card rounded-[26px] p-4 sm:p-5 space-y-4">
        {activeTierSummary && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-stone-900/[0.07]">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2.5">
                <span className={`font-display rounded-full px-2.5 py-0.5 text-xs font-semibold ${tierTheme.badge}`}>
                  Stage {ROMAN_STAGE[activeTierSummary.tier]} · Score {activeTierSummary.minScore}–{activeTierSummary.maxScore}
                </span>
                <span dir="rtl" lang="ar" className="font-arabic text-lg text-stone-700">
                  {activeTierSummary.arabicTitle}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-600">{activeTierSummary.description}</p>
            </div>
            <div className="text-xs font-semibold text-stone-500 shrink-0 tabular-nums">
              {filteredVerses.length.toLocaleString()} verses
            </div>
          </div>
        )}

        {/* Filter Controls */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          {/* Search Input */}
          <div className="md:col-span-5 relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search Arabic, English, Surah, key (90:14)..."
              className="w-full rounded-2xl bg-[#faf7f0]/90 py-2.5 pl-10 pr-9 text-sm text-stone-900 placeholder-stone-400 outline-none ring-1 ring-stone-900/[0.09] focus:bg-[#fffdf9] focus:ring-2 focus:ring-[#1e4d3b]/35 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 flex h-7 w-7 items-center justify-center rounded-full text-stone-400 hover:bg-stone-900/[0.07] hover:text-stone-900 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Rule Filter */}
          <div className="md:col-span-3 relative">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
            <select
              value={ruleFilter}
              onChange={(e) => handleRuleChange(e.target.value)}
              aria-label="Filter by grammar rule"
              className="w-full appearance-none rounded-2xl bg-[#faf7f0]/90 py-2.5 pl-9 pr-4 text-xs sm:text-sm font-medium text-stone-800 outline-none ring-1 ring-stone-900/[0.09] focus:bg-[#fffdf9] focus:ring-2 focus:ring-[#1e4d3b]/35 transition cursor-pointer"
            >
              <option value="">All Detected Rules</option>
              {availableRulesInTier.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label} ({r.count})
                </option>
              ))}
            </select>
          </div>

          {/* Surah Filter */}
          <div className="md:col-span-2">
            <select
              value={surahFilter}
              onChange={(e) => handleSurahChange(e.target.value)}
              aria-label="Filter by Surah"
              className="w-full appearance-none rounded-2xl bg-[#faf7f0]/90 py-2.5 px-3.5 text-xs sm:text-sm font-medium text-stone-800 outline-none ring-1 ring-stone-900/[0.09] focus:bg-[#fffdf9] focus:ring-2 focus:ring-[#1e4d3b]/35 transition cursor-pointer"
            >
              <option value="">All Surahs</option>
              {(curriculumIndex?.surahs ?? []).map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {s.name}
                </option>
              ))}
            </select>
          </div>

          {/* Hide Studied */}
          <div className="md:col-span-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setHideCompleted((v) => !v)}
              className={`w-full rounded-2xl px-3 py-2.5 text-xs font-semibold transition cursor-pointer ${
                hideCompleted
                  ? 'bg-[#1e4d3b] text-[#faf7f0] shadow-xs'
                  : 'bg-[#faf7f0]/85 text-stone-700 ring-1 ring-stone-900/[0.09] hover:bg-[#fffdf9]'
              }`}
            >
              {hideCompleted ? 'Unstudied Only ✓' : 'Hide Studied'}
            </button>
          </div>
        </div>

        {/* Active Filter Chips */}
        {hasActiveFilters && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {ruleFilter && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1e4d3b]/10 px-3 py-1 text-xs font-semibold text-[#173d2e]">
                Rule: {ruleMap.get(ruleFilter)?.title || formatRuleIdFallback(ruleFilter)}
                <button
                  type="button"
                  onClick={() => handleRuleChange('')}
                  aria-label="Remove rule filter"
                  className="hover:text-stone-950 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
            {surahFilter && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2a5078]/10 px-3 py-1 text-xs font-semibold text-[#1f3d5c]">
                Surah {surahFilter}
                <button
                  type="button"
                  onClick={() => handleSurahChange('')}
                  aria-label="Remove surah filter"
                  className="hover:text-stone-950 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            )}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-xs font-semibold text-stone-500 hover:text-stone-900 underline underline-offset-4 cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        )}
      </div>

      {/* Verse List */}
      {loadingTier ? (
        <div className="glass-card rounded-[26px] p-12 flex flex-col items-center justify-center gap-3 text-stone-500">
          <Loader2 className="h-6 w-6 animate-spin text-[#1e4d3b]" />
          <p className="text-sm font-medium">Loading Stage {ROMAN_STAGE[selectedTier]} verses...</p>
        </div>
      ) : tierError ? (
        <div className="glass-card rounded-[26px] p-8 text-center space-y-3">
          <p className="font-display text-base font-semibold text-stone-800">
            Could not load Stage {ROMAN_STAGE[selectedTier]}
          </p>
          <p className="text-xs text-stone-500">{tierError}</p>
        </div>
      ) : pageVerses.length === 0 ? (
        <div className="glass-card rounded-[26px] p-10 text-center space-y-3">
          <p className="font-display text-lg font-semibold text-stone-900">
            No verses match your filters in Stage {ROMAN_STAGE[selectedTier]}
          </p>
          <p className="text-xs text-stone-500">
            Try switching to another stage or clearing your search and rule filters.
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-[#faf7f0] cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {pageVerses.map((verse) => {
            const isCompleted = completedSet.has(verse.alislamKey);
            const isBookmarked = bookmarkedSet.has(verse.alislamKey);
            const displayRank = showRepeatedBismillah
              ? verse.rank
              : verse.uniqueRank ?? verse.rank;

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
                className={`verse-row-cv group glass-card rounded-[24px] p-4 sm:p-5 transition-all hover:-translate-y-0.5 cursor-pointer ${
                  isCompleted ? 'ring-1 ring-[#1e4d3b]/30' : ''
                }`}
              >
                {/* Top metadata row */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-stone-900/[0.06]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display inline-flex items-center rounded-lg bg-stone-900 text-[#faf7f0] px-2 py-0.5 text-xs font-semibold tabular-nums">
                      #{displayRank}
                    </span>
                    <span className="text-sm font-semibold text-stone-900 group-hover:text-[#1e4d3b] transition-colors">
                      {verse.surah}. {verse.surahName}
                    </span>
                    <span dir="rtl" lang="ar" className="font-arabic text-base text-stone-500">
                      {verse.surahArabicName}
                    </span>
                    <span className="rounded-md bg-stone-900/[0.05] px-2 py-0.5 text-[11px] font-semibold text-stone-600 tabular-nums">
                      Alislam {verse.alislamKey}
                    </span>
                    {verse.isBismillah && (
                      <span className="rounded-full bg-[#215c63]/10 px-2 py-0.5 text-[10px] font-semibold text-[#17444a]">
                        Bismillah
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ${tierTheme.badge}`}>
                      Score {verse.complexityScore.toFixed(1)}
                    </span>
                    <span className="hidden sm:inline-block text-[11px] font-medium text-stone-500 tabular-nums">
                      {verse.metrics.wordCount} words
                    </span>
                    {verse.metrics.pauseMarkCount > 0 && (
                      <span className="rounded-full bg-[#2a5078]/10 px-2 py-0.5 text-[11px] font-semibold text-[#1f3d5c]">
                        {verse.metrics.pauseMarkCount} waqf
                      </span>
                    )}
                    {isBookmarked && (
                      <Bookmark className="h-4 w-4 fill-[#9c6b1c] text-[#9c6b1c]" />
                    )}
                    {isCompleted && (
                      <CheckCircle2 className="h-4 w-4 text-[#1e4d3b]" />
                    )}
                  </div>
                </div>

                {/* Arabic Verse Preview + English Meaning */}
                <div className="py-2 space-y-1.5">
                  <ArabicTextRenderer
                    text={verse.arabicText}
                    fontScale="M"
                    highlightMode="clean"
                    align="right"
                  />
                  {verse.translationEn && (
                    <p className="text-xs sm:text-sm text-stone-600 leading-relaxed line-clamp-2">
                      {verse.translationEn}
                    </p>
                  )}
                </div>

                {/* Detected Rules Chips */}
                {verse.detectedRuleIds.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-2">
                    {verse.detectedRuleIds.slice(0, 7).map((ruleId) => {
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
                    {verse.detectedRuleIds.length > 7 && (
                      <span className="rounded-full bg-stone-900/[0.05] px-2 py-0.5 text-[11px] font-medium text-stone-500">
                        +{verse.detectedRuleIds.length - 7} more
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Pagination Footer */}
          {totalPages > 1 && (
            <div className="glass-panel rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="glass-control inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-stone-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                <ChevronLeft className="h-4 w-4" />
                Previous
              </button>

              <div className="flex items-center gap-2 text-xs font-medium text-stone-600 tabular-nums">
                <span>
                  Page {safePage} of {totalPages}
                </span>
                <span className="text-stone-400">·</span>
                <span>
                  Verses {(safePage - 1) * PAGE_SIZE + 1}–
                  {Math.min(safePage * PAGE_SIZE, filteredVerses.length)} of{' '}
                  {filteredVerses.length.toLocaleString()}
                </span>
              </div>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="glass-control inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold text-stone-800 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
