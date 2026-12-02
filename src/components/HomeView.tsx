import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Play,
  RefreshCw,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useLearning } from '../context/LearningContext';
import { fetchTierData } from '../data/curriculumService';
import type {
  ArabicRulesCatalog,
  CurriculumIndex,
  SortedVerse,
  TierNumber,
} from '../types/grammar';
import { getColorTheme, getTierTheme } from '../utils/theme';
import { ArabicTextRenderer } from './ArabicTextRenderer';
import { BrandMark } from './BrandMark';

interface HomeViewProps {
  curriculumIndex: CurriculumIndex | null;
  rulesCatalog: ArabicRulesCatalog | null;
  onOpenTier: (tier: TierNumber) => void;
  onOpenVerse: (tier: TierNumber, alislamKey: string) => void;
  onOpenRule: (ruleId?: string) => void;
  onOpenProgress: () => void;
}

const ROMAN_STAGE: Record<TierNumber, string> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
};

export function HomeView({
  curriculumIndex,
  rulesCatalog,
  onOpenTier,
  onOpenVerse,
  onOpenRule,
  onOpenProgress,
}: HomeViewProps) {
  const {
    completedVerseKeys,
    completedByTier,
    masteredRuleIds,
    lastStudiedVerseKey,
    lastStudiedTier,
    verseSnapshots,
    showRepeatedBismillah,
    completedSet,
  } = useLearning();

  const [quickStartVerses, setQuickStartVerses] = useState<SortedVerse[]>([]);
  const [spotlightIndex, setSpotlightIndex] = useState(0);

  useEffect(() => {
    const tier1Summary = curriculumIndex?.tiers.find((t) => t.tier === 1);
    const samples = tier1Summary?.sampleVerses;
    if (
      Array.isArray(samples) &&
      samples.length > 0 &&
      samples[0] &&
      typeof samples[0].tier === 'number' &&
      samples[0].metrics &&
      typeof samples[0].metrics.wordCount === 'number'
    ) {
      setQuickStartVerses(samples.slice(0, 5));
      return;
    }

    let cancelled = false;
    fetchTierData(1)
      .then((data) => {
        if (cancelled) return;
        const filtered = data.verses.filter((v) => !v.isRepeatedBismillah).slice(0, 5);
        setQuickStartVerses(filtered);
      })
      .catch(() => {
        // Keep empty gracefully if tier-1 isn't ready yet
      });

    return () => {
      cancelled = true;
    };
  }, [curriculumIndex]);

  const spotlightRules = useMemo(() => {
    if (!rulesCatalog?.rules?.length) return [];
    const preferredIds = [
      'harakah_fathah',
      'harakah_shaddah',
      'tajweed_qalqalah',
      'tajweed_lam_shamsiyyah',
      'waqf_lazim',
      'nahw_inna_sisters',
    ];
    const picked = preferredIds
      .map((id) => rulesCatalog.rules.find((r) => r.id === id))
      .filter((r): r is NonNullable<typeof r> => Boolean(r));
    return picked.length > 0 ? picked : rulesCatalog.rules.slice(0, 8);
  }, [rulesCatalog]);

  const featuredRule =
    spotlightRules.length > 0
      ? spotlightRules[spotlightIndex % spotlightRules.length]
      : null;

  const totalCurriculumCount = curriculumIndex
    ? showRepeatedBismillah
      ? curriculumIndex.totalVerses
      : curriculumIndex.uniqueCurriculumVerses
    : 6236;

  const overallPercent =
    totalCurriculumCount > 0
      ? Math.min(100, Math.round((completedVerseKeys.length / totalCurriculumCount) * 1000) / 10)
      : 0;

  const lastSnapshot = lastStudiedVerseKey ? verseSnapshots[lastStudiedVerseKey] : null;
  const firstStarterVerse = quickStartVerses[0] ?? null;
  const activePreviewArabic = lastSnapshot?.arabicText || firstStarterVerse?.arabicText || 'فَكُّ رَقَبَةٍ';
  const activePreviewMeta = lastSnapshot
    ? `Surah ${lastSnapshot.surahName} · ${lastSnapshot.alislamKey}`
    : firstStarterVerse
      ? `Surah ${firstStarterVerse.surahName} · ${firstStarterVerse.alislamKey}`
      : 'Al-Balad · 90:14';
  const activePreviewMeaning =
    !lastSnapshot && firstStarterVerse?.translationEn
      ? firstStarterVerse.translationEn
      : 'Resume your reading & grammar lesson';

  const handlePrimaryStart = () => {
    if (lastStudiedVerseKey && lastStudiedTier) {
      onOpenVerse(lastStudiedTier, lastStudiedVerseKey);
    } else if (firstStarterVerse) {
      onOpenVerse(firstStarterVerse.tier, firstStarterVerse.alislamKey);
    } else {
      onOpenTier(1);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-7 lg:px-10 py-6 sm:py-9 space-y-9">
      {/* Mobile Brand Header */}
      <div className="flex items-center justify-between lg:hidden pt-safe">
        <div className="flex items-center gap-2.5">
          <BrandMark className="h-9 w-9" />
          <div>
            <div className="flex items-baseline gap-2">
              <span className="font-display text-lg font-semibold text-stone-900">
                Qawa&apos;id
              </span>
              <span dir="rtl" lang="ar" className="font-arabic text-base text-[#1e4d3b]">
                قَوَاعِد
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenProgress}
          className="glass-control rounded-full px-3 py-1.5 text-xs font-semibold text-stone-700"
        >
          {completedVerseKeys.length} read
        </button>
      </div>

      {/* Editorial Desk Hero */}
      <section className="glass-card rounded-[28px] p-6 sm:p-8 lg:p-9 relative overflow-hidden">
        {/* Quiet Arabic calligraphic watermark */}
        <div
          aria-hidden="true"
          dir="rtl"
          className="pointer-events-none select-none font-arabic text-[110px] sm:text-[150px] leading-none text-[#1e4d3b]/[0.045] absolute -left-3 -bottom-6"
        >
          اقْرَأْ
        </div>

        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-7 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-medium tracking-wide text-stone-500">
              Alislam.org Verse Numbering · 6,348 Verses Ordered Easiest to Most Complex
            </p>

            <h1 className="font-display text-3xl sm:text-[38px] font-semibold tracking-tight leading-[1.15] text-stone-900">
              Read the Quran slowly,
              <span className="block italic font-medium text-[#1e4d3b]">
                one grammatical layer at a time.
              </span>
            </h1>

            <p className="text-sm sm:text-[15px] leading-relaxed text-stone-600 max-w-lg">
              Begin with short two-word verses to master letters and harakat, then build naturally
              into Tajweed recitation, Quranic pause marks, morphology, and classical syntax.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handlePrimaryStart}
                className="inline-flex items-center gap-2 rounded-full bg-[#1e4d3b] px-6 py-3 text-sm font-semibold text-[#faf7f0] shadow-sm hover:bg-[#163a2c] active:scale-[0.98] transition cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                {lastStudiedVerseKey ? 'Continue Studying' : 'Begin First Verse'}
              </button>

              <button
                type="button"
                onClick={() => onOpenRule()}
                className="glass-control inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-medium text-stone-800 cursor-pointer"
              >
                <BookOpen className="h-4 w-4 text-[#1e4d3b]" />
                Script &amp; Rules Guide
              </button>
            </div>
          </div>

          {/* Right Column: Live Next-Verse Folio Preview */}
          <div className="lg:col-span-5">
            <button
              type="button"
              onClick={handlePrimaryStart}
              className="group w-full glass-vellum rounded-3xl p-5 sm:p-6 text-left space-y-4 hover:ring-1 hover:ring-[#1e4d3b]/25 transition cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span className="font-semibold text-[#1e4d3b]">
                  {lastStudiedVerseKey ? 'Where you left off' : 'Lesson No. 1'}
                </span>
                <span className="tabular-nums">{activePreviewMeta}</span>
              </div>

              <div className="py-1 border-y border-stone-900/[0.06]">
                <ArabicTextRenderer
                  text={activePreviewArabic}
                  fontScale="L"
                  highlightMode="clean"
                  align="center"
                />
              </div>

              <div className="flex items-center justify-between gap-3">
                <p className="text-xs font-medium text-stone-600 line-clamp-1">
                  {activePreviewMeaning}
                </p>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#1e4d3b] group-hover:translate-x-0.5 transition-transform" />
              </div>

              {/* Quiet Study Progress Footer */}
              <div className="pt-2 border-t border-stone-900/[0.06] space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-stone-500">
                  <span className="tabular-nums">
                    {completedVerseKeys.length.toLocaleString()} / {totalCurriculumCount.toLocaleString()} verses read
                  </span>
                  <span className="tabular-nums">
                    {masteredRuleIds.length} / {rulesCatalog?.rules.length ?? 51} rules
                  </span>
                </div>
                <div className="h-1 w-full overflow-hidden rounded-full bg-stone-900/[0.08]">
                  <div
                    className="h-full rounded-full bg-[#1e4d3b] transition-all duration-500"
                    style={{ width: `${Math.max(overallPercent > 0 ? 2 : 0, overallPercent)}%` }}
                  />
                </div>
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* Six-Stage Progression Syllabus */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-stone-900">
              Six Stages of Reading &amp; Grammar
            </h2>
            <p className="mt-0.5 text-sm text-stone-500">
              Every verse in the Quran ranked by phonetic, Tajweed, morphological, and syntactic complexity.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenTier(1)}
            className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold text-[#1e4d3b] hover:underline underline-offset-4 cursor-pointer shrink-0"
          >
            Browse all stages <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {(curriculumIndex?.tiers ?? []).map((tier) => {
            const theme = getTierTheme(tier.tier, tier.colorToken);
            const total = showRepeatedBismillah
              ? tier.verseCount
              : tier.uniqueVerseCount || tier.verseCount;
            const done = completedByTier[tier.tier] || 0;
            const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;

            return (
              <button
                key={tier.tier}
                type="button"
                onClick={() => onOpenTier(tier.tier)}
                className="group glass-card rounded-[24px] p-5 text-left flex flex-col justify-between gap-4 transition-all hover:-translate-y-0.5 cursor-pointer relative overflow-hidden"
              >
                {/* Thin organic pigment accent bar along top */}
                <div className={`absolute inset-x-0 top-0 h-[3px] opacity-75 ${theme.bar}`} />

                <div className="space-y-2.5 pt-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className={`font-display text-xs font-semibold px-2.5 py-0.5 rounded-full ${theme.badge}`}>
                      Stage {ROMAN_STAGE[tier.tier]}
                    </span>
                    <span dir="rtl" lang="ar" className="font-arabic text-lg text-stone-600">
                      {tier.arabicTitle}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-[17px] font-semibold text-stone-900 group-hover:text-[#1e4d3b] transition-colors">
                      {tier.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-stone-600 line-clamp-2">
                      {tier.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 pt-2 border-t border-stone-900/[0.06]">
                  <div className="flex items-center justify-between text-[11px] font-medium text-stone-500 tabular-nums">
                    <span>{total.toLocaleString()} verses</span>
                    <span>Score {tier.minScore}–{tier.maxScore}</span>
                  </div>
                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-stone-900/[0.08]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${theme.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Bottom Editorial Spread: First Verses + Grammar Note */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Starter Verses Ledger */}
        <div className="lg:col-span-7 glass-card rounded-[26px] p-5 sm:p-6 space-y-3">
          <div className="flex items-baseline justify-between gap-3 pb-2 border-b border-stone-900/[0.07]">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900">
                Gentlest Starting Verses
              </h2>
              <p className="text-xs text-stone-500">
                Two-word verses ideal for your first Arabic reading sessions
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenTier(1)}
              className="text-xs font-semibold text-[#1e4d3b] hover:underline underline-offset-4 cursor-pointer shrink-0"
            >
              See Stage I →
            </button>
          </div>

          {quickStartVerses.length === 0 ? (
            <div className="py-8 text-center text-sm text-stone-500">
              Loading starter verses...
            </div>
          ) : (
            <div className="divide-y divide-stone-900/[0.07]">
              {quickStartVerses.map((verse) => {
                const isDone = completedSet.has(verse.alislamKey);
                return (
                  <button
                    key={verse.alislamKey}
                    type="button"
                    onClick={() => onOpenVerse(verse.tier, verse.alislamKey)}
                    className="group flex w-full flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-3.5 px-2 -mx-2 rounded-2xl text-left hover:bg-[#faf7f0]/75 transition cursor-pointer"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="font-display text-xs font-semibold text-stone-400 tabular-nums w-6 pt-0.5 shrink-0">
                        {String(verse.uniqueRank ?? verse.rank).padStart(2, '0')}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-stone-900 group-hover:text-[#1e4d3b] transition-colors">
                            {verse.surahName}
                          </span>
                          <span className="text-[11px] font-medium text-stone-500 tabular-nums">
                            {verse.alislamKey}
                          </span>
                          {isDone && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-[#1e4d3b] shrink-0" />
                          )}
                        </div>
                        {verse.translationEn && (
                          <p className="mt-0.5 text-xs text-stone-600 line-clamp-1">
                            {verse.translationEn}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="sm:max-w-[46%] w-full shrink-0">
                      <ArabicTextRenderer
                        text={verse.arabicText}
                        fontScale="S"
                        highlightMode="clean"
                        align="right"
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Grammar Note of the Session */}
        <div className="lg:col-span-5 glass-card rounded-[26px] p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-baseline justify-between gap-2 pb-2 border-b border-stone-900/[0.07]">
            <div>
              <h2 className="font-display text-xl font-semibold text-stone-900">
                Grammar Note
              </h2>
              <p className="text-xs text-stone-500">From the 51-rule reference lexicon</p>
            </div>

            {spotlightRules.length > 1 && (
              <button
                type="button"
                onClick={() => setSpotlightIndex((i) => i + 1)}
                className="glass-control inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium text-stone-700 cursor-pointer"
                title="Show another grammar rule"
              >
                <RefreshCw className="h-3 w-3" />
                Next
              </button>
            )}
          </div>

          {featuredRule ? (
            <div className="space-y-4 flex-1 flex flex-col justify-between">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                        getColorTheme(featuredRule.colorToken).badge
                      }`}
                    >
                      {featuredRule.category} · Stage {ROMAN_STAGE[featuredRule.tier as TierNumber] ?? featuredRule.tier}
                    </span>
                    <h3 className="mt-2 font-display text-lg font-semibold text-stone-900">
                      {featuredRule.title}
                    </h3>
                  </div>
                  <div
                    dir="rtl"
                    lang="ar"
                    className="font-arabic text-2xl text-stone-800 shrink-0"
                  >
                    {featuredRule.arabicTitle}
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-stone-600">
                  {featuredRule.shortSummary}
                </p>

                {featuredRule.examples[0] && (
                  <div className="glass-vellum rounded-2xl p-4 space-y-1.5">
                    <div
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-2xl leading-[2.1] text-right text-stone-900"
                    >
                      {featuredRule.examples[0].arabic}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-xs text-stone-500 pt-1 border-t border-stone-900/[0.06]">
                      <span className="italic truncate">
                        {featuredRule.examples[0].transliteration}
                      </span>
                      <span className="font-semibold text-stone-600 tabular-nums shrink-0">
                        {featuredRule.examples[0].alislamKey}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onOpenRule(featuredRule.id)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-full bg-stone-900 px-4 py-2.5 text-xs font-semibold text-[#faf7f0] hover:bg-stone-800 transition cursor-pointer"
              >
                Read Full Explanation
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-stone-500">
              Loading grammar notes...
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
