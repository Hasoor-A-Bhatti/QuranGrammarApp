import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Play,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLearning } from '../context/LearningContext';
import { fetchTierData } from '../data/curriculumService';
import type {
  ArabicRulesCatalog,
  CurriculumIndex,
  SortedVerse,
  TierNumber,
} from '../types/grammar';
import { getTierTheme } from '../utils/theme';
import { ArabicTextRenderer } from './ArabicTextRenderer';
import { GeometricPattern, MasteryRing } from './GeometricPattern';
import {
  GlassActionButton,
  GlassButton,
  GlassCard,
} from './liquid-glass';

interface HomeViewProps {
  curriculumIndex: CurriculumIndex | null;
  rulesCatalog: ArabicRulesCatalog | null;
  onOpenTier: (tier: TierNumber) => void;
  onOpenVerse: (tier: TierNumber, alislamKey: string) => void;
  onOpenRule: (ruleId?: string) => void;
  onOpenProgress: () => void;
}

const TIER_WORD_RANGE: Record<TierNumber, string> = {
  1: '2–6 words',
  2: '2–8 words',
  3: '3–11 words',
  4: '4–14 words',
  5: '4–17 words',
  6: '4–20 words',
};

export function HomeView({
  curriculumIndex,
  onOpenTier,
  onOpenVerse,
  onOpenRule,
}: HomeViewProps) {
  const {
    completedByTier,
    lastStudiedVerseKey,
    lastStudiedTier,
    verseSnapshots,
    completedSet,
  } = useLearning();

  const [quickStartVerses, setQuickStartVerses] = useState<SortedVerse[]>([]);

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
        setQuickStartVerses(data.verses.slice(0, 5));
      })
      .catch(() => {
        // Keep empty gracefully if tier-1 isn't ready yet
      });

    return () => {
      cancelled = true;
    };
  }, [curriculumIndex]);

  const activeTierNum: TierNumber = lastStudiedTier ?? 1;
  const activeTierSummary =
    curriculumIndex?.tiers.find((t) => t.tier === activeTierNum) ??
    curriculumIndex?.tiers[0] ??
    null;
  const activeLesson = activeTierSummary?.lessons?.[0] ?? null;
  const activeTheme = getTierTheme(activeTierNum, activeTierSummary?.colorToken);

  const activeTierTotal = activeTierSummary?.uniqueVerseCount || activeTierSummary?.verseCount || 95;
  const activeTierDone = completedByTier[activeTierNum] || 0;
  const activeTierPct =
    activeTierTotal > 0 ? Math.min(100, Math.round((activeTierDone / activeTierTotal) * 100)) : 0;

  // Validate snapshot so stale ultra-long verses from older curriculum versions never stretch the card
  const rawSnapshot = lastStudiedVerseKey ? verseSnapshots[lastStudiedVerseKey] : null;
  const snapshotWordCount = rawSnapshot?.arabicText
    ? rawSnapshot.arabicText.trim().split(/\s+/).length
    : 0;
  const useSnapshot = Boolean(rawSnapshot && snapshotWordCount > 0 && snapshotWordCount <= 12);

  const firstStarterVerse = quickStartVerses[0] ?? null;
  const activePreviewArabic = useSnapshot
    ? rawSnapshot!.arabicText
    : firstStarterVerse?.arabicText || 'ٱللَّهُ ٱلصَّمَدُ';
  const activePreviewWordCount = activePreviewArabic.trim().split(/\s+/).length;
  const activePreviewMeta = useSnapshot
    ? `${rawSnapshot!.surahName} · ${rawSnapshot!.alislamKey}`
    : firstStarterVerse
      ? `${firstStarterVerse.surahName} · ${firstStarterVerse.alislamKey}`
      : 'Al-Ikhlas · 112:3';
  const activePreviewMeaning = useSnapshot
    ? 'Continue where you left off'
    : firstStarterVerse?.translationEn || 'Allāh, the Eternal Refuge.';

  const handlePrimaryStart = () => {
    if (useSnapshot && lastStudiedVerseKey && lastStudiedTier) {
      onOpenVerse(lastStudiedTier, lastStudiedVerseKey);
    } else if (firstStarterVerse) {
      onOpenVerse(firstStarterVerse.tier, firstStarterVerse.alislamKey);
    } else {
      onOpenTier(1);
    }
  };

  const t1FirstLesson = curriculumIndex?.tiers.find((t) => t.tier === 1)?.lessons?.[0] ?? null;

  return (
    <div className="mx-auto max-w-6xl px-3.5 sm:px-6 lg:px-8 pt-2.5 sm:pt-4 pb-10 space-y-7 sm:space-y-10">
      {/* 1. Active Course Stage — Deep Architectural Jewel Canvas + Real WebGL2 Liquid Glass Controls */}
      <section
        className="jewel-stage rounded-[26px] sm:rounded-[30px] p-5 sm:p-9 lg:p-10 text-white"
        style={{ backgroundImage: activeTheme.jewelGradient }}
      >
        <GeometricPattern variant={activeTheme.patternVariant} color="#ffffff" opacity={0.14} />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-9 items-center">
          {/* Left: Current Course & Lesson Briefing */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[10.5px] sm:text-[11px] font-bold uppercase tracking-wider text-white ring-1 ring-white/25">
                <Sparkles className="h-3 w-3 text-amber-300" />
                {useSnapshot ? `Continue · Tier ${activeTierNum}` : 'Start Course · Tier 1'}
              </span>
              {activeLesson?.textbookRefs?.[0] && (
                <span className="rounded-full bg-black/20 px-2.5 sm:px-3 py-1 text-[10.5px] sm:text-[11px] font-medium text-white/85 ring-1 ring-white/15">
                  {activeLesson.textbookRefs.join(' · ')}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3.5 sm:gap-5">
              <MasteryRing
                percent={activeTierPct}
                size={64}
                strokeWidth={5.5}
                progressColor="#6ee7b7"
                trackColor="rgba(255,255,255,0.18)"
                label={`${activeTierPct}%`}
                sublabel={`T${activeTierNum}`}
              />
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-emerald-200/90 truncate">
                  {activeTierSummary?.title || 'Reading, Script & First Sentences'}
                </p>
                <h1 className="text-[21px] sm:text-3xl lg:text-[34px] font-extrabold tracking-tight leading-[1.15] text-white">
                  {activeLesson
                    ? `Lesson ${activeLesson.lessonNumber}: ${activeLesson.title}`
                    : 'First Complete Verses & Harakat'}
                </h1>
              </div>
            </div>

            <p className="text-sm sm:text-[15px] leading-relaxed text-white/80 max-w-xl">
              {activeLesson?.objective ||
                'Read complete, short vocalized Quranic sentences from day one — built directly from classical Arabic grammar textbooks.'}
            </p>

            {/* Unified 48px WebGL2 Liquid Glass Action Row over rich emerald/gold geometry */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <GlassActionButton
                material="tinted"
                className="bg-white text-slate-950"
                pendingLabel="Opening"
                successLabel="Ready"
                resetAfter={900}
                onAction={handlePrimaryStart}
              >
                {useSnapshot ? 'Continue Lesson' : 'Start Lesson 1'}
              </GlassActionButton>

              <GlassButton
                size="lg"
                material="clear"
                tint={0.14}
                className="!text-white data-[glass-tone=light]:!text-white data-[glass-tone=dark]:!text-white border-white/30 bg-white/15"
                icon={<Compass />}
                iconPosition="start"
                onClick={() => onOpenTier(activeTierNum)}
              >
                Browse Courses
              </GlassButton>
            </div>
          </div>

          {/* Right: Signature Floating WebGL2 GlassCard over Jewel Geometric Art */}
          <div className="lg:col-span-5">
            <GlassCard className="rounded-[26px] p-6" tint={0.86} blur={5}>
              <button
                type="button"
                onClick={handlePrimaryStart}
                className="group w-full text-left space-y-4 cursor-pointer outline-none"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-bold text-emerald-700">
                    <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                      <Play className="h-2.5 w-2.5 fill-current ml-0.5" />
                    </span>
                    {useSnapshot ? 'Up Next' : 'Verse #1'}
                  </span>
                  <span className="rounded-full bg-slate-900/[0.06] px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
                    {activePreviewMeta} · {activePreviewWordCount}w
                  </span>
                </div>

                {/* Clamped focal verse so card stays compact & sculptural */}
                <div className="py-3 min-h-[84px] flex items-center justify-center">
                  <div className="w-full line-clamp-2 overflow-hidden">
                    <ArabicTextRenderer
                      text={activePreviewArabic}
                      fontScale={activePreviewWordCount <= 4 ? 'XL' : activePreviewWordCount <= 8 ? 'M' : 'S'}
                      highlightMode="clean"
                      align="center"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-3.5 border-t border-slate-900/[0.08]">
                  <p className="text-xs sm:text-[13px] font-medium text-slate-700 line-clamp-1">
                    {activePreviewMeaning}
                  </p>
                  <ArrowRight className="h-4 w-4 shrink-0 text-emerald-600 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* 2. Your 6-Tier Course Journey — Babbel-Style Architectural Jewel Course Covers */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-700">
              Guided Curriculum
            </p>
            <h2 className="mt-0.5 text-2xl font-extrabold tracking-tight text-slate-900">
              6 Courses · From First Vowels to Classical Syntax
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onOpenTier(1)}
            className="hidden sm:inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-700 hover:text-emerald-800 cursor-pointer shrink-0"
          >
            Open Courses <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(curriculumIndex?.tiers ?? []).map((tier) => {
            const theme = getTierTheme(tier.tier, tier.colorToken);
            const total = tier.uniqueVerseCount || tier.verseCount;
            const done = completedByTier[tier.tier] || 0;
            const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
            const lessonCount = tier.lessons?.length ?? 6;
            const wordRange = TIER_WORD_RANGE[tier.tier];

            return (
              <button
                key={tier.tier}
                type="button"
                onClick={() => onOpenTier(tier.tier)}
                className="group surface-card surface-card-interactive rounded-[26px] overflow-hidden text-left flex flex-col hover:-translate-y-1 cursor-pointer"
              >
                {/* Jewel Cover Art Header */}
                <div
                  className="relative h-28 sm:h-36 p-4 sm:p-5 flex flex-col justify-between text-white overflow-hidden"
                  style={{ backgroundImage: theme.jewelGradient }}
                >
                  <GeometricPattern
                    variant={theme.patternVariant}
                    color="#ffffff"
                    opacity={0.16}
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/18 px-2.5 py-0.5 text-[11px] font-extrabold tracking-wide text-white ring-1 ring-white/25">
                      TIER {tier.tier}
                    </span>
                    <span className="rounded-full bg-black/22 px-2.5 py-0.5 text-[11px] font-semibold text-white/90 tabular-nums">
                      {wordRange}
                    </span>
                  </div>

                  <div className="relative z-10 flex items-end justify-between gap-3">
                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-2xl sm:text-[26px] leading-snug text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.22)] line-clamp-1"
                    >
                      {tier.arabicTitle}
                    </p>
                  </div>
                </div>

                {/* Crisp Editorial Course Info Tray */}
                <div className="flex-1 p-5 flex flex-col justify-between gap-4 bg-white">
                  <div className="space-y-1.5">
                    <h3 className="text-[16px] font-bold tracking-tight text-slate-900 group-hover:text-emerald-700 transition-colors">
                      {tier.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-500 line-clamp-2">
                      {tier.description}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-2 border-t border-slate-900/[0.06]">
                    <div className="flex items-center justify-between text-[11.5px] font-semibold text-slate-500 tabular-nums">
                      <span>
                        {lessonCount} lessons · {total.toLocaleString()} verses
                      </span>
                      <span className={done > 0 ? theme.text : 'text-slate-400'}>
                        {done > 0 ? `${pct}%` : 'Start →'}
                      </span>
                    </div>

                    {/* 6-Segment Babbel Lesson Progress Track */}
                    <div className="grid grid-cols-6 gap-1.5" aria-hidden="true">
                      {Array.from({ length: lessonCount }).map((_, idx) => {
                        const segThreshold = ((idx + 1) / lessonCount) * 100;
                        const filled = pct >= segThreshold || (done > 0 && idx === 0);
                        return (
                          <span
                            key={idx}
                            className={`h-1.5 rounded-full transition-colors ${
                              filled ? theme.bar : 'bg-slate-900/[0.08]'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Daily Study Split — Up Next Verses + Babbel-Style Textbook Grammar Tip */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Up Next in Tier 1 Lesson 1 */}
        <div className="lg:col-span-7 surface-card rounded-[26px] p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-3 pb-3 border-b border-slate-900/[0.06]">
            <div>
              <h2 className="text-lg font-bold tracking-tight text-slate-900">
                Up Next in T1 Lesson 1
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Short, complete Quranic sentences to read right now
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenTier(1)}
              className="text-xs font-semibold text-emerald-700 hover:underline underline-offset-4 cursor-pointer shrink-0"
            >
              View all T1 →
            </button>
          </div>

          {quickStartVerses.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Loading starter verses...
            </div>
          ) : (
            <div className="divide-y divide-slate-900/[0.06]">
              {quickStartVerses.map((verse) => {
                const isDone = completedSet.has(verse.alislamKey);
                return (
                  <button
                    key={verse.alislamKey}
                    type="button"
                    onClick={() => onOpenVerse(verse.tier, verse.alislamKey)}
                    className="group flex w-full flex-col sm:flex-row sm:items-center justify-between gap-3 py-3.5 px-2.5 -mx-2.5 rounded-2xl text-left hover:bg-slate-50 transition cursor-pointer"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 text-xs font-bold text-emerald-700 tabular-nums mt-0.5">
                        {verse.uniqueRank ?? verse.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors">
                            {verse.surahName}
                          </span>
                          <span className="text-xs text-slate-400 tabular-nums">
                            {verse.alislamKey} · {verse.metrics.wordCount}w
                          </span>
                          {isDone && (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                          )}
                        </div>
                        {verse.translationEn && (
                          <p className="mt-0.5 text-xs text-slate-600 line-clamp-1">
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

        {/* Right: Babbel-Style Textbook Grammar Tip Card */}
        <div className="lg:col-span-5 surface-card card-tint-emerald rounded-[26px] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600/10 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              <BookOpen className="h-3.5 w-3.5" />
              Grammar Tip
            </span>
            <span className="text-[11px] font-semibold text-slate-500">
              Alan Jones · Haywood
            </span>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-lg font-bold tracking-tight text-slate-900">
              {t1FirstLesson?.title || 'First Complete Verses & Harakat'}
            </h3>
            <p className="text-xs sm:text-[13px] leading-relaxed text-slate-600">
              {t1FirstLesson?.keyGrammarPoints?.[0] ||
                'Short vowels sit above or below each consonant and define both pronunciation and grammatical role.'}
            </p>
          </div>

          {t1FirstLesson?.patterns && t1FirstLesson.patterns.length > 0 && (
            <div className="surface-vellum rounded-2xl p-4 space-y-2.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                Core Patterns
              </div>
              <div className="flex flex-wrap gap-2">
                {t1FirstLesson.patterns.map((pat) => (
                  <span
                    key={pat}
                    dir="rtl"
                    className="rounded-xl bg-white px-3 py-1.5 font-arabic text-base text-slate-900 ring-1 ring-slate-900/[0.07]"
                  >
                    {pat}
                  </span>
                ))}
              </div>
            </div>
          )}

          {t1FirstLesson?.keyGrammarPoints?.[1] && (
            <p className="text-xs leading-relaxed text-slate-600">
              {t1FirstLesson.keyGrammarPoints[1]}
            </p>
          )}

          <div className="pt-1">
            <GlassButton
              size="md"
              material="tinted"
              className="bg-emerald-600 text-white"
              icon={<ArrowRight />}
              onClick={() => onOpenRule()}
            >
              Explore 58 Grammar Rules
            </GlassButton>
          </div>
        </div>
      </section>
    </div>
  );
}
