import {
  Award,
  BookOpen,
  Compass,
  Flame,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { useEffect } from 'react';
import { useLearning } from '../context/LearningContext';
import type { TierNumber, TierSummary } from '../types/grammar';
import { triggerHaptic } from '../utils/nativeIos';
import { getTierTheme } from '../utils/theme';
import { BrandMark } from './BrandMark';
import { GlassButton } from './liquid-glass';

export type NavTab = 'home' | 'path' | 'rules' | 'progress' | 'verse';

interface SidebarProps {
  activeTab: NavTab;
  activeTier: TierNumber | null;
  tiers: TierSummary[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectTab: (tab: Exclude<NavTab, 'verse'>) => void;
  onSelectTier: (tier: TierNumber) => void;
}

const FALLBACK_TIERS: { tier: TierNumber; title: string; arabicTitle: string }[] = [
  { tier: 1, title: 'Reading, Script & First Sentences', arabicTitle: 'الحروف والجمل البسيطة' },
  { tier: 2, title: 'Cases, Plurals, Pronouns & First Verbs', arabicTitle: 'الإعراب والجموع والإضافة والماضي' },
  { tier: 3, title: 'Imperfect Tense, Kana, Inna & Particles', arabicTitle: 'المضارع وكان وإنَّ والاستفهام والنداء' },
  { tier: 4, title: 'Derived Verbs, Moods, Passive & Relatives', arabicTitle: 'الأفعال المزيدة والنصب والجزم والمجهول' },
  { tier: 5, title: 'Weak Verbs, Elatives & Accusative Syntax', arabicTitle: 'الأفعال المعتلة وأفعل التفضيل والمنصوبات' },
  { tier: 6, title: 'Conditionals, Energetic, Oaths & Classical Syntax', arabicTitle: 'الشرط والتوكيد والقسم والأساليب القرآنية' },
];

export function Sidebar({
  activeTab,
  activeTier,
  tiers,
  mobileOpen,
  onCloseMobile,
  onSelectTab,
  onSelectTier,
}: SidebarProps) {
  const {
    completedByTier,
    showRepeatedBismillah,
    completedVerseKeys,
    masteredRuleIds,
  } = useLearning();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const totalXp = completedVerseKeys.length * 10 + masteredRuleIds.length * 25;

  const navItems: { id: Exclude<NavTab, 'verse'>; label: string; icon: typeof Sparkles }[] = [
    { id: 'home', label: 'Today', icon: Sparkles },
    { id: 'path', label: 'Courses', icon: Compass },
    { id: 'rules', label: 'Grammar', icon: BookOpen },
    { id: 'progress', label: 'Progress', icon: Award },
  ];

  const tierList =
    tiers.length > 0
      ? tiers
      : FALLBACK_TIERS.map((f) => ({
          tier: f.tier,
          slug: `tier-${f.tier}`,
          title: f.title,
          arabicTitle: f.arabicTitle,
          description: '',
          colorToken: undefined,
          minScore: 0,
          maxScore: 0,
          verseCount: 0,
          uniqueVerseCount: 0,
          rankStart: 0,
          rankEnd: 0,
          dataPath: '',
        }));

  const handleSelectTab = (tab: Exclude<NavTab, 'verse'>) => {
    triggerHaptic('selection');
    onSelectTab(tab);
    onCloseMobile();
  };

  const handleSelectTier = (tier: TierNumber) => {
    triggerHaptic('selection');
    onSelectTier(tier);
    onCloseMobile();
  };

  const renderPanelContent = (isMobile: boolean) => (
    <>
      {/* Top Header: Brand Lockup (+ Liquid Glass Close Pill on Mobile) */}
      <div className="p-3.5 pb-3">
        <div className="mb-3.5 flex items-center justify-between gap-2 px-1">
          <button
            type="button"
            onClick={() => handleSelectTab('home')}
            className="group flex min-w-0 flex-1 items-center gap-2.5 py-0.5 text-left cursor-pointer"
          >
            <BrandMark className="h-8 w-8 rounded-[10px] shrink-0" />
            <div className="min-w-0 flex items-baseline gap-2">
              <span className="font-editorial truncate text-[16.5px] font-extrabold tracking-tight text-white group-hover:text-emerald-200 transition-colors">
                Qawa&apos;id
              </span>
              <span
                dir="rtl"
                lang="ar"
                className="font-arabic text-base font-bold text-emerald-300 leading-none shrink-0"
              >
                قَوَاعِد
              </span>
            </div>
          </button>

          {isMobile && (
            <GlassButton
              size="sm"
              material="clear"
              tint={0.22}
              pull={false}
              icon={<X className="h-4 w-4" />}
              aria-label="Close menu"
              onClick={() => {
                triggerHaptic('light');
                onCloseMobile();
              }}
              className="!h-8 !w-8 !px-0 !gap-0 !text-white data-[glass-tone=dark]:!text-white data-[glass-tone=light]:!text-white shrink-0"
            />
          )}
        </div>

        {/* Primary Apple visionOS / macOS Tahoe Navigation */}
        <nav className="space-y-1" aria-label="Primary navigation">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active =
              activeTab === id || (activeTab === 'verse' && id === 'path');
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleSelectTab(id)}
                className={`group flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[14px] transition-all cursor-pointer ${
                  active
                    ? 'bg-white/[0.16] text-white font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.34),0_6px_18px_-6px_rgba(0,0,0,0.45)] ring-1 ring-white/25'
                    : 'text-white/75 hover:bg-white/[0.08] hover:text-white font-semibold'
                }`}
              >
                <Icon
                  className={`h-[17px] w-[17px] shrink-0 transition-colors ${
                    active
                      ? 'text-emerald-300 drop-shadow-[0_0_8px_rgba(110,231,183,0.5)]'
                      : 'text-white/55 group-hover:text-white/85'
                  }`}
                />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Subtle Glass Divider */}
      <div className="mx-3.5 border-t border-white/[0.10]" />

      {/* Courses / Tiers (T1–T6) Quick-Jump Header */}
      <div className="flex items-center justify-between px-4 pt-3 pb-2">
        <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-white/45">
          Courses
        </span>
        {completedVerseKeys.length > 0 && (
          <span className="text-[11px] font-semibold text-emerald-300 tabular-nums">
            {completedVerseKeys.length} studied
          </span>
        )}
      </div>

      {/* Scrollable T1–T6 Tiers List */}
      <div className="ios-scroll flex-1 overflow-y-auto overscroll-contain px-2.5 pb-3 space-y-1">
        {tierList.map((t) => {
          const theme = getTierTheme(t.tier, t.colorToken);
          const totalForTier = showRepeatedBismillah
            ? t.verseCount
            : t.uniqueVerseCount || t.verseCount;
          const done = completedByTier[t.tier] || 0;
          const pct =
            totalForTier > 0
              ? Math.min(100, Math.round((done / totalForTier) * 100))
              : 0;
          const isSelected =
            (activeTab === 'path' || activeTab === 'verse') &&
            activeTier === t.tier;

          return (
            <button
              key={t.tier}
              type="button"
              onClick={() => handleSelectTier(t.tier)}
              className={`group flex w-full flex-col items-stretch gap-1.5 rounded-2xl px-2.5 py-2 text-left transition-all cursor-pointer ${
                isSelected
                  ? 'bg-white/[0.14] ring-1 ring-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]'
                  : 'hover:bg-white/[0.07]'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] text-[10.5px] font-extrabold tracking-tight ${theme.iconBg}`}
                >
                  T{t.tier}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold text-white">
                    {t.title}
                  </div>
                  <div className="text-[11px] text-white/55 tabular-nums">
                    {totalForTier > 0
                      ? `${totalForTier.toLocaleString()} verses`
                      : 'Loading...'}
                  </div>
                </div>
              </div>

              {done > 0 && (
                <div className="flex items-center gap-2 pl-9">
                  <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.12]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${theme.bar}`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-semibold text-white/60 tabular-nums">
                    {pct}%
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom Glass Telemetry Footer */}
      <div className="border-t border-white/[0.10] p-3">
        <button
          type="button"
          onClick={() => handleSelectTab('progress')}
          aria-label="View learning progress"
          className="group flex w-full items-center justify-between gap-2 rounded-2xl bg-white/[0.08] px-3.5 py-2.5 ring-1 ring-white/[0.14] shadow-[inset_0_1px_0_rgba(255,255,255,0.22)] transition-all hover:bg-white/[0.14] active:scale-[0.985] cursor-pointer"
        >
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-orange-300 tabular-nums">
            <Flame className="h-3.5 w-3.5 fill-orange-400 text-orange-400" />
            <span>{completedVerseKeys.length}</span>
            <span className="font-semibold text-white/60">studied</span>
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-300 tabular-nums">
            <Zap className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>{totalXp.toLocaleString()} XP</span>
          </span>
        </button>
      </div>
    </>
  );

  return (
    <>
      {/* Desktop / iPad Landscape: Persistent Floating macOS Tahoe / visionOS Liquid Glass Left Sidebar */}
      <aside className="relative z-20 hidden lg:flex w-[272px] xl:w-[284px] shrink-0 flex-col p-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] select-none">
        <div className="surface-sidebar flex min-h-0 flex-1 flex-col rounded-[28px] overflow-hidden">
          {renderPanelContent(false)}
        </div>
      </aside>

      {/* Mobile / Tablet: Slide-Over Apple iOS 26 Liquid Glass Left Drawer */}
      <div
        className={`lg:hidden fixed inset-0 z-40 select-none ${
          mobileOpen ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
        aria-hidden={!mobileOpen}
      >
        {/* Full-screen Dimmed Frosted Scrim */}
        <div
          onClick={() => {
            triggerHaptic('light');
            onCloseMobile();
          }}
          className={`fixed inset-0 z-40 bg-black/45 backdrop-blur-md transition-opacity duration-300 ${
            mobileOpen
              ? 'opacity-100 pointer-events-auto'
              : 'opacity-0 pointer-events-none'
          }`}
        />

        {/* Floating Rounded Liquid Glass Left Sheet */}
        <aside
          role="dialog"
          aria-modal={mobileOpen}
          aria-label="Navigation menu"
          className={`fixed inset-y-2.5 left-2.5 z-50 flex w-[min(82vw,310px)] flex-col pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mobileOpen
              ? 'translate-x-0 pointer-events-auto'
              : '-translate-x-[110%] pointer-events-none'
          }`}
        >
          <div className="surface-sidebar flex min-h-0 flex-1 flex-col rounded-[30px] overflow-hidden">
            {renderPanelContent(true)}
          </div>
        </aside>
      </div>
    </>
  );
}
