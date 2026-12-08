import {
  ArrowRight,
  Award,
  Bookmark,
  BookOpen,
  CheckCircle2,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useMemo, useState, type CSSProperties } from 'react';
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
import { BlurText, DitherProgressDonut, SearchExpand, type DitherTierSlice } from './amicro';
import { GlassBadge, GlassButton, GlassCard, GlassSlideToConfirm } from './liquid-glass';
import { GlassSelect } from './liquid-glass/glass-select';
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

  return (
    <div className="mx-auto max-w-6xl px-3.5 sm:px-6 lg:px-8 pt-2.5 sm:pt-4 pb-10 space-y-5 sm:space-y-7">
      {/* Pure Apple WebGL2 Liquid Glass Progress Hero */}
      <GlassCard
        material="tinted"
        blur={8}
        style={{ '--stagger-i': 0 } as CSSProperties}
        className="apple-stagger-item glass-card-surface relative rounded-[28px] p-5 sm:p-8 text-white border border-white/22"
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden="true">
          <GeometricPattern variant="arch" color="#ffffff" opacity={0.09} />
          <span
            dir="rtl"
            className="apple-calligraphy-float select-none font-arabic absolute -top-4 -right-2 text-[140px] sm:text-[200px] leading-none text-white/[0.07]"
          >
            إِنْجَاز
          </span>
        </div>

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <MasteryRing
              percent={overallPercent}
              size={84}
              strokeWidth={7}
              progressColor="#7c3aed"
              trackColor="rgba(255,255,255,0.18)"
              label={`${overallPercent}%`}
              sublabel="Course"
            />
            <div className="space-y-1.5">
              <GlassBadge
                speed={0.28}
                className="!h-[24px] !w-[88px] !bg-[#7c3aed] text-white"
              >
                Mastery
              </GlassBadge>
              <h1 className="font-editorial text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                <BlurText text="Progress" />
              </h1>
              <p className="text-sm font-semibold text-white/75 tabular-nums">
                {completedVerseKeys.length.toLocaleString()} / {totalTargetVerses.toLocaleString()} verses · {masteredRuleIds.length} rules
              </p>
            </div>
          </div>

          <div className="self-start md:self-center">
            <GlassDialog alert>
              <GlassDialogTrigger
                size="md"
                material="tinted"
                className="bg-white !text-[#050816]"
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
                <div className="py-2">
                  <GlassSlideToConfirm
                    size="sm"
                    fillClassName="bg-[#7c3aed] text-white"
                    pendingLabel="Clearing"
                    successLabel="Cleared"
                    hint
                    shimmer
                    onConfirm={() => {
                      resetProgress();
                      toast('Local progress cleared');
                    }}
                  >
                    Slide to reset all progress
                  </GlassSlideToConfirm>
                </div>
                <GlassDialogFooter>
                  <GlassDialogClose variant="quiet">Cancel</GlassDialogClose>
                </GlassDialogFooter>
              </GlassDialogContent>
            </GlassDialog>
          </div>
        </div>
      </GlassCard>

      {/* Real WebGL2 Liquid Glass Summary Strip — Strict 3-Colour Accents */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <GlassCard material="tinted" blur={8} style={{ '--stagger-i': 1 } as CSSProperties} className="apple-stagger-item apple-card-hover glass-card-surface rounded-[24px] p-4 sm:p-5 space-y-1.5 text-white border border-white/22">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-white/90">
            <CheckCircle2 className="h-4 w-4 text-[#7c3aed]" />
            Verses Read
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white tabular-nums">
            {completedVerseKeys.length.toLocaleString()}
            <span className="text-base font-bold text-white/70">
              /{totalTargetVerses.toLocaleString()}
            </span>
          </div>
        </GlassCard>

        <GlassCard material="tinted" blur={8} style={{ '--stagger-i': 2 } as CSSProperties} className="apple-stagger-item apple-card-hover glass-card-surface rounded-[24px] p-4 sm:p-5 space-y-2 text-white border border-white/22">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-white/90">
            <Award className="h-4 w-4 text-[#7c3aed]" />
            Completion
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white tabular-nums">
            {overallPercent}%
          </div>
          <div className="duo-progress-track h-2.5 w-full">
            <div
              className="duo-progress-fill bg-[#7c3aed]"
              style={{ width: `${Math.max(overallPercent, completedVerseKeys.length > 0 ? 6 : 0)}%` }}
            />
          </div>
        </GlassCard>

        <GlassCard material="tinted" blur={8} style={{ '--stagger-i': 3 } as CSSProperties} className="apple-stagger-item apple-card-hover glass-card-surface rounded-[24px] p-4 sm:p-5 space-y-1.5 text-white border border-white/22">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-white/90">
            <Bookmark className="h-4 w-4 text-[#7c3aed]" />
            Saved Verses
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white tabular-nums">
            {bookmarkedVerseKeys.length}
          </div>
        </GlassCard>

        <GlassCard material="tinted" blur={8} style={{ '--stagger-i': 4 } as CSSProperties} className="apple-stagger-item apple-card-hover glass-card-surface rounded-[24px] p-4 sm:p-5 space-y-1.5 text-white border border-white/22">
          <div className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wide text-white/90">
            <BookOpen className="h-4 w-4 text-white" />
            Rules Mastered
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white tabular-nums">
            {masteredRuleIds.length}
            <span className="text-base font-bold text-white/70">/{totalRulesCount}</span>
          </div>
        </GlassCard>
      </section>

      {/* Amicro Interactive Pixelated Dither Donut Mastery Chart */}
      {(curriculumIndex?.tiers?.length ?? 0) > 0 && (
        <DitherProgressDonut
          slices={(curriculumIndex?.tiers ?? []).map<DitherTierSlice>((t) => ({
            tier: t.tier,
            label: t.title.split('&')[0].trim(),
            done: completedByTier[t.tier] || 0,
            total: showRepeatedBismillah ? t.verseCount : t.uniqueVerseCount || t.verseCount,
          }))}
          onSelectTier={(tier) => onOpenTier(tier)}
        />
      )}

      {/* T1–T6 Progress Cards */}
      <GlassCard
        material="tinted"
        blur={8}
        className="glass-card-surface rounded-[26px] p-5 sm:p-6 space-y-4 text-white border border-white/22"
      >
        <h2 className="text-base font-bold text-white pb-2 border-b border-white/15">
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
                className="surface-vellum rounded-[20px] p-4 space-y-2.5"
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
                      <div className="text-[11px] font-medium text-white/75 tabular-nums">
                        {done.toLocaleString()} / {total.toLocaleString()} ({pct}%)
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenTier(tier.tier)}
                    className="apple-pill-btn shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-white/85 hover:text-white cursor-pointer"
                  >
                    Open <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${theme.bar}`}
                    style={{ width: `${Math.max(pct, done > 0 ? 2 : 0)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </GlassCard>

      {/* Saved Verses + Mastered Rules */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <GlassCard
          material="tinted"
          blur={8}
          className="lg:col-span-7 glass-card-surface rounded-[26px] p-5 sm:p-6 space-y-4 text-white border border-white/22"
        >
          <div className="flex items-center justify-between pb-2 border-b border-white/15">
            <h2 className="text-base font-bold text-white">Saved Verses</h2>
            <span className="rounded-full bg-[#7c3aed] px-2.5 py-0.5 text-xs font-semibold text-white tabular-nums">
              {bookmarkedVerseKeys.length}
            </span>
          </div>

          {bookmarkedVerseKeys.length === 0 ? (
            <div className="py-8 text-center text-sm text-white/75">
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
                        <span className="rounded-md bg-white/10 border border-white/20 text-white px-2 py-0.5 text-[11px] font-semibold tabular-nums">
                          {key}
                        </span>
                        {snap ? (
                          <>
                            <span className="text-xs font-semibold text-white group-hover:underline decoration-[#7c3aed] decoration-2 underline-offset-4 transition-colors">
                              {snap.surahName}
                            </span>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${getTierTheme(snap.tier).badge}`}>
                              T{snap.tier} · #{snap.rank}
                            </span>
                          </>
                        ) : (
                          <span className="text-xs font-semibold text-white/80 group-hover:text-white transition-colors">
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
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-white/70 hover:bg-[#7c3aed] hover:text-white transition cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>

        <GlassCard
          material="tinted"
          blur={8}
          className="lg:col-span-5 glass-card-surface rounded-[26px] p-5 sm:p-6 space-y-4 text-white border border-white/22"
        >
          <div className="flex items-center justify-between pb-2 border-b border-white/15">
            <h2 className="text-base font-bold text-white">Mastered Rules</h2>
            <span className="rounded-full bg-[#7c3aed] px-2.5 py-0.5 text-xs font-semibold text-white tabular-nums">
              {masteredRuleIds.length}
            </span>
          </div>

          {masteredRuleIds.length === 0 ? (
            <div className="py-8 text-center text-sm text-white/75">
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
        </GlassCard>
      </section>

      {/* Surah Complexity Index with Frosted Glass Search + Sort Toolbar */}
      <section className="surface-card rounded-[24px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-white">
            Surahs by Complexity
          </h2>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="sm:w-64">
              <SearchExpand
                value={surahQuery}
                onChange={setSurahQuery}
                placeholder="Filter Surah..."
                ariaLabel="Filter Surahs"
                defaultExpanded
              />
            </div>

            <div className="sm:w-52">
              <GlassSelect
                value={surahSort}
                onValueChange={(next) => setSurahSort((next as SurahSortKey) || 'avgAsc')}
                placeholder="Sort Surahs"
                options={SURAH_SORT_OPTIONS}
              />
            </div>
          </div>
        </div>

        <div className="surface-vellum overflow-x-auto rounded-2xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-white/15 text-[11px] font-bold uppercase tracking-wider text-white/75 bg-white/[0.04]">
                <th className="py-3 pl-4 pr-2">#</th>
                <th className="py-3 px-2">Surah</th>
                <th className="py-3 px-2 hidden sm:table-cell">Period</th>
                <th className="py-3 px-2 text-right">Verses</th>
                <th className="py-3 px-3">Avg Complexity</th>
                <th className="py-3 pl-2 pr-4 text-right hidden md:table-cell">Easiest Rank</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.08] text-xs">
              {visibleSurahs.map((surah) => {
                const estTier = estimateTierForComplexity(surah.minComplexity);
                return (
                  <tr
                    key={surah.number}
                    onClick={() => onOpenTier(estTier, { surah: surah.number })}
                    className="hover:bg-white/[0.07] transition-colors cursor-pointer"
                  >
                    <td className="py-2.5 pl-4 pr-2 font-semibold text-white/75 tabular-nums">
                      {surah.number}
                    </td>
                    <td className="py-2.5 px-2">
                      <div className="flex items-baseline gap-2">
                        <span className="font-semibold text-white">{surah.name}</span>
                        <span dir="rtl" lang="ar" className="font-arabic text-base text-white/90">
                          {surah.arabicName}
                        </span>
                      </div>
                      <div className="text-[11px] text-white/75">{surah.englishTitle}</div>
                    </td>
                    <td className="py-2.5 px-2 hidden sm:table-cell">
                      <span className="rounded-full bg-white/10 border border-white/18 px-2 py-0.5 text-[10px] font-semibold text-white/90">
                        {surah.revelationType}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-right font-semibold text-white/90 tabular-nums">
                      {surah.verseCount}
                    </td>
                    <td className="py-2.5 px-3 min-w-[150px]">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/15">
                          <div
                            className="h-full rounded-full bg-[#7c3aed]"
                            style={{ width: `${Math.min(100, Math.max(4, surah.avgComplexity))}%` }}
                          />
                        </div>
                        <span className="font-semibold text-white/90 tabular-nums w-9 text-right">
                          {surah.avgComplexity.toFixed(1)}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right tabular-nums hidden md:table-cell">
                      <span className="inline-flex rounded-full bg-[#7c3aed] px-2.5 py-0.5 text-[11px] font-bold text-white">
                        #{surah.easiestRank}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {!surahQuery.trim() && sortedSurahs.length > 12 && (
          <div className="flex justify-center pt-1">
            <GlassButton
              size="md"
              material="tinted"
              className="bg-[#7c3aed] !text-white"
              onClick={() => setShowAllSurahs((v) => !v)}
            >
              {showAllSurahs ? 'Show fewer Surahs' : `Show all ${sortedSurahs.length} Surahs`}
            </GlassButton>
          </div>
        )}
      </section>
    </div>
  );
}
