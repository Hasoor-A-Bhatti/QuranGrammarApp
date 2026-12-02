import {
  ArrowRight,
  ArrowUpDown,
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { useLearning } from '../context/LearningContext';
import { buildRuleMap, formatRuleIdFallback } from '../data/curriculumService';
import type {
  ArabicRulesCatalog,
  CurriculumIndex,
  SurahComplexitySummary,
  TierNumber,
} from '../types/grammar';
import { getColorTheme, getTierTheme } from '../utils/theme';

interface ProgressViewProps {
  curriculumIndex: CurriculumIndex | null;
  rulesCatalog: ArabicRulesCatalog | null;
  onOpenTier: (tier: TierNumber, filters?: { surah?: number }) => void;
  onOpenVerse: (tier: TierNumber, alislamKey: string) => void;
  onOpenRule: (ruleId: string) => void;
}

type SurahSortKey = 'avgAsc' | 'avgDesc' | 'numberAsc' | 'versesDesc';

const ROMAN_STAGE: Record<TierNumber, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
};

function estimateTierForComplexity(score: number): TierNumber {
  if (score < 18) return 1;
  if (score < 32) return 2;
  if (score < 48) return 3;
  if (score < 64) return 4;
  if (score < 80) return 5;
  return 6;
}

export function ProgressView({
  curriculumIndex,
  rulesCatalog,
  onOpenTier,
  onOpenVerse,
  onOpenRule,
}: ProgressViewProps) {
  const {
    completedVerseKeys,
    bookmarkedVerseKeys,
    masteredRuleIds,
    completedByTier,
    verseSnapshots,
    showRepeatedBismillah,
    removeBookmarkByKey,
    resetProgress,
  } = useLearning();

  const [surahQuery, setSurahQuery] = useState('');
  const [surahSort, setSurahSort] = useState<SurahSortKey>('avgAsc');
  const [confirmReset, setConfirmReset] = useState(false);

  const ruleMap = useMemo(() => buildRuleMap(rulesCatalog), [rulesCatalog]);

  const totalTargetVerses = curriculumIndex
    ? showRepeatedBismillah
      ? curriculumIndex.totalVerses
      : curriculumIndex.uniqueCurriculumVerses
    : 6236;

  const overallPercent =
    totalTargetVerses > 0
      ? Math.min(100, Math.round((completedVerseKeys.length / totalTargetVerses) * 1000) / 10)
      : 0;

  const totalRulesCount = rulesCatalog?.rules.length ?? 51;
  const rulesPercent =
    totalRulesCount > 0
      ? Math.min(100, Math.round((masteredRuleIds.length / totalRulesCount) * 100))
      : 0;

  const sortedSurahs = useMemo<SurahComplexitySummary[]>(() => {
    const list = curriculumIndex?.surahs ?? [];
    const rawQ = surahQuery.trim();
    const q = rawQ.toLowerCase();

    const filtered = rawQ
      ? list.filter(
          (s) =>
            String(s.number) === rawQ ||
            s.name.toLowerCase().includes(q) ||
            s.englishTitle.toLowerCase().includes(q) ||
            s.arabicName.includes(rawQ)
        )
      : list;

    return [...filtered].sort((a, b) => {
      switch (surahSort) {
        case 'avgAsc':
          return a.avgComplexity - b.avgComplexity;
        case 'avgDesc':
          return b.avgComplexity - a.avgComplexity;
        case 'versesDesc':
          return b.verseCount - a.verseCount;
        case 'numberAsc':
        default:
          return a.number - b.number;
      }
    });
  }, [curriculumIndex, surahQuery, surahSort]);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-7 lg:px-10 py-6 sm:py-9 space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-stone-500">
            Personal Reading Record · Saved Verses · Surah Complexity Index
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-stone-900">
            Study Journal
          </h1>
        </div>

        <div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="glass-control inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-semibold text-stone-600 hover:text-[#9c4132] cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Journal
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-full bg-[#f8efec] px-3.5 py-1.5 ring-1 ring-[#9c4132]/25">
              <span className="text-xs font-semibold text-[#752e23]">Clear all local progress?</span>
              <button
                type="button"
                onClick={() => {
                  resetProgress();
                  setConfirmReset(false);
                }}
                className="rounded-full bg-[#9c4132] px-3 py-1 text-xs font-semibold text-[#faf7f0] hover:bg-[#7f3326] cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-full bg-[#faf7f0] px-3 py-1 text-xs font-semibold text-stone-700 ring-1 ring-stone-900/10 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Editorial Summary Strip */}
      <section className="glass-card rounded-[26px] p-5 sm:p-6 grid grid-cols-2 lg:grid-cols-4 gap-5 divide-y lg:divide-y-0 lg:divide-x divide-stone-900/[0.07]">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#1e4d3b]" />
            Verses Read
          </div>
          <div className="font-display text-3xl font-semibold text-stone-900 tabular-nums">
            {completedVerseKeys.length.toLocaleString()}
          </div>
          <div className="text-[11px] text-stone-500">
            of {totalTargetVerses.toLocaleString()} verses
          </div>
        </div>

        <div className="lg:pl-5 pt-3 lg:pt-0 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
            <Award className="h-3.5 w-3.5 text-[#215c63]" />
            Curriculum Mastery
          </div>
          <div className="font-display text-3xl font-semibold text-stone-900 tabular-nums">
            {overallPercent}%
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-900/[0.08]">
            <div
              className="h-full rounded-full bg-[#1e4d3b]"
              style={{ width: `${Math.max(overallPercent, completedVerseKeys.length > 0 ? 2 : 0)}%` }}
            />
          </div>
        </div>

        <div className="lg:pl-5 pt-3 lg:pt-0 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
            <Bookmark className="h-3.5 w-3.5 text-[#9c6b1c]" />
            Saved Verses
          </div>
          <div className="font-display text-3xl font-semibold text-stone-900 tabular-nums">
            {bookmarkedVerseKeys.length}
          </div>
          <div className="text-[11px] text-stone-500">Bookmarked for review</div>
        </div>

        <div className="lg:pl-5 pt-3 lg:pt-0 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-medium text-stone-500">
            <BookOpen className="h-3.5 w-3.5 text-[#5c3c6b]" />
            Rules Mastered
          </div>
          <div className="font-display text-3xl font-semibold text-stone-900 tabular-nums">
            {masteredRuleIds.length}
            <span className="text-lg font-normal text-stone-400">/{totalRulesCount}</span>
          </div>
          <div className="text-[11px] text-stone-500">{rulesPercent}% of lexicon</div>
        </div>
      </section>

      {/* Stage I–VI Mastery Breakdown */}
      <section className="glass-card rounded-[26px] p-5 sm:p-6 space-y-4">
        <div className="pb-2 border-b border-stone-900/[0.07]">
          <h2 className="font-display text-xl font-semibold text-stone-900">
            Stage I–VI Progress
          </h2>
          <p className="text-xs text-stone-500">
            Track your study across each grammatical complexity stage.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {(curriculumIndex?.tiers ?? []).map((tier) => {
            const theme = getTierTheme(tier.tier, tier.colorToken);
            const total = showRepeatedBismillah
              ? tier.verseCount
              : tier.uniqueVerseCount || tier.verseCount;
            const done = completedByTier[tier.tier] || 0;
            const pct = total > 0 ? Math.min(100, Math.round((done / total) * 1000) / 10) : 0;

            return (
              <div
                key={tier.tier}
                className="glass-vellum rounded-2xl p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`font-display flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-semibold ${theme.badge}`}
                    >
                      {ROMAN_STAGE[tier.tier]}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-stone-900">
                        {tier.title}
                      </div>
                      <div className="text-[11px] font-medium text-stone-500 tabular-nums">
                        {done.toLocaleString()} / {total.toLocaleString()} studied ({pct}%)
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenTier(tier.tier)}
                    className="glass-control shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-stone-800 cursor-pointer"
                  >
                    Open <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-stone-900/[0.08]">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${theme.bar}`}
                    style={{ width: `${Math.max(pct, done > 0 ? 2 : 0)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Saved Verses + Mastered Rules */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 glass-card rounded-[26px] p-5 sm:p-6 space-y-4">
          <div className="flex items-baseline justify-between pb-2 border-b border-stone-900/[0.07]">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900">Saved Verses</h2>
              <p className="text-xs text-stone-500">Quick-return verses bookmarked for review</p>
            </div>
            <span className="rounded-full bg-[#9c6b1c]/12 px-2.5 py-0.5 text-xs font-semibold text-[#6f4a0e] tabular-nums">
              {bookmarkedVerseKeys.length}
            </span>
          </div>

          {bookmarkedVerseKeys.length === 0 ? (
            <div className="py-8 text-center text-sm text-stone-500">
              No verses saved yet. Use the Save button in any verse lesson to keep it here.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {bookmarkedVerseKeys.map((key) => {
                const snap = verseSnapshots[key];
                const targetTier = snap?.tier ?? 1;
                return (
                  <div
                    key={key}
                    className="glass-vellum rounded-2xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenVerse(targetTier, key)}
                      className="flex-1 min-w-0 text-left group cursor-pointer space-y-1"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-stone-900 text-[#faf7f0] px-2 py-0.5 text-[11px] font-semibold tabular-nums">
                          {key}
                        </span>
                        {snap ? (
                          <>
                            <span className="text-xs font-semibold text-stone-900 group-hover:text-[#1e4d3b]">
                              {snap.surahName}
                            </span>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${getTierTheme(snap.tier).badge}`}>
                              Stage {ROMAN_STAGE[snap.tier]} · #{snap.rank}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs font-semibold text-stone-700">Open Verse Lesson</span>
                        )}
                      </div>

                      {snap?.arabicText && (
                        <p
                          dir="rtl"
                          lang="ar"
                          className="font-arabic text-xl leading-[2.1] text-right text-stone-900 line-clamp-1"
                        >
                          {snap.arabicText}
                        </p>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => removeBookmarkByKey(key)}
                      aria-label={`Remove bookmark ${key}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-stone-400 hover:bg-[#f8efec] hover:text-[#9c4132] transition cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 glass-card rounded-[26px] p-5 sm:p-6 space-y-4">
          <div className="flex items-baseline justify-between pb-2 border-b border-stone-900/[0.07]">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900">Mastered Rules</h2>
              <p className="text-xs text-stone-500">Rules marked mastered in lessons or lexicon</p>
            </div>
            <span className="rounded-full bg-[#1e4d3b]/10 px-2.5 py-0.5 text-xs font-semibold text-[#173d2e] tabular-nums">
              {masteredRuleIds.length}
            </span>
          </div>

          {masteredRuleIds.length === 0 ? (
            <div className="py-8 text-center text-sm text-stone-500">
              Mark rules as mastered while studying verses or browsing the Script &amp; Rules Lexicon.
            </div>
          ) : (
            <div className="flex flex-wrap gap-2 max-h-[380px] overflow-y-auto">
              {masteredRuleIds.map((ruleId) => {
                const rule = ruleMap.get(ruleId);
                const theme = getColorTheme(rule?.colorToken);
                return (
                  <button
                    key={ruleId}
                    type="button"
                    onClick={() => onOpenRule(ruleId)}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition hover:brightness-95 cursor-pointer ${theme.badge}`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{rule?.title || formatRuleIdFallback(ruleId)}</span>
                    {rule?.arabicTitle && (
                      <span dir="rtl" className="font-arabic text-sm opacity-80">
                        {rule.arabicTitle}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* 114-Surah Complexity Index */}
      <section className="glass-card rounded-[26px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-stone-900">
              Surah Complexity Index (114 Chapters)
            </h2>
            <p className="text-xs text-stone-500">
              Compare average grammatical complexity across every Surah. Click a row to study its verses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={surahQuery}
                onChange={(e) => setSurahQuery(e.target.value)}
                placeholder="Filter Surah..."
                className="w-full rounded-full bg-[#faf7f0]/90 py-2 pl-8 pr-7 text-xs font-medium text-stone-900 placeholder-stone-400 outline-none ring-1 ring-stone-900/[0.09] focus:bg-[#fffdf9] focus:ring-2 focus:ring-[#1e4d3b]/35"
              />
              {surahQuery && (
                <button
                  type="button"
                  onClick={() => setSurahQuery('')}
                  aria-label="Clear Surah search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-800 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="relative">
              <ArrowUpDown className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
              <select
                value={surahSort}
                onChange={(e) => setSurahSort(e.target.value as SurahSortKey)}
                aria-label="Sort Surahs"
                className="appearance-none rounded-full bg-[#faf7f0]/90 py-2 pl-8 pr-4 text-xs font-semibold text-stone-800 outline-none ring-1 ring-stone-900/[0.09] focus:bg-[#fffdf9] focus:ring-2 focus:ring-[#1e4d3b]/35 cursor-pointer"
              >
                <option value="avgAsc">Easiest First</option>
                <option value="avgDesc">Most Complex First</option>
                <option value="numberAsc">Surah 1 → 114</option>
                <option value="versesDesc">Most Verses</option>
              </select>
            </div>
          </div>
        </div>

        <div className="glass-vellum overflow-x-auto rounded-2xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-stone-900/[0.07] text-[11px] font-semibold uppercase tracking-wider text-stone-500 bg-stone-900/[0.025]">
                <th className="py-3 pl-4 pr-2">#</th>
                <th className="py-3 px-2">Surah</th>
                <th className="py-3 px-2 hidden sm:table-cell">Period</th>
                <th className="py-3 px-2 text-right">Verses</th>
                <th className="py-3 px-3">Avg Complexity</th>
                <th className="py-3 pl-2 pr-4 text-right hidden md:table-cell">Easiest Rank</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-900/[0.05] text-xs">
              {sortedSurahs.map((surah) => {
                const estTier = estimateTierForComplexity(surah.minComplexity);
                const avgTheme = getTierTheme(estimateTierForComplexity(surah.avgComplexity));
                return (
                  <tr
                    key={surah.number}
                    onClick={() => onOpenTier(estTier, { surah: surah.number })}
                    className="hover:bg-[#1e4d3b]/[0.05] transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 pl-4 pr-2 font-semibold text-stone-500 tabular-nums">
                      {surah.number}
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-baseline gap-2">
                        <span className="font-semibold text-stone-900">{surah.name}</span>
                        <span dir="rtl" lang="ar" className="font-arabic text-base text-stone-600">
                          {surah.arabicName}
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-500">{surah.englishTitle}</div>
                    </td>
                    <td className="py-2.5 px-2 hidden sm:table-cell">
                      <span className="rounded-full bg-stone-900/[0.05] px-2 py-0.5 text-[10px] font-medium text-stone-600">
                        {surah.revelationType}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-stone-700 tabular-nums">
                      {surah.verseCount}
                    </td>
                    <td className="py-2.5 px-3 min-w-[150px]">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-900/[0.08]">
                          <div
                            className={`h-full rounded-full ${avgTheme.bar}`}
                            style={{ width: `${Math.min(100, Math.max(4, surah.avgComplexity))}%` }}
                          />
                        </div>
                        <span className="font-semibold text-stone-800 tabular-nums w-9 text-right">
                          {surah.avgComplexity.toFixed(1)}
                        </span>
                      </div>
                      <div className="text-[10px] text-stone-400 tabular-nums">
                        Range {surah.minComplexity.toFixed(0)}–{surah.maxComplexity.toFixed(0)}
                      </div>
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right font-semibold text-[#1e4d3b] tabular-nums hidden md:table-cell">
                      #{surah.easiestRank}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
