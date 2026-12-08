import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Play,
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
import { BlurText, CourseCarousel3D, TiltGlassWrapper } from './amicro';
import { GlassActionButton, GlassBadge, GlassButton, GlassCard } from './liquid-glass';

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
  const heroTitle = activeLesson
    ? `Lesson ${activeLesson.lessonNumber}: ${activeLesson.title}`
    : 'First Complete Verses & Harakat';

  return (
    <div className="mx-auto max-w-6xl px-3.5 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-10 space-y-8 sm:space-y-11">
      {/* 1. Super Dark Blue (#050816) WebGL2 Liquid Glass Hero + Amicro BlurText & 3D Tilt Focal Stage */}
      <GlassCard
        material="tinted"
        blur={9}
        style={{ '--stagger-i': 0 } as CSSProperties}
        className="apple-stagger-item glass-card-surface relative rounded-[30px] p-5 sm:p-8 lg:p-10 text-white border border-white/22"
      >
        <div
          className="pointer-events-none absolute inset-0 overflow-hidden rounded-[inherit]"
          aria-hidden="true"
        >
          <GeometricPattern variant={activeTheme.patternVariant} color="#ffffff" opacity={0.07} />
          <span
            dir="rtl"
            className="apple-calligraphy-float select-none font-arabic absolute -top-4 -right-2 text-[140px] sm:text-[210px] leading-none text-white/[0.06]"
          >
            {activeTierSummary?.arabicTitle?.split(' ')[0] || 'قَوَاعِد'}
          </span>
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
          {/* Left: Story Briefing + Morphing Actions */}
          <div className="lg:col-span-7 space-y-5">
            <div className="flex items-center justify-between sm:justify-start gap-3">
              <GlassBadge
                speed={0.3}
                className="!h-[26px] !w-[76px] !bg-[#7c3aed] text-white"
              >
                {`Tier ${activeTierNum}`}
              </GlassBadge>
              <span className="text-xs font-semibold text-white/75 tabular-nums">
                {activeTierDone} / {activeTierTotal} verses
              </span>
            </div>

            <div className="flex items-center gap-4">
              <MasteryRing
                percent={activeTierPct}
                size={68}
                strokeWidth={6}
                progressColor="#7c3aed"
                trackColor="rgba(255,255,255,0.18)"
                label={`${activeTierPct}%`}
                sublabel={`T${activeTierNum}`}
              />
              <h1 className="font-editorial text-[26px] sm:text-4xl lg:text-[40px] font-extrabold tracking-tight leading-[1.1] text-white">
                <BlurText text={heroTitle} />
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <GlassActionButton
                material="tinted"
                className="bg-[#7c3aed] text-white"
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
                className="bg-white !text-[#050816]"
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

          {/* Right: Amicro 3D Tilt + Liquid Glass Focal Verse Stage */}
          <div className="lg:col-span-5">
            <TiltGlassWrapper maxTilt={6}>
              <GlassCard
                material="tinted"
                blur={9}
                className="glass-card-surface rounded-[28px] p-5 text-white border border-white/25"
              >
                <button
                  type="button"
                  onClick={handlePrimaryStart}
                  className="group w-full text-left text-white cursor-pointer outline-none"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-2 font-bold text-white">
                      <span className="apple-pulse-glow flex h-6 w-6 items-center justify-center rounded-full bg-[#7c3aed] text-white">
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
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/20 px-3 py-1 text-[11px] font-bold text-white shrink-0 group-hover:bg-[#7c3aed] group-hover:border-[#7c3aed] transition">
                      Open <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </button>
              </GlassCard>
            </TiltGlassWrapper>
          </div>
        </div>
      </GlassCard>

      {/* 2. Amicro 3D Interactive Course Carousel (CoverFlow 3D ↔ Arc 3D ↔ Grid Morph) */}
      <CourseCarousel3D
        tiers={curriculumIndex?.tiers ?? []}
        completedByTier={completedByTier}
        initialTier={activeTierNum}
        onOpenTier={onOpenTier}
      />

      {/* 3. Super Dark Blue WebGL2 Liquid Glass Bento Split — Up Next + Grammar Spotlight */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left: Up Next Verses */}
        <GlassCard
          material="tinted"
          blur={9}
          style={{ '--stagger-i': 2 } as CSSProperties}
          className="apple-stagger-item glass-card-surface lg:col-span-7 rounded-[28px] p-5 sm:p-6 space-y-4 text-white border border-white/22"
        >
          <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/[0.10]">
            <h2 className="text-lg font-extrabold tracking-tight text-white">Up Next</h2>
            <button
              type="button"
              onClick={() => onOpenTier(1)}
              className="rounded-full bg-[#7c3aed] px-3 py-1 text-xs font-bold text-white hover:brightness-110 transition cursor-pointer shrink-0"
            >
              View all →
            </button>
          </div>

          {quickStartVerses.length === 0 ? (
            <div className="py-8 text-center text-sm font-medium text-white/75">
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
                            ? 'bg-[#7c3aed] text-white shadow-[0_0_14px_rgba(124,58,237,0.55)]'
                            : 'bg-white/10 text-white border border-white/25'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          verse.uniqueRank ?? verse.rank
                        )}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-bold text-white group-hover:underline decoration-[#7c3aed] decoration-2 underline-offset-4 transition-colors">
                            {verse.surahName}
                          </span>
                          <span className="text-xs font-medium text-white/75 tabular-nums">
                            {verse.alislamKey}
                          </span>
                        </div>
                        {verse.translationEn && (
                          <p className="mt-0.5 text-xs text-white/75 line-clamp-1">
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
                      <ArrowRight className="h-4 w-4 text-white/70 group-hover:text-white group-hover:translate-x-0.5 transition-all" />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </GlassCard>

        {/* Right: WebGL2 Liquid Glass Grammar Spotlight */}
        <div className="lg:col-span-5">
          <GlassCard
            material="tinted"
            blur={9}
            style={{ '--stagger-i': 3 } as CSSProperties}
            className="apple-stagger-item glass-card-surface rounded-[28px] p-5 sm:p-6 space-y-4 text-white border border-white/22"
          >
            <div className="flex items-center justify-between gap-2">
              <GlassBadge
                speed={0.26}
                className="!h-[26px] !w-[92px] !bg-[#7c3aed] text-white"
              >
                Spotlight
              </GlassBadge>
              <span className="text-[11px] font-bold uppercase tracking-wider text-white/75">
                Grammar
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
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#7c3aed] text-[10px] font-extrabold text-white mt-0.5 shadow-[0_0_12px_rgba(124,58,237,0.55)]">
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
                className="w-full bg-[#7c3aed] text-white"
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
