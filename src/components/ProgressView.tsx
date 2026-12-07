import {
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  Search,
  Trash2,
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
import { GeometricPattern, MasteryRing } from './GeometricPattern';
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
  GlassDialogTrigger,
} from './liquid-glass/glass-dialog';
import { toast } from './liquid-glass/glass-toast';

interface ProgressViewProps {
  curriculumIndex: CurriculumIndex | null;
  rulesCatalog: ArabicRulesCatalog | null;
  onOpenTier: (tier: TierNumber, filters?: { surah?: number }) => void;
  onOpenVerse: (tier: TierNumber, alislamKey: string) => void;
  onOpenRule: (ruleId: string) => void;
}

type SurahSortKey = 'avgAsc' | 'avgDesc' | 'numberAsc' | 'versesDesc';

const SURAH_SORT_OPTIONS = [
  { value: 'avgAsc', label: 'Easiest First' },
  { value: 'avgDesc', label: 'Most Complex First' },
  { value: 'numberAsc', label: 'Surah 1 → 114' },
  { value: 'versesDesc', label: 'Most Verses' },
];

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
  const [showAllSurahs, setShowAllSurahs] = useState(false);

  const ruleMap = useMemo(() => buildRuleMap(rulesCatalog), [rulesCatalog]);

  const totalTargetVerses = curriculumIndex
    ? curriculumIndex.uniqueCurriculumVerses
    : 1382;

  const overallPercent =
    totalTargetVerses > 0
      ? Math.min(100, Math.round((completedVerseKeys.length / totalTargetVerses) * 1000) / 10)
      : 0;

  const totalRulesCount = rulesCatalog?.rules.length ?? 58;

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

  const visibleSurahs =
    showAllSurahs || surahQuery.trim().length > 0
      ? sortedSurahs
      : sortedSurahs.slice(0, 12);

  const progressJewel = getTierTheme(2);

  return (
    <div className="mx-auto max-w-6xl px-3.5 sm:px-6 lg:px-8 pt-2.5 sm:pt-4 pb-10 space-y-5 sm:space-y-7">
      {/* Electric Aurora Cobalt Progress Banner */}
      <section
        className="jewel-stage rounded-[28px] p-5 sm:p-8 text-white"
        style={{ backgroundImage: progressJewel.jewelGradient }}
      >
        <GeometricPattern variant="arch" color="#ffffff" opacity={0.11} />

        {/* Giant Editorial Arabic Calligraphic Watermark */}
        <span
          aria-hidden="true"
          dir="rtl"
          className="pointer-events-none select-none font-arabic absolute -top-4 -right-2 text-[140px] sm:text-[200px] leading-none text-white/[0.08]"
        >
          إِنْجَاز
        </span>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <MasteryRing
              percent={overallPercent}
              size={84}
              strokeWidth={7}
              progressColor="#ffffff"
              trackColor="rgba(255,255,255,0.2)"
              label={`${overallPercent}%`}
              sublabel="Course"
            />
            <div className="space-y-1">
              <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                Progress
              </h1>
              <p className="text-sm font-semibold text-white/85 tabular-nums">
                {completedVerseKeys.length.toLocaleString()} / {totalTargetVerses.toLocaleString()} verses · {masteredRuleIds.length} rules
              </p>
            </div>
          </div>

          <div className="self-start md:self-center">
            <GlassDialog alert>
              <GlassDialogTrigger
                size="md"
                material="clear"
                tint={0.14}
                className="!text-white data-[glass-tone=light]:!text-white data-[glass-tone=dark]:!text-white border-white/30 bg-black/25"
                icon={<RotateCcw />}
                iconPosition="start"
              >
                Reset
              </GlassDialogTrigger>
              <GlassDialogContent>
                <GlassDialogTitle>Reset local progress?</GlassDialogTitle>
                <GlassDialogDescription>
                  This clears all studied verses, saved bookmarks, and mastered rules stored on this
                  device.
                </GlassDialogDescription>
                <GlassDialogFooter>
                  <GlassDialogClose variant="quiet">Cancel</GlassDialogClose>
                  <GlassDialogClose
                    variant="destructive"
                    onClick={() => {
                      resetProgress();
                      toast('Local progress cleared');
                    }}
                  >
                    Reset Progress
                  </GlassDialogClose>
                </GlassDialogFooter>
              </GlassDialogContent>
            </GlassDialog>
          </div>
        </div>
      </section>

      {/* Luminous Bento Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="surface-card card-tint-emerald rounded-[22px] p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            Verses Read
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white tabular-nums">
            {completedVerseKeys.length.toLocaleString()}
            <span className="text-base font-bold text-zinc-400">
              /{totalTargetVerses.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="surface-card card-tint-sky rounded-[22px] p-4 sm:p-5 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-sky-300">
            <Award className="h-4 w-4" />
            Completion
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white tabular-nums">
            {overallPercent}%
          </div>
          <div className="duo-progress-track h-2.5 w-full">
            <div
              className="duo-progress-fill bg-gradient-to-r from-sky-400 to-blue-400"
              style={{ width: `${Math.max(overallPercent, completedVerseKeys.length > 0 ? 6 : 0)}%` }}
            />
          </div>
        </div>

        <div className="surface-card card-tint-amber rounded-[22px] p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-orange-300">
            <Bookmark className="h-4 w-4" />
            Saved Verses
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white tabular-nums">
            {bookmarkedVerseKeys.length}
          </div>
        </div>

        <div className="surface-card card-tint-violet rounded-[22px] p-4 sm:p-5 space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-violet-300">
            <BookOpen className="h-4 w-4" />
            Rules Mastered
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white tabular-nums">
            {masteredRuleIds.length}
            <span className="text-base font-bold text-zinc-400">/{totalRulesCount}</span>
          </div>
        </div>
      </section>

      {/* T1–T6 Luminous Progress Cards */}
      <section className="surface-card rounded-[24px] p-5 sm:p-6 space-y-4">
        <h2 className="text-base font-bold text-white pb-2 border-b border-white/[0.08]">
          T1–T6 Progress
        </h2>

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
                className={`surface-card ${theme.cardTint} rounded-[20px] p-4 space-y-2.5`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`g2-squircle flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-xs font-bold ${theme.iconBg}`}
                    >
                      T{tier.tier}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-white">
                        {tier.title}
                      </div>
                      <div className="text-[11px] font-medium text-zinc-400 tabular-nums">
                        {done.toLocaleString()} / {total.toLocaleString()} ({pct}%)
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenTier(tier.tier)}
                    className="apple-pill-btn shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:text-white cursor-pointer"
                  >
                    Open <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.1]">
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
        <div className="lg:col-span-7 surface-card rounded-[24px] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
            <h2 className="text-base font-bold text-white">Saved Verses</h2>
            <span className="rounded-full bg-orange-500/18 border border-orange-400/35 px-2.5 py-0.5 text-xs font-semibold text-orange-300 tabular-nums">
              {bookmarkedVerseKeys.length}
            </span>
          </div>

          {bookmarkedVerseKeys.length === 0 ? (
            <div className="py-8 text-center text-sm text-zinc-400">
              No verses saved yet.
            </div>
          ) : (
            <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
              {bookmarkedVerseKeys.map((key) => {
                const snap = verseSnapshots[key];
                const targetTier = snap?.tier ?? 1;
                return (
                  <div
                    key={key}
                    className="surface-vellum rounded-2xl p-3.5 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => onOpenVerse(targetTier, key)}
                      className="flex-1 min-w-0 text-left group cursor-pointer space-y-1"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-white/[0.10] border border-white/[0.14] text-white px-2 py-0.5 text-[11px] font-semibold tabular-nums">
                          {key}
                        </span>
                        {snap ? (
                          <>
                            <span className="text-xs font-semibold text-white group-hover:text-emerald-300 transition-colors">
                              {snap.surahName}
                            </span>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${getTierTheme(snap.tier).badge}`}>
                              T{snap.tier} · #{snap.rank}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs font-semibold text-zinc-300 group-hover:text-white transition-colors">
                            Open Verse
                          </span>
                        )}
                      </div>

                      {snap?.arabicText && (
                        <p
                          dir="rtl"
                          lang="ar"
                          className="font-arabic text-xl leading-[2.1] text-right text-white line-clamp-1"
                        >
                          {snap.arabicText}
                        </p>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        removeBookmarkByKey(key);
                        toast('Bookmark removed');
                      }}
                      aria-label={`Remove bookmark ${key}`}
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-rose-500/18 hover:text-rose-300 transition cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 surface-card rounded-[24px] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
            <h2 className="text-base font-bold text-white">Mastered Rules</h2>
            <span className="rounded-full bg-emerald-500/18 border border-emerald-400/30 px-2.5 py-0.5 text-xs font-semibold text-emerald-300 tabular-nums">
              {masteredRuleIds.length}
            </span>
          </div>

          {masteredRuleIds.length === 0 ? (
            <div className="py-8 text-center text-sm text-zinc-400">
              No rules marked mastered yet.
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
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition hover:brightness-110 cursor-pointer ${theme.badge}`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{rule?.title || formatRuleIdFallback(ruleId)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Surah Complexity Index with Dark Smoked-Glass Search + Sort Toolbar */}
      <section className="surface-card rounded-[24px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-white">
            Surahs by Complexity
          </h2>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="sm:w-64 relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-400" />
              <input
                type="search"
                value={surahQuery}
                onChange={(e) => setSurahQuery(e.target.value)}
                placeholder="Filter Surah..."
                aria-label="Filter Surahs"
                className="duo-input h-11 w-full pl-10 pr-3.5 text-sm text-white placeholder:font-semibold placeholder:text-zinc-400"
              />
            </div>

            <div className="sm:w-52">
              <select
                aria-label="Sort Surahs"
                value={surahSort}
                onChange={(e) => setSurahSort((e.target.value as SurahSortKey) || 'avgAsc')}
                className="duo-input h-11 w-full px-3.5 text-sm text-white cursor-pointer"
              >
                {SURAH_SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="surface-vellum overflow-x-auto rounded-2xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/[0.08] text-[11px] font-bold uppercase tracking-wider text-zinc-400 bg-white/[0.03]">
                <th className="py-3 pl-4 pr-2">#</th>
                <th className="py-3 px-2">Surah</th>
                <th className="py-3 px-2 hidden sm:table-cell">Period</th>
                <th className="py-3 px-2 text-right">Verses</th>
                <th className="py-3 px-3">Avg Complexity</th>
                <th className="py-3 pl-2 pr-4 text-right hidden md:table-cell">Easiest Rank</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06] text-xs">
              {visibleSurahs.map((surah) => {
                const estTier = estimateTierForComplexity(surah.minComplexity);
                const avgTheme = getTierTheme(estimateTierForComplexity(surah.avgComplexity));
                return (
                  <tr
                    key={surah.number}
                    onClick={() => onOpenTier(estTier, { surah: surah.number })}
                    className="hover:bg-emerald-500/[0.08] transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 pl-4 pr-2 font-semibold text-zinc-400 tabular-nums">
                      {surah.number}
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-baseline gap-2">
                        <span className="font-semibold text-white">{surah.name}</span>
                        <span dir="rtl" lang="ar" className="font-arabic text-base text-zinc-200">
                          {surah.arabicName}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-400">{surah.englishTitle}</div>
                    </td>
                    <td className="py-2.5 px-2 hidden sm:table-cell">
                      <span className="rounded-full bg-white/[0.07] border border-white/[0.10] px-2 py-0.5 text-[10px] font-medium text-zinc-300">
                        {surah.revelationType}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-zinc-200 tabular-nums">
                      {surah.verseCount}
                    </td>
                    <td className="py-2.5 px-3 min-w-[150px]">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/[0.1]">
                          <div
                            className={`h-full rounded-full ${avgTheme.bar}`}
                            style={{ width: `${Math.min(100, Math.max(4, surah.avgComplexity))}%` }}
                          />
                        </div>
                        <span className="font-semibold text-zinc-200 tabular-nums w-9 text-right">
                          {surah.avgComplexity.toFixed(1)}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right font-semibold text-emerald-300 tabular-nums hidden md:table-cell">
                      #{surah.easiestRank}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!surahQuery.trim() && sortedSurahs.length > 12 && (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setShowAllSurahs((v) => !v)}
              className="btn-3d btn-3d-dark px-5 py-2.5 text-xs"
            >
              {showAllSurahs ? 'Show fewer Surahs' : `Show all ${sortedSurahs.length} Surahs`}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
