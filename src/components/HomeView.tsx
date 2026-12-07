import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Play,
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
import { BrandMark } from './BrandMark';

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
  onOpenProgress,
}: HomeViewProps) {
  const {
    completedVerseKeys,
    completedByTier,
    lastStudiedVerseKey,
    lastStudiedTier,
    verseSnapshots,
    showRepeatedBismillah,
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

  const lastSnapshot = lastStudiedVerseKey ? verseSnapshots[lastStudiedVerseKey] : null;
  const firstStarterVerse = quickStartVerses[0] ?? null;
  const activePreviewArabic = lastSnapshot?.arabicText || firstStarterVerse?.arabicText || 'هَٰرُونَ أَخِى';
  const activePreviewMeta = lastSnapshot
    ? `${lastSnapshot.surahName} · ${lastSnapshot.alislamKey}`
    : firstStarterVerse
      ? `${firstStarterVerse.surahName} · ${firstStarterVerse.alislamKey}`
      : 'Taha · 20:31';
  const activePreviewMeaning =
    !lastSnapshot && firstStarterVerse?.translationEn
      ? firstStarterVerse.translationEn
      : 'Resume your lesson';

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
    <div className="mx-auto max-w-5xl px-4 sm:px-7 lg:px-10 py-7 sm:py-10 space-y-10">
      {/* Mobile Header */}
      <div className="flex items-center justify-between lg:hidden pt-safe">
        <div className="flex items-center gap-2.5">
          <BrandMark className="h-9 w-9" />
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-bold tracking-tight text-stone-900">
              Qawa&apos;id
            </span>
            <span dir="rtl" lang="ar" className="font-arabic text-base text-[#1e4d3b]">
              قَوَاعِد
            </span>
          </div>
        </div>
        {completedVerseKeys.length > 0 && (
          <button
            type="button"
            onClick={onOpenProgress}
            className="glass-control rounded-full px-3 py-1.5 text-xs font-semibold text-stone-700"
          >
            {completedVerseKeys.length} read
          </button>
        )}
      </div>

      {/* Hero */}
      <section className="glass-card rounded-[28px] p-6 sm:p-9">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-4">
            <h1 className="text-3xl sm:text-[38px] font-bold tracking-tight leading-[1.14] text-stone-900">
              Learn Quranic Arabic, simplest verses first.
            </h1>

            <p className="text-[15px] leading-relaxed text-stone-600 max-w-lg">
              All 6,348 verses ranked from basic letters and vowels in T1 up to advanced grammar
              and long passages in T6.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handlePrimaryStart}
                className="inline-flex items-center gap-2 rounded-full bg-[#1e4d3b] px-6 py-3 text-sm font-semibold text-[#faf7f2] shadow-xs hover:bg-[#163a2c] active:scale-[0.98] transition cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" />
                {lastStudiedVerseKey ? 'Continue' : 'Start Lesson 1'}
              </button>

              <button
                type="button"
                onClick={() => onOpenRule()}
                className="glass-control inline-flex items-center gap-2 rounded-full px-5 py-3 text-sm font-semibold text-stone-800 cursor-pointer"
              >
                <BookOpen className="h-4 w-4 text-[#1e4d3b]" />
                Rules Guide
              </button>
            </div>
          </div>

          {/* Right Column: Clean Next-Verse Card */}
          <div className="lg:col-span-5">
            <button
              type="button"
              onClick={handlePrimaryStart}
              className="group w-full glass-vellum rounded-[24px] p-6 text-left space-y-4 hover:-translate-y-0.5 transition cursor-pointer"
            >
              <div className="flex items-center justify-between text-xs text-stone-500">
                <span className="font-semibold text-[#1e4d3b]">
                  {lastStudiedVerseKey ? 'Continue' : 'Verse #1'}
                </span>
                <span className="tabular-nums font-medium">{activePreviewMeta}</span>
              </div>

              <div className="py-2">
                <ArabicTextRenderer
                  text={activePreviewArabic}
                  fontScale="L"
                  highlightMode="clean"
                  align="center"
                />
              </div>

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-stone-900/[0.06]">
                <p className="text-xs font-medium text-stone-600 line-clamp-1">
                  {activePreviewMeaning}
                </p>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#1e4d3b] group-hover:translate-x-0.5 transition-transform" />
              </div>
            </button>
          </div>
        </div>
      </section>

      {/* T1–T6 Tiers */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl font-bold tracking-tight text-stone-900">
            Curriculum Tiers
          </h2>
          <button
            type="button"
            onClick={() => onOpenTier(1)}
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#1e4d3b] hover:underline underline-offset-4 cursor-pointer shrink-0"
          >
            Browse all <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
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
                className="group glass-card rounded-[24px] p-5 text-left flex flex-col justify-between gap-4 transition-all hover:-translate-y-0.5 cursor-pointer"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full ${theme.badge}`}>
                      T{tier.tier}
                    </span>
                    <span className="text-xs font-medium text-stone-500 tabular-nums">
                      {total.toLocaleString()} verses
                    </span>
                  </div>

                  <div>
                    <h3 className="text-[16px] font-bold text-stone-900 group-hover:text-[#1e4d3b] transition-colors">
                      {tier.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-stone-600 line-clamp-2">
                      {tier.description}
                    </p>
                  </div>
                </div>

                {done > 0 && (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between text-[11px] font-medium text-stone-500 tabular-nums">
                      <span>{done.toLocaleString()} studied</span>
                      <span>{pct}%</span>
                    </div>
                    <div className="h-1 w-full overflow-hidden rounded-full bg-stone-900/[0.08]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${theme.bar}`}
                        style={{ width: `${Math.max(3, pct)}%` }}
                      />
                    </div>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* First 5 Verses */}
      <section className="glass-card rounded-[26px] p-6 space-y-3">
        <div className="flex items-baseline justify-between gap-3 pb-2 border-b border-stone-900/[0.06]">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-stone-900">
              Start Here
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              Simplest two-word verses in T1
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenTier(1)}
            className="text-xs font-semibold text-[#1e4d3b] hover:underline underline-offset-4 cursor-pointer shrink-0"
          >
            View all T1 →
          </button>
        </div>

        {quickStartVerses.length === 0 ? (
          <div className="py-8 text-center text-sm text-stone-500">
            Loading starter verses...
          </div>
        ) : (
          <div className="divide-y divide-stone-900/[0.06]">
            {quickStartVerses.map((verse) => {
              const isDone = completedSet.has(verse.alislamKey);
              return (
                <button
                  key={verse.alislamKey}
                  type="button"
                  onClick={() => onOpenVerse(verse.tier, verse.alislamKey)}
                  className="group flex w-full flex-col sm:flex-row sm:items-center justify-between gap-3 py-4 px-2.5 -mx-2.5 rounded-2xl text-left hover:bg-[#faf7f2]/80 transition cursor-pointer"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <span className="text-xs font-bold text-stone-400 tabular-nums w-6 pt-0.5 shrink-0">
                      #{verse.uniqueRank ?? verse.rank}
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-stone-900 group-hover:text-[#1e4d3b] transition-colors">
                          {verse.surahName}
                        </span>
                        <span className="text-xs text-stone-500 tabular-nums">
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

                  <div className="sm:max-w-[44%] w-full shrink-0">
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
      </section>
    </div>
  );
}
