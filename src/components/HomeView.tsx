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
import { triggerHaptic } from '../utils/nativeIos';
import { getTierTheme } from '../utils/theme';
import { ArabicTextRenderer } from './ArabicTextRenderer';
import { GeometricPattern, MasteryRing } from './GeometricPattern';
import { GlassCard } from './liquid-glass';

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
  const matchedSnapshotVerse = useSnapshot
    ? quickStartVerses.find((v) => v.alislamKey === lastStudiedVerseKey) ?? null
    : null;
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
    ? matchedSnapshotVerse?.translationEn || ''
    : firstStarterVerse?.translationEn || 'Allāh, the Eternal Refuge.';

  const handlePrimaryStart = () => {
    triggerHaptic('medium');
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
    <div className="mx-auto max-w-6xl px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-10 space-y-6 sm:space-y-9">
      {/* 1. Bold Babbel × Duolingo Active Unit Hero */}
      <section
        className="jewel-stage rounded-[26px] p-5 sm:p-8 lg:p-9 text-white"
        style={{
          backgroundImage: activeTheme.jewelGradient,
          borderBottomColor: activeTheme.lipHex,
        }}
      >
        <GeometricPattern variant={activeTheme.patternVariant} color="#ffffff" opacity={0.14} />

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left: Clean Unit Briefing + 3D Tactile CTAs */}
          <div className="lg:col-span-7 space-y-4 sm:space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-black/20 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white">
                <Sparkles className="h-3.5 w-3.5 text-[#ffc800]" />
                Tier {activeTierNum}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <MasteryRing
                percent={activeTierPct}
                size={68}
                strokeWidth={6}
                progressColor="#ffffff"
                trackColor="rgba(0,0,0,0.22)"
                label={`${activeTierPct}%`}
                sublabel={`T${activeTierNum}`}
              />
              <div className="min-w-0">
                <h1 className="font-editorial text-[24px] sm:text-3xl lg:text-[36px] font-extrabold tracking-tight leading-[1.12] text-white">
                  {activeLesson
                    ? `Lesson ${activeLesson.lessonNumber}: ${activeLesson.title}`
                    : 'First Complete Verses & Harakat'}
                </h1>
              </div>
            </div>

            {/* Duolingo 3D Tactile Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handlePrimaryStart}
                className="btn-3d btn-3d-white px-6 py-3 text-[13.5px] !text-[#1f2937]"
              >
                <Play className="h-4 w-4 fill-current text-[#58cc02]" />
                {useSnapshot ? 'Continue Lesson' : 'Start Lesson 1'}
              </button>

              <button
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  onOpenTier(activeTierNum);
                }}
                className="btn-3d btn-3d-ghost-light px-5 py-3 text-[13px]"
              >
                <Compass className="h-4 w-4" />
                Courses
              </button>
            </div>
          </div>

          {/* Right: Signature Apple WebGL2 Liquid GlassCard over Saturated Hero Art */}
          <div className="lg:col-span-5">
            <GlassCard className="rounded-[24px] p-5" tint={0.86} blur={5}>
              <button
                type="button"
                onClick={handlePrimaryStart}
                className="group w-full text-left text-[#1f2937] cursor-pointer outline-none"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-black uppercase tracking-wider text-[#3d8b00]">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#58cc02] border-b-2 border-[#46a302] text-white">
                      <Play className="h-3 w-3 fill-current ml-0.5" />
                    </span>
                    {useSnapshot ? 'Resume Verse' : 'First Verse'}
                  </span>
                  <span className="rounded-lg bg-black/[0.06] px-2.5 py-0.5 text-[11px] font-extrabold text-[#374151] tabular-nums">
                    {activePreviewMeta}
                  </span>
                </div>

                <div className="py-4 min-h-[84px] flex items-center justify-center">
                  <div className="w-full">
                    <ArabicTextRenderer
                      text={activePreviewArabic}
                      fontScale={activePreviewWordCount <= 4 ? 'L' : 'M'}
                      highlightMode="clean"
                      align="center"
                    />
                  </div>
                </div>

                <div
                  className={`flex items-center gap-3 pt-3 border-t border-black/[0.08] ${
                    activePreviewMeaning ? 'justify-between' : 'justify-end'
                  }`}
                >
                  {activePreviewMeaning && (
                    <p className="text-xs sm:text-[13.5px] font-bold text-[#374151] line-clamp-1">
                      {activePreviewMeaning}
                    </p>
                  )}
                  <span className="inline-flex items-center gap-1 rounded-lg bg-[#e7f9d3] px-2.5 py-1 text-[11px] font-black uppercase tracking-wide text-[#3d8b00] shrink-0">
                    Open <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </button>
            </GlassCard>
          </div>
        </div>
      </section>

      {/* 2. Your 6-Tier Course Journey — Bold Babbel Colour-Blocked Cards */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-editorial text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#1f2937]">
            Courses
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(curriculumIndex?.tiers ?? []).map((tier) => {
            const theme = getTierTheme(tier.tier, tier.colorToken);
            const total = tier.uniqueVerseCount || tier.verseCount;
            const done = completedByTier[tier.tier] || 0;
            const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
            const lessonCount = tier.lessons?.length ?? 6;

            return (
              <button
                key={tier.tier}
                type="button"
                onClick={() => {
                  triggerHaptic('selection');
                  onOpenTier(tier.tier);
                }}
                className="group surface-card surface-card-interactive rounded-[22px] overflow-hidden text-left flex flex-col w-full items-stretch cursor-pointer"
              >
                {/* Bold Saturated Colour-Blocked Header */}
                <div
                  className="relative w-full h-28 sm:h-32 p-4 sm:p-5 flex flex-col justify-between text-white overflow-hidden border-b-4"
                  style={{
                    backgroundImage: theme.jewelGradient,
                    borderBottomColor: theme.lipHex,
                  }}
                >
                  <GeometricPattern
                    variant={theme.patternVariant}
                    color="#ffffff"
                    opacity={0.14}
                  />
                  <div className="relative z-10 flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-xl bg-black/20 px-2.5 py-0.5 text-[11px] font-black uppercase tracking-wider text-white">
                      TIER {tier.tier}
                    </span>
                  </div>

                  <div className="relative z-10 flex items-end justify-between gap-3">
                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arabic text-2xl sm:text-[26px] leading-snug text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.18)] line-clamp-1"
                    >
                      {tier.arabicTitle}
                    </p>
                  </div>
                </div>

                {/* Crisp White Babbel Course Body */}
                <div className="w-full flex-1 p-5 flex flex-col justify-between gap-4 bg-white">
                  <div className="space-y-1.5">
                    <h3 className="text-[17px] font-black tracking-tight text-[#1f2937] group-hover:text-[#1899d6] transition-colors">
                      {tier.title}
                    </h3>
                    <p className="text-[13px] font-semibold leading-relaxed text-[#6b7280] line-clamp-2">
                      {tier.description}
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-3 border-t-2 border-[#f1f1f1]">
                    <div className="flex items-center justify-between text-xs font-extrabold text-[#6b7280] tabular-nums">
                      <span>
                        {lessonCount} lessons · {total.toLocaleString()} verses
                      </span>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-black uppercase tracking-wide ${
                          done > 0 ? theme.badge : 'bg-[#f3f4f6] text-[#4b5563]'
                        }`}
                      >
                        {done > 0 ? `${pct}%` : 'Start →'}
                      </span>
                    </div>

                    {/* Chunky 6-Segment Progress Track */}
                    <div className="grid grid-cols-6 gap-1.5" aria-hidden="true">
                      {Array.from({ length: lessonCount }).map((_, idx) => {
                        const segThreshold = ((idx + 1) / lessonCount) * 100;
                        const filled = pct >= segThreshold || (done > 0 && idx === 0);
                        return (
                          <span
                            key={idx}
                            className={`h-2.5 rounded-full transition-colors ${
                              filled ? theme.bar : 'bg-[#e5e5e5]'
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

      {/* 4. Daily Study Split — Up Next Verses + Babbel Editorial Grammar Note */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Up Next in Tier 1 Lesson 1 */}
        <div className="lg:col-span-7 surface-card rounded-[22px] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-3 pb-3 border-b-2 border-[#f1f1f1]">
            <h2 className="text-lg font-black tracking-tight text-[#1f2937]">
              Up Next
            </h2>
            <button
              type="button"
              onClick={() => onOpenTier(1)}
              className="text-xs font-black uppercase tracking-wide text-[#1899d6] hover:underline underline-offset-4 cursor-pointer shrink-0"
            >
              View all →
            </button>
          </div>

          {quickStartVerses.length === 0 ? (
            <div className="py-8 text-center text-sm font-bold text-[#6b7280]">
              Loading starter verses...
            </div>
          ) : (
            <div className="divide-y-2 divide-[#f3f4f6]">
              {quickStartVerses.map((verse) => {
                const isDone = completedSet.has(verse.alislamKey);
                return (
                  <button
                    key={verse.alislamKey}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      onOpenVerse(verse.tier, verse.alislamKey);
                    }}
                    className="group flex w-full flex-col items-stretch sm:flex-row sm:items-center justify-between gap-3 py-3.5 px-2.5 -mx-2.5 rounded-2xl text-left hover:bg-[#f7f7f7] transition cursor-pointer"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-black tabular-nums mt-0.5 ${
                          isDone
                            ? 'bg-[#58cc02] text-white border-b-2 border-[#46a302]'
                            : 'bg-[#e7f9d3] text-[#3d8b00] border border-[#b8ee80]'
                        }`}
                      >
                        {isDone ? <CheckCircle2 className="h-4 w-4" /> : verse.uniqueRank ?? verse.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-extrabold text-[#1f2937] group-hover:text-[#1899d6] transition-colors">
                            {verse.surahName}
                          </span>
                          <span className="text-xs font-bold text-[#9ca3af] tabular-nums">
                            {verse.alislamKey}
                          </span>
                        </div>
                        {verse.translationEn && (
                          <p className="mt-0.5 text-xs font-semibold text-[#6b7280] line-clamp-1">
                            {verse.translationEn}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2.5 shrink-0">
                      <span
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-xl sm:text-2xl text-[#1f2937] leading-none"
                      >
                        {verse.arabicText}
                      </span>
                      <ArrowRight className="h-4 w-4 text-[#9ca3af] group-hover:text-[#58cc02] group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Babbel-Orange Editorial Grammar Tip Card */}
        <div className="lg:col-span-5 surface-card card-tint-amber rounded-[22px] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-[#ff5a00] border-b-2 border-[#cc4700] px-3 py-1 text-[11px] font-black uppercase tracking-wider text-white">
              <BookOpen className="h-3.5 w-3.5" />
              Grammar Spotlight
            </span>
          </div>

          <h3 className="font-editorial text-xl font-extrabold tracking-tight text-[#1f2937]">
            {t1FirstLesson?.title || 'First Complete Verses & Harakat'}
          </h3>

          {t1FirstLesson && t1FirstLesson.keyGrammarPoints.length > 0 && (
            <ul className="space-y-2.5">
              {t1FirstLesson.keyGrammarPoints.slice(0, 2).map((point, idx) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-xs font-bold leading-relaxed text-[#374151]"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-lg bg-[#ff5a00] text-[10px] font-black text-white mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          )}

          {t1FirstLesson && t1FirstLesson.patterns.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {t1FirstLesson.patterns.map((pat) => (
                <span
                  key={pat}
                  dir="rtl"
                  className="rounded-xl bg-white px-3 py-1.5 font-arabic text-base text-[#1f2937] border-2 border-[#ffc399]"
                >
                  {pat}
                </span>
              ))}
            </div>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                onOpenRule();
              }}
              className="btn-3d btn-3d-orange w-full py-3 text-xs"
            >
              <BookOpen className="h-4 w-4" />
              Open Full Grammar Guide
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
