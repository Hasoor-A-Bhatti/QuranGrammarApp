import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  GraduationCap,
  PlayCircle,
  RefreshCw,
  Sparkles,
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

interface HomeViewProps {
  curriculumIndex: CurriculumIndex | null;
  rulesCatalog: ArabicRulesCatalog | null;
  onOpenTier: (tier: TierNumber) => void;
  onOpenVerse: (tier: TierNumber, alislamKey: string) => void;
  onOpenRule: (ruleId?: string) => void;
  onOpenProgress: () => void;
}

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

  // Populate starter verses from curriculum-index sampleVerses (when full SortedVerse) or fallback to tier-1.json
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
      setQuickStartVerses(samples.slice(0, 6));
      return;
    }

    let cancelled = false;
    fetchTierData(1)
      .then((data) => {
        if (cancelled) return;
        const filtered = data.verses.filter((v) => !v.isRepeatedBismillah).slice(0, 6);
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
    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-8">
      {/* Hero & Continue Learning Split */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Hero Welcome Banner */}
        <div className="xl:col-span-7 glass-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-6 relative overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-16 -right-16 h-56 w-56 rounded-full bg-emerald-400/20 blur-3xl"
          />

          <div className="relative space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-500/12 px-3 py-1 text-xs font-bold text-emerald-800 ring-1 ring-emerald-500/25">
              <Sparkles className="h-3.5 w-3.5" />
              Alislam.org Verse Convention • All 6,348 Verses
            </div>

            <div className="space-y-1.5">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                Learn Quranic Arabic, one verse at a time.
              </h1>
              <p className="text-sm sm:text-[15px] leading-relaxed text-slate-600 max-w-xl">
                Progress systematically from short foundational verses with basic{' '}
                <span className="font-semibold text-slate-800">Harakat</span> to{' '}
                <span className="font-semibold text-slate-800">Tajweed</span>,{' '}
                <span className="font-semibold text-slate-800">Waqf</span> punctuation,{' '}
                <span className="font-semibold text-slate-800">Sarf</span>, and advanced{' '}
                <span className="font-semibold text-slate-800">Nahw</span> syntax.
              </p>
            </div>
          </div>

          <div className="relative flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handlePrimaryStart}
              className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 px-5 py-3 text-sm font-bold text-white shadow-lg shadow-emerald-600/25 hover:from-emerald-700 hover:to-teal-700 active:scale-[0.98] transition cursor-pointer"
            >
              <PlayCircle className="h-4.5 w-4.5" />
              {lastStudiedVerseKey ? 'Continue Learning' : 'Start Lesson #1'}
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => onOpenRule()}
              className="glass-control inline-flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold text-slate-800 active:scale-[0.98] transition cursor-pointer"
            >
              <BookOpen className="h-4 w-4 text-emerald-700" />
              Rules &amp; Alphabet Lexicon
            </button>
          </div>
        </div>

        {/* Continue / Mastery Snapshot Card */}
        <div className="xl:col-span-5 glass-card rounded-3xl p-6 flex flex-col justify-between gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                {lastSnapshot ? 'Resume Last Verse' : 'Your Study Studio'}
              </div>
              <h2 className="mt-1 text-lg font-extrabold text-slate-900">
                {lastSnapshot
                  ? `${lastSnapshot.surahName} (${lastSnapshot.alislamKey})`
                  : 'Ready for Tier 1 Foundations'}
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenProgress}
              className="rounded-xl bg-white/75 px-3 py-1.5 text-xs font-bold text-emerald-700 ring-1 ring-slate-900/[0.08] hover:bg-white transition cursor-pointer"
            >
              Progress
            </button>
          </div>

          {lastSnapshot ? (
            <button
              type="button"
              onClick={() => onOpenVerse(lastSnapshot.tier, lastSnapshot.alislamKey)}
              className="group rounded-2xl bg-white/70 p-4 text-right ring-1 ring-slate-900/[0.07] hover:bg-white transition cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-slate-500 mb-2">
                <span className={`rounded-full px-2.5 py-0.5 font-bold ${getTierTheme(lastSnapshot.tier).badge}`}>
                  Tier {lastSnapshot.tier} • Rank #{lastSnapshot.rank}
                </span>
                <span className="inline-flex items-center gap-1 text-emerald-700 font-bold group-hover:translate-x-0.5 transition-transform">
                  Open Lesson <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
              <p
                dir="rtl"
                lang="ar"
                className="font-arabic text-2xl leading-[2.3] text-slate-900 line-clamp-2"
              >
                {lastSnapshot.arabicText}
              </p>
            </button>
          ) : (
            <div className="rounded-2xl bg-white/65 p-4 ring-1 ring-slate-900/[0.06] space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-600">
                <span>Curriculum Coverage</span>
                <span className="text-emerald-700 tabular-nums">{overallPercent}%</span>
              </div>
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/[0.08]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                  style={{ width: `${Math.max(overallPercent, completedVerseKeys.length > 0 ? 2 : 0)}%` }}
                />
              </div>
              <p className="text-xs text-slate-500">
                Begin with the shortest, clearest verses in Tier 1 and build fluency naturally.
              </p>
            </div>
          )}

          {/* Mini Metrics Row */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-white/70 p-3 ring-1 ring-slate-900/[0.06]">
              <div className="text-[11px] font-semibold text-slate-500">Studied</div>
              <div className="mt-0.5 text-lg font-extrabold text-slate-900 tabular-nums">
                {completedVerseKeys.length.toLocaleString()}
              </div>
            </div>
            <div className="rounded-2xl bg-white/70 p-3 ring-1 ring-slate-900/[0.06]">
              <div className="text-[11px] font-semibold text-slate-500">Rules</div>
              <div className="mt-0.5 text-lg font-extrabold text-slate-900 tabular-nums">
                {masteredRuleIds.length}
                <span className="text-xs font-semibold text-slate-400">
                  /{rulesCatalog?.rules.length ?? 41}
                </span>
              </div>
            </div>
            <div className="rounded-2xl bg-white/70 p-3 ring-1 ring-slate-900/[0.06]">
              <div className="text-[11px] font-semibold text-slate-500">Verses</div>
              <div className="mt-0.5 text-lg font-extrabold text-slate-900 tabular-nums">
                {totalCurriculumCount.toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6-Tier Progressive Curriculum Grid */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-emerald-700">
              <GraduationCap className="h-4 w-4" />
              Structured Progression
            </div>
            <h2 className="mt-0.5 text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
              Six-Tier Grammar &amp; Reading Path
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onOpenTier(1)}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
          >
            Browse Path <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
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
                className="group glass-card rounded-3xl p-5 text-left flex flex-col justify-between gap-4 transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-extrabold shadow-md ${theme.iconBg}`}
                      >
                        T{tier.tier}
                      </div>
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Score {tier.minScore} – {tier.maxScore}
                        </div>
                        <h3 className="text-base font-extrabold text-slate-900 group-hover:text-emerald-800 transition-colors">
                          {tier.title}
                        </h3>
                      </div>
                    </div>
                    <span
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-base font-bold text-slate-600 shrink-0"
                    >
                      {tier.arabicTitle}
                    </span>
                  </div>

                  <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600 line-clamp-2">
                    {tier.description}
                  </p>
                </div>

                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className={`rounded-full px-2.5 py-0.5 font-bold ${theme.badge}`}>
                      {total.toLocaleString()} verses
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      {done} / {total} studied
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-900/[0.07]">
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

      {/* Bottom Split: Quick Start Easiest Verses + Featured Arabic Rule Spotlight */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Quick Start Easiest Verses */}
        <div className="lg:col-span-7 glass-card rounded-3xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700">
                <Compass className="h-3.5 w-3.5" />
                Quick Start
              </div>
              <h2 className="mt-0.5 text-lg font-extrabold text-slate-900">
                Easiest Starter Verses
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onOpenTier(1)}
              className="text-xs font-bold text-emerald-700 hover:text-emerald-800 cursor-pointer"
            >
              View Tier 1 →
            </button>
          </div>

          {quickStartVerses.length === 0 ? (
            <div className="rounded-2xl bg-white/60 p-6 text-center text-sm text-slate-500 ring-1 ring-slate-900/[0.06]">
              Starter verses will appear here as soon as Tier 1 data is loaded.
            </div>
          ) : (
            <div className="space-y-2.5">
              {quickStartVerses.map((verse) => {
                const isDone = completedSet.has(verse.alislamKey);
                return (
                  <button
                    key={verse.alislamKey}
                    type="button"
                    onClick={() => onOpenVerse(verse.tier, verse.alislamKey)}
                    className="group flex w-full flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white/75 p-3.5 text-left ring-1 ring-slate-900/[0.07] hover:bg-white hover:shadow-sm transition cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-xs font-extrabold text-emerald-800 tabular-nums">
                        #{verse.uniqueRank ?? verse.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-bold text-slate-900 group-hover:text-emerald-800">
                            {verse.surahName}
                          </span>
                          <span className="rounded-md bg-slate-900/[0.06] px-1.5 py-0.5 text-[11px] font-bold text-slate-600 tabular-nums">
                            {verse.alislamKey}
                          </span>
                          {isDone && (
                            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        <div className="text-[11px] font-medium text-slate-500">
                          {verse.metrics.wordCount} words • Score {verse.complexityScore.toFixed(1)}
                        </div>
                        {verse.translationEn && (
                          <div className="mt-0.5 truncate text-xs font-medium text-slate-600">
                            {verse.translationEn}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="sm:max-w-[55%] w-full">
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

        {/* Featured Arabic Rule Spotlight */}
        <div className="lg:col-span-5 glass-card rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700">
                <BookOpen className="h-3.5 w-3.5" />
                Rule Spotlight
              </div>
              <h2 className="mt-0.5 text-lg font-extrabold text-slate-900">
                Master Key Grammar Rules
              </h2>
            </div>

            {spotlightRules.length > 1 && (
              <button
                type="button"
                onClick={() => setSpotlightIndex((i) => i + 1)}
                className="glass-control inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-700 cursor-pointer"
                title="Show next rule"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Next
              </button>
            )}
          </div>

          {featuredRule ? (
            <div className="flex-1 flex flex-col justify-between gap-4">
              <div className="rounded-2xl bg-white/75 p-4 ring-1 ring-slate-900/[0.07] space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                          getColorTheme(featuredRule.colorToken).badge
                        }`}
                      >
                        {featuredRule.category}
                      </span>
                      <span className="rounded-full bg-slate-900/[0.06] px-2 py-0.5 text-[11px] font-bold text-slate-600">
                        Tier {featuredRule.tier}
                      </span>
                    </div>
                    <h3 className="text-base font-extrabold text-slate-900">
                      {featuredRule.title}
                    </h3>
                  </div>

                  <div className="flex flex-col items-end shrink-0">
                    <span
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-xl font-bold text-slate-800"
                    >
                      {featuredRule.arabicTitle}
                    </span>
                    {featuredRule.symbol && (
                      <span
                        dir="rtl"
                        className="mt-1 rounded-lg bg-slate-900/[0.06] px-2 py-0.5 font-arabic text-base text-slate-700"
                      >
                        {featuredRule.symbol}
                      </span>
                    )}
                  </div>
                </div>

                <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600">
                  {featuredRule.shortSummary}
                </p>

                {featuredRule.examples?.[0] && (
                  <div className="rounded-xl bg-slate-50/90 p-3 ring-1 ring-slate-900/[0.06] space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                      <span>Quranic Example</span>
                      <span className="font-bold text-slate-700">
                        {featuredRule.examples[0].alislamKey}
                      </span>
                    </div>
                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-xl leading-[2.2] text-right text-slate-900"
                    >
                      {featuredRule.examples[0].arabic}
                    </p>
                    <p className="text-xs italic text-slate-600">
                      {featuredRule.examples[0].transliteration} —{' '}
                      <span className="not-italic text-slate-500">
                        {featuredRule.examples[0].meaning}
                      </span>
                    </p>
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenRule(featuredRule.id)}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-900 px-4 py-2.5 text-xs sm:text-sm font-bold text-white shadow-sm hover:bg-slate-800 transition cursor-pointer"
                >
                  Read Full Explanation
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onOpenRule()}
                  className="glass-control inline-flex items-center justify-center rounded-2xl px-4 py-2.5 text-xs sm:text-sm font-bold text-slate-700 cursor-pointer"
                >
                  All Rules
                </button>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl bg-white/60 p-6 text-center text-sm text-slate-500 ring-1 ring-slate-900/[0.06]">
              Arabic rules lexicon is loading...
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
