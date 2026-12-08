import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Play,
  Sparkles,
} from 'lucide-react';
import { useEffect, useState, type CSSProperties } from 'react';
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
import { GlassActionButton, GlassButton, GlassCard } from './liquid-glass';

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
  const activePreviewArabic = useSnapshot
    ? rawSnapshot!.arabicText
    : firstStarterVerse?.arabicText || 'ٱللَّهُ ٱلصَّمَدُ';
  const activePreviewWordCount = activePreviewArabic.trim().split(/\s+/).length;
  const activePreviewMeta = useSnapshot
    ? `${rawSnapshot!.surahName} · ${rawSnapshot!.alislamKey}`
    : firstStarterVerse
      ? `${firstStarterVerse.surahName} · ${firstStarterVerse.alislamKey}`
      : 'Al-Ikhlas · 112:3';
  const matchedSnapshotVerse = useSnapshot
    ? quickStartVerses.find((v) => v.alislamKey === rawSnapshot?.alislamKey) ?? null
    : null;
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
    <div className="mx-auto max-w-6xl px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-10 space-y-7 sm:space-y-10">
      {/* 1. Deep Obsidian Navy Apple WebGL2 Liquid Glass Hero + Nested Focal Verse Card */}
      <GlassCard
        material="tinted"
        blur={8}
        style={{ '--stagger-i': 0 } as CSSProperties}
        className="apple-stagger-item relative rounded-[30px] p-5 sm:p-8 lg:p-10 bg-[#081024] text-white border border-white/22"
      >
        <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden="true">
          <GeometricPattern variant={activeTheme.patternVariant} color="#ffffff" opacity={0.07} />
          <span
            dir="rtl"
            className="apple-calligraphy-float select-none font-arabic absolute -top-4 -right-2 text-[140px] sm:text-[210px] leading-none text-white/[0.06]"
          >
            {activeTierSummary?.arabicTitle?.split(' ')[0] || 'قَوَاعِد'}
          </span>
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left: Story Briefing + Crisp Actions */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center justify-between sm:justify-start gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3b82f6] px-3.5 py-1 text-xs font-bold tracking-wide text-white shadow-[0_6px_20px_-4px_rgba(59,130,246,0.55)]">
                <Sparkles className="h-3.5 w-3.5 text-white" />
                Tier {activeTierNum}
              </span>
              <span className="text-xs font-semibold text-white/75 tabular-nums">
                {activeTierDone} / {activeTierTotal} verses
              </span>
            </div>

            <div className="flex items-center gap-4">
              <MasteryRing
                percent={activeTierPct}
                size={68}
                strokeWidth={6}
                progressColor="#3b82f6"
                trackColor="rgba(255,255,255,0.18)"
                label={`${activeTierPct}%`}
                sublabel={`T${activeTierNum}`}
              />
              <h1 className="font-editorial text-[26px] sm:text-4xl lg:text-[42px] font-extrabold tracking-tight leading-[1.08] text-white">
                {activeLesson
                  ? `Lesson ${activeLesson.lessonNumber}: ${activeLesson.title}`
                  : 'First Complete Verses & Harakat'}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <GlassActionButton
                material="tinted"
                className="bg-[#3b82f6] text-white"
                pendingLabel="Opening"
                successLabel="Ready"
                resetAfter={900}
                onAction={handlePrimaryStart}
              >
                {useSnapshot ? 'Continue Lesson' : 'Start Lesson 1'}
              </GlassActionButton>

              <GlassButton
                size="lg"
                material="tinted"
                className="bg-[#142347] !text-white"
                icon={<Compass />}
                iconPosition="start"
                onClick={() => {
                  triggerHaptic('selection');
                  onOpenTier(activeTierNum);
                }}
              >
                Courses
              </GlassButton>
            </div>
          </div>

          {/* Right: Signature Apple Liquid Glass WebGL2 Focal Verse Stage */}
          <div className="lg:col-span-5">
            <GlassCard
              material="tinted"
              blur={8}
              className="apple-card-hover rounded-[28px] p-5 bg-[#101c3a] text-white border border-white/20"
            >
              <button
                type="button"
                onClick={handlePrimaryStart}
                className="group w-full text-left text-white cursor-pointer outline-none"
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-2 font-bold text-white">
                    <span className="apple-pulse-glow flex h-6 w-6 items-center justify-center rounded-full bg-[#3b82f6] text-white">
                      <Play className="h-3 w-3 fill-current ml-0.5" />
                    </span>
                    {useSnapshot ? 'Resume Verse' : 'First Verse'}
                  </span>
                  <span className="rounded-full bg-white/10 border border-white/20 px-2.5 py-0.5 text-[11px] font-semibold text-white/85 tabular-nums">
                    {activePreviewMeta}
                  </span>
                </div>

                <div className="py-5 min-h-[96px] flex items-center justify-center">
                  <ArabicTextRenderer
                    text={activePreviewArabic}
                    fontScale={activePreviewWordCount <= 4 ? 'L' : 'M'}
                    highlightMode="clean"
                    align="center"
                    className="w-full"
                  />
                </div>

                <div className="flex items-center justify-between gap-3 pt-3.5 border-t border-white/15">
                  <p className="text-xs sm:text-[13.5px] font-medium text-white/80 line-clamp-1">
                    {activePreviewMeaning || 'Open interactive verse study'}
                  </p>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-[11px] font-bold text-white shrink-0 group-hover:bg-[#3b82f6] group-hover:border-[#3b82f6] transition">
                    Open <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </span>
                </div>
              </button>
            </GlassCard>
          </div>
        </div>
      </GlassCard>

      {/* 2. Pure Crystal Apple Liquid Glass Course Carousel */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4 px-0.5">
          <h2 className="font-editorial text-2xl sm:text-[28px] font-extrabold tracking-tight text-[#070b18]">
            Courses
          </h2>
          <button
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              onOpenTier(1);
            }}
            className="inline-flex items-center gap-1 text-xs font-bold text-[#070b18]/65 hover:text-[#3b82f6] transition cursor-pointer"
          >
            All 6 Tiers <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex md:grid md:grid-cols-2 lg:grid-cols-3 gap-4 overflow-x-auto md:overflow-visible no-scrollbar snap-x snap-mandatory -mx-3.5 px-3.5 md:mx-0 md:px-0 pb-2 md:pb-0">
          {(curriculumIndex?.tiers ?? []).map((tier, tierIdx) => {
            const theme = getTierTheme(tier.tier, tier.colorToken);
            const total = tier.uniqueVerseCount || tier.verseCount;
            const done = completedByTier[tier.tier] || 0;
            const pct = total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;
            const lessonCount = tier.lessons?.length ?? 6;

            return (
              <GlassCard
                key={tier.tier}
                material="tinted"
                blur={8}
                role="button"
                tabIndex={0}
                style={{ '--stagger-i': tierIdx + 1 } as CSSProperties}
                onClick={() => {
                  triggerHaptic('selection');
                  onOpenTier(tier.tier);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    triggerHaptic('selection');
                    onOpenTier(tier.tier);
                  }
                }}
                className="apple-stagger-item apple-card-hover group relative bg-[#081024] snap-start shrink-0 w-[80vw] max-w-[305px] md:w-full md:max-w-none rounded-[28px] p-5 text-left flex flex-col items-stretch justify-between min-h-[230px] text-white border border-white/22 cursor-pointer"
              >
                <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]" aria-hidden="true">
                  <GeometricPattern variant={theme.patternVariant} color="#ffffff" opacity={0.07} />
                  <span
                    dir="rtl"
                    className="select-none font-arabic absolute -right-2 top-8 text-[96px] leading-none text-white/[0.07] transition-transform duration-300 group-hover:scale-105"
                  >
                    {tier.arabicTitle.split(' ')[0]}
                  </span>
                </div>

                {/* Top Editorial Bar */}
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-bold tracking-wider uppercase ${theme.badgeSolid}`}
                  >
                    0{tier.tier} · Tier {tier.tier}
                  </span>
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white group-hover:bg-white group-hover:text-[#070b18] transition-all">
                    <ArrowUpRight className="h-4 w-4" />
                  </span>
                </div>

                {/* Middle Bold Typography */}
                <div className="relative z-10 my-4 space-y-1.5">
                  <p
                    dir="rtl"
                    lang="ar"
                    className="font-arabic text-2xl leading-snug text-white/95 line-clamp-1"
                  >
                    {tier.arabicTitle}
                  </p>
                  <h3 className="text-[18px] font-extrabold tracking-tight leading-snug text-white">
                    {tier.title}
                  </h3>
                  <p className="text-xs font-medium leading-relaxed text-white/65 line-clamp-2">
                    {tier.description}
                  </p>
                </div>

                {/* Bottom Frosted Progress Strip */}
                <div className="relative z-10 space-y-2 pt-3 border-t border-white/15">
                  <div className="flex items-center justify-between text-[11.5px] font-bold text-white/80 tabular-nums">
                    <span>
                      {lessonCount} lessons · {total.toLocaleString()} verses
                    </span>
                    <span className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[11px] text-white">
                      {done > 0 ? `${pct}%` : 'Start'}
                    </span>
                  </div>

                  <div className="grid grid-cols-6 gap-1.5" aria-hidden="true">
                    {Array.from({ length: lessonCount }).map((_, idx) => {
                      const segThreshold = ((idx + 1) / lessonCount) * 100;
                      const filled = pct >= segThreshold || (done > 0 && idx === 0);
                      return (
                        <span
                          key={idx}
                          className={`h-1.5 rounded-full transition-colors ${
                            filled ? theme.bar : 'bg-white/15'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      </section>

      {/* 3. Pure Apple WebGL2 Liquid Glass Bento Split — Up Next + Grammar Spotlight */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Up Next Verses */}
        <GlassCard
          material="tinted"
          blur={8}
          style={{ '--stagger-i': 3 } as CSSProperties}
          className="apple-stagger-item lg:col-span-7 rounded-[28px] p-5 sm:p-6 space-y-4 bg-[#0a132a] text-white border border-white/20"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.10]">
            <h2 className="text-lg font-extrabold tracking-tight text-white">
              Up Next
            </h2>
            <button
              type="button"
              onClick={() => onOpenTier(1)}
              className="text-xs font-bold text-[#60a5fa] hover:text-[#93c5fd] transition cursor-pointer shrink-0"
            >
              View all →
            </button>
          </div>

          {quickStartVerses.length === 0 ? (
            <div className="py-8 text-center text-sm font-medium text-white/60">
              Loading starter verses...
            </div>
          ) : (
            <div className="divide-y divide-white/[0.10]">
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
                    className="group flex w-full flex-col items-stretch sm:flex-row sm:items-center justify-between gap-3 py-3.5 px-3 -mx-3 rounded-2xl text-left hover:bg-white/[0.06] transition cursor-pointer"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold tabular-nums mt-0.5 ${
                          isDone
                            ? 'bg-[#3b82f6] text-white shadow-[0_0_14px_rgba(59,130,246,0.5)]'
                            : 'bg-[#3b82f6]/18 text-[#93c5fd] border border-[#3b82f6]/40'
                        }`}
                      >
                        {isDone ? <CheckCircle2 className="h-4 w-4" /> : verse.uniqueRank ?? verse.rank}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-bold text-white group-hover:text-[#60a5fa] transition-colors">
                            {verse.surahName}
                          </span>
                          <span className="text-xs font-medium text-white/60 tabular-nums">
                            {verse.alislamKey}
                          </span>
                        </div>
                        {verse.translationEn && (
                          <p className="mt-0.5 text-xs text-white/60 line-clamp-1">
                            {verse.translationEn}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-end gap-2.5 shrink-0">
                      <span
                        dir="rtl"
                        lang="ar"
                        className="font-arabic text-xl sm:text-2xl text-white leading-none"
                      >
                        {verse.arabicText}
                      </span>
                      <ArrowRight className="h-4 w-4 text-white/45 group-hover:text-[#60a5fa] group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </GlassCard>

        {/* Right: Apple WebGL2 Liquid Glass Grammar Spotlight */}
        <div className="lg:col-span-5">
          <GlassCard
            material="tinted"
            blur={8}
            style={{ '--stagger-i': 4 } as CSSProperties}
            className="apple-stagger-item rounded-[28px] p-5 sm:p-6 space-y-4 bg-[#0a132a] text-white border border-white/20"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#3b82f6]/18 border border-[#3b82f6]/40 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-[#93c5fd]">
                <BookOpen className="h-3.5 w-3.5" />
                Grammar Spotlight
              </span>
            </div>

            <h3 className="font-editorial text-xl font-extrabold tracking-tight text-white">
              {t1FirstLesson?.title || 'First Complete Verses & Harakat'}
            </h3>

            {t1FirstLesson && t1FirstLesson.keyGrammarPoints.length > 0 && (
              <ul className="space-y-2.5 pt-1">
                {t1FirstLesson.keyGrammarPoints.slice(0, 2).map((point, idx) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 text-xs font-medium leading-relaxed text-white/85"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#3b82f6] text-[10px] font-extrabold text-white mt-0.5 shadow-[0_0_12px_rgba(59,130,246,0.5)]">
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
                    className="rounded-xl bg-white/10 px-3 py-1.5 font-arabic text-base text-white border border-white/20"
                  >
                    {pat}
                  </span>
                ))}
              </div>
            )}

            <div className="pt-2">
              <GlassButton
                size="lg"
                material="tinted"
                className="w-full bg-[#3b82f6] text-white"
                icon={<BookOpen />}
                iconPosition="start"
                onClick={() => {
                  triggerHaptic('selection');
                  onOpenRule();
                }}
              >
                Grammar Guide
              </GlassButton>
            </div>
          </GlassCard>
        </div>
      </section>
    </div>
  );
}
