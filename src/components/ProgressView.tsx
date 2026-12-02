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

  const totalRulesCount = rulesCatalog?.rules.length ?? 41;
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
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
            <Award className="h-3.5 w-3.5" />
            Personal Study Analytics
          </div>
          <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            My Progress &amp; Bookmarks
          </h1>
        </div>

        {/* Safe Reset Control */}
        <div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="glass-control inline-flex items-center gap-1.5 rounded-2xl px-3.5 py-2 text-xs font-bold text-slate-600 hover:text-rose-700 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Progress
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-2xl bg-rose-50 px-3 py-1.5 ring-1 ring-rose-200">
              <span className="text-xs font-bold text-rose-800">Clear all local progress?</span>
              <button
                type="button"
                onClick={() => {
                  resetProgress();
                  setConfirmReset(false);
                }}
                className="rounded-xl bg-rose-600 px-2.5 py-1 text-xs font-bold text-white hover:bg-rose-700 cursor-pointer"
              >
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-xl bg-white px-2.5 py-1 text-xs font-bold text-slate-700 ring-1 ring-slate-200 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Top 4 KPI Stat Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="glass-card rounded-3xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Verses Studied</span>
            <CheckCircle2 className="h-4.5 w-4.5 text-emerald-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            {completedVerseKeys.length.toLocaleString()}
          </div>
          <div className="text-[11px] font-semibold text-slate-500">
            of {totalTargetVerses.toLocaleString()} curriculum verses
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Completion</span>
            <Award className="h-4.5 w-4.5 text-teal-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            {overallPercent}%
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/[0.08]">
            <div
              className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500"
              style={{ width: `${Math.max(overallPercent, completedVerseKeys.length > 0 ? 2 : 0)}%` }}
            />
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Bookmarked</span>
            <Bookmark className="h-4.5 w-4.5 text-amber-500" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            {bookmarkedVerseKeys.length}
          </div>
          <div className="text-[11px] font-semibold text-slate-500">
            Saved for focused review
          </div>
        </div>

        <div className="glass-card rounded-3xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">Rules Mastered</span>
            <BookOpen className="h-4.5 w-4.5 text-violet-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 tabular-nums">
            {masteredRuleIds.length}
            <span className="text-base font-bold text-slate-400">/{totalRulesCount}</span>
          </div>
          <div className="text-[11px] font-semibold text-slate-500">
            {rulesPercent}% of grammar catalog
          </div>
        </div>
      </section>

      {/* Tier 1-6 Mastery Bars */}
      <section className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-slate-900">Tier 1–6 Mastery Breakdown</h2>
          <p className="text-xs text-slate-500">
            Track your progress across every grammatical complexity tier.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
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
                className="rounded-2xl bg-white/75 p-4 ring-1 ring-slate-900/[0.07] space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${theme.iconBg}`}
                    >
                      T{tier.tier}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-extrabold text-slate-900">
                        {tier.title}
                      </div>
                      <div className="text-[11px] font-semibold text-slate-500 tabular-nums">
                        {done.toLocaleString()} / {total.toLocaleString()} studied ({pct}%)
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenTier(tier.tier)}
                    className="glass-control shrink-0 inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-800 cursor-pointer"
                  >
                    Study <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-900/[0.08]">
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

      {/* Bookmarked Verses + Mastered Rules Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Bookmarked Verses */}
        <div className="lg:col-span-7 glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Bookmarked Verses</h2>
              <p className="text-xs text-slate-500">Quick-launch verses you saved for review.</p>
            </div>
            <span className="rounded-full bg-amber-500/14 px-2.5 py-0.5 text-xs font-bold text-amber-900">
              {bookmarkedVerseKeys.length}
            </span>
          </div>

          {bookmarkedVerseKeys.length === 0 ? (
            <div className="rounded-2xl bg-white/65 p-6 text-center text-sm text-slate-500 ring-1 ring-slate-900/[0.06]">
              No verses bookmarked yet. Tap the Bookmark button inside any verse lesson to save it here.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {bookmarkedVerseKeys.map((key) => {
                const snap = verseSnapshots[key];
                const targetTier = snap?.tier ?? 1;
                return (
                  <div
                    key={key}
                    className="rounded-2xl bg-white/80 p-3.5 ring-1 ring-slate-900/[0.07] flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenVerse(targetTier, key)}
                      className="flex-1 min-w-0 text-left group cursor-pointer space-y-1"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-slate-900 text-white px-2 py-0.5 text-[11px] font-bold tabular-nums">
                          {key}
                        </span>
                        {snap ? (
                          <>
                            <span className="text-xs font-extrabold text-slate-900 group-hover:text-emerald-700">
                              {snap.surahName}
                            </span>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${getTierTheme(snap.tier).badge}`}>
                              Tier {snap.tier} • #{snap.rank}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs font-bold text-slate-700">Open Verse Lesson</span>
                        )}
                      </div>

                      {snap?.arabicText && (
                        <p
                          dir="rtl"
                          lang="ar"
                          className="font-arabic text-xl leading-[2.1] text-right text-slate-900 line-clamp-1"
                        >
                          {snap.arabicText}
                        </p>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => removeBookmarkByKey(key)}
                      aria-label={`Remove bookmark ${key}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Mastered Rules */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">Mastered Rules</h2>
              <p className="text-xs text-slate-500">Rules you have marked mastered in lessons or lexicon.</p>
            </div>
            <span className="rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
              {masteredRuleIds.length}
            </span>
          </div>

          {masteredRuleIds.length === 0 ? (
            <div className="rounded-2xl bg-white/65 p-6 text-center text-sm text-slate-500 ring-1 ring-slate-900/[0.06]">
              Mark rules as mastered while studying verses or browsing the Rules Lexicon.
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
                    className={`inline-flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-bold transition hover:brightness-95 cursor-pointer ${theme.badge}`}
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

      {/* 114-Surah Complexity Explorer Table */}
      <section className="glass-card rounded-3xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">
              Surah Complexity Explorer (114 Chapters)
            </h2>
            <p className="text-xs text-slate-500">
              Compare average grammatical complexity across all 114 Surahs. Click any chapter to study its verses.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:flex-initial sm:w-56">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={surahQuery}
                onChange={(e) => setSurahQuery(e.target.value)}
                placeholder="Filter Surah..."
                className="w-full rounded-xl bg-white/85 py-2 pl-8 pr-7 text-xs font-medium text-slate-900 placeholder-slate-400 outline-none ring-1 ring-slate-900/[0.09] focus:bg-white focus:ring-2 focus:ring-emerald-500/45"
              />
              {surahQuery && (
                <button
                  type="button"
                  onClick={() => setSurahQuery('')}
                  aria-label="Clear Surah search"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-800 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="relative">
              <ArrowUpDown className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <select
                value={surahSort}
                onChange={(e) => setSurahSort(e.target.value as SurahSortKey)}
                aria-label="Sort Surahs"
                className="appearance-none rounded-xl bg-white/85 py-2 pl-8 pr-4 text-xs font-bold text-slate-800 outline-none ring-1 ring-slate-900/[0.09] focus:bg-white focus:ring-2 focus:ring-emerald-500/45 cursor-pointer"
              >
                <option value="avgAsc">Easiest First</option>
                <option value="avgDesc">Most Complex First</option>
                <option value="numberAsc">Surah 1 → 114</option>
                <option value="versesDesc">Most Verses</option>
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-2xl ring-1 ring-slate-900/[0.07] bg-white/75">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-900/[0.07] text-[11px] font-extrabold uppercase tracking-wider text-slate-500 bg-slate-50/70">
                <th className="py-3 pl-4 pr-2">#</th>
                <th className="py-3 px-2">Surah</th>
                <th className="py-3 px-2 hidden sm:table-cell">Type</th>
                <th className="py-3 px-2 text-right">Verses</th>
                <th className="py-3 px-3">Avg Complexity</th>
                <th className="py-3 pl-2 pr-4 text-right hidden md:table-cell">Easiest Rank</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-900/[0.05] text-xs">
              {sortedSurahs.map((surah) => {
                const estTier = estimateTierForComplexity(surah.minComplexity);
                const avgTheme = getTierTheme(estimateTierForComplexity(surah.avgComplexity));
                return (
                  <tr
                    key={surah.number}
                    onClick={() => onOpenTier(estTier, { surah: surah.number })}
                    className="hover:bg-emerald-50/50 transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 pl-4 pr-2 font-extrabold text-slate-500 tabular-nums">
                      {surah.number}
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-slate-900">{surah.name}</span>
                        <span dir="rtl" lang="ar" className="font-arabic text-base text-slate-600">
                          {surah.arabicName}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">{surah.englishTitle}</div>
                    </td>
                    <td className="py-2.5 px-2 hidden sm:table-cell">
                      <span className="rounded-full bg-slate-900/[0.06] px-2 py-0.5 text-[10px] font-bold text-slate-600">
                        {surah.revelationType}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-bold text-slate-700 tabular-nums">
                      {surah.verseCount}
                    </td>
                    <td className="py-2.5 px-3 min-w-[150px]">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-900/[0.08]">
                          <div
                            className={`h-full rounded-full ${avgTheme.bar}`}
                            style={{ width: `${Math.min(100, Math.max(4, surah.avgComplexity))}%` }}
                          />
                        </div>
                        <span className="font-extrabold text-slate-800 tabular-nums w-9 text-right">
                          {surah.avgComplexity.toFixed(1)}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 tabular-nums">
                        Range {surah.minComplexity.toFixed(0)}–{surah.maxComplexity.toFixed(0)}
                      </div>
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right font-extrabold text-emerald-700 tabular-nums hidden md:table-cell">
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
