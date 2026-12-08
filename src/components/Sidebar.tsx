import {
  Award,
  BookOpen,
  Compass,
  Flame,
  Moon,
  Sparkles,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import { motion } from 'motion/react';
import type { CSSProperties } from 'react';
import { useAppTheme } from '../context/ThemeContext';
import { amicroPresets } from './amicro';
import { Switch } from './liquid-glass/controls/Switch';
import { useEffect } from 'react';
import { useLearning } from '../context/LearningContext';
import type { TierNumber, TierSummary } from '../types/grammar';
import { triggerHaptic } from '../utils/nativeIos';
import { BrandMark } from './BrandMark';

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

const NAV_ITEMS: { id: Exclude<NavTab, 'verse'>; label: string; icon: typeof Sparkles }[] = [
  { id: 'home', label: 'Today', icon: Sparkles },
  { id: 'path', label: 'Courses', icon: Compass },
  { id: 'rules', label: 'Grammar', icon: BookOpen },
  { id: 'progress', label: 'Progress', icon: Award },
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
  const { isDark, setTheme } = useAppTheme();

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onCloseMobile();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const totalXp = completedVerseKeys.length * 10 + masteredRuleIds.length * 25;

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

  const renderPanelContent = (isMobileDrawer: boolean) => (
    <div
      className={`surface-sidebar flex min-h-0 flex-1 flex-col overflow-hidden ${
        isMobileDrawer
          ? 'h-full w-full rounded-none border-0 pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]'
          : 'rounded-[30px]'
      }`}
    >
      {/* Top Brand Header */}
      <div className={isMobileDrawer ? 'px-5 pt-4 pb-3' : 'p-4 pb-3'}>
        <div className="mb-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleSelectTab('home')}
            className="flex min-w-0 flex-1 items-center gap-3 px-1 py-1 text-left group cursor-pointer"
          >
            <BrandMark className={isMobileDrawer ? 'h-9 w-9 shrink-0' : 'h-8 w-8 shrink-0'} />
            <div className="min-w-0 flex items-baseline gap-2">
              <span
                className={`font-editorial font-extrabold tracking-tight text-white transition-colors ${
                  isMobileDrawer ? 'text-[20px]' : 'text-[17px]'
                }`}
              >
                Qawa&apos;id
              </span>
              <span
                dir="rtl"
                lang="ar"
                className="font-arabic text-base font-bold text-white/80 leading-none"
              >
                قَوَاعِد
              </span>
            </div>
          </button>

          {isMobileDrawer && (
            <button
              type="button"
              aria-label="Close menu"
              onClick={() => {
                triggerHaptic('selection');
                onCloseMobile();
              }}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/[0.14] hover:bg-white/[0.22] active:scale-95 backdrop-blur-2xl border border-white/30 text-white shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.55),0_6px_18px_rgba(0,0,0,0.3)] transition cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Grouped iOS 26 Frosted Glass Navigation Tray */}
        <nav
          aria-label="Primary navigation"
          className="rounded-[24px] bg-white/[0.07] border border-white/[0.16] p-1.5 space-y-1 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.28)]"
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }, navIdx) => {
            const active =
              activeTab === id || (activeTab === 'verse' && id === 'path');
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleSelectTab(id)}
                style={isMobileDrawer && mobileOpen ? ({ '--menu-i': navIdx } as CSSProperties) : undefined}
                className={`relative flex w-full items-center gap-3.5 rounded-[18px] active:scale-[0.98] transition-colors cursor-pointer ${
                  isMobileDrawer && mobileOpen ? 'apple-menu-item' : ''
                } ${
                  isMobileDrawer ? 'px-4 py-3 text-[15.5px]' : 'px-3.5 py-2.5 text-[14px]'
                } ${
                  active
                    ? 'text-white font-bold'
                    : 'text-white/75 hover:bg-white/[0.08] hover:text-white font-semibold'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={isMobileDrawer ? 'sidebar-nav-mobile' : 'sidebar-nav-desktop'}
                    transition={amicroPresets.snappy}
                    className="absolute inset-0 rounded-[18px] bg-[#7c3aed] border border-white/25 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.45),0_8px_22px_-6px_rgba(124,58,237,0.55)]"
                  />
                )}
                <Icon
                  className={`relative z-10 ${isMobileDrawer ? 'h-5 w-5' : 'h-[17px] w-[17px]'} shrink-0 ${
                    active ? 'text-white' : 'text-white/75'
                  }`}
                />
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Courses (T1–T6) Grouped Glass Tray */}
      <div
        className={`flex items-center justify-between ${
          isMobileDrawer ? 'px-6 pt-2 pb-2' : 'px-5 pt-1.5 pb-1.5'
        }`}
      >
        <span className="text-[11px] font-bold uppercase tracking-wider text-white/70">
          Courses
        </span>
        {completedVerseKeys.length > 0 && (
          <span className="rounded-full bg-[#7c3aed] px-2 py-0.5 text-[10.5px] font-bold text-white tabular-nums">
            {completedVerseKeys.length} studied
          </span>
        )}
      </div>

      <div
        className={`ios-scroll flex-1 overflow-y-auto overscroll-contain ${
          isMobileDrawer ? 'px-5 pb-3' : 'px-3.5 pb-3'
        }`}
      >
        <div className="rounded-[24px] bg-white/[0.06] border border-white/[0.15] p-1.5 space-y-1 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.24)]">
          {tierList.map((t, tierIdx) => {
            const totalForTier = showRepeatedBismillah
              ? t.verseCount
              : t.uniqueVerseCount || t.verseCount;
            const done = completedByTier[t.tier] || 0;
            const pct =
              totalForTier > 0
                ? Math.min(100, Math.round((done / totalForTier) * 100))
                : 0;
            const isSelected =
              (activeTab === 'path' || activeTab === 'verse') && activeTier === t.tier;

            return (
              <button
                key={t.tier}
                type="button"
                onClick={() => handleSelectTier(t.tier)}
                style={isMobileDrawer && mobileOpen ? ({ '--menu-i': tierIdx + 4 } as CSSProperties) : undefined}
                className={`relative group flex w-full flex-col items-stretch gap-1.5 rounded-[18px] text-left active:scale-[0.98] transition-all cursor-pointer ${
                  isMobileDrawer && mobileOpen ? 'apple-menu-item' : ''
                } ${
                  isMobileDrawer ? 'px-3 py-2.5' : 'px-2.5 py-2'
                } ${
                  isSelected
                    ? 'bg-[#7c3aed] border border-white/25 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.45),0_8px_22px_-6px_rgba(124,58,237,0.5)]'
                    : 'border border-transparent hover:bg-white/[0.09]'
                }`}
              >
                <div className="flex items-center gap-3">
                  {/* Pure White T1–T6 Glass Badges */}
                  <span
                    className={`flex shrink-0 items-center justify-center rounded-xl bg-white text-[#050816] text-[11px] font-extrabold shadow-[0_4px_14px_rgba(255,255,255,0.22)] transition-transform duration-200 group-hover:scale-105 ${
                      isMobileDrawer ? 'h-8 w-8' : 'h-7 w-7'
                    }`}
                  >
                    T{t.tier}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`truncate font-semibold text-white ${
                        isMobileDrawer ? 'text-[14.5px]' : 'text-[13px]'
                      }`}
                    >
                      {t.title}
                    </div>
                    <div
                      className={`text-[11.5px] tabular-nums ${
                        isSelected ? 'text-white/85' : 'text-white/75'
                      }`}
                    >
                      {totalForTier > 0 ? `${totalForTier.toLocaleString()} verses` : 'Loading...'}
                    </div>
                  </div>
                </div>

                {done > 0 && (
                  <div className="flex items-center gap-2 pl-10">
                    <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.16]">
                      <div
                        className="h-full rounded-full transition-all duration-500 bg-white"
                        style={{ width: `${Math.max(4, pct)}%` }}
                      />
                    </div>
                    <span className="text-[10.5px] font-bold text-white/85 tabular-nums">
                      {pct}%
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Frosted Dark Mode Switch + Telemetry Glass Capsule */}
      <div className={isMobileDrawer ? 'p-5 pt-2 space-y-2.5' : 'p-3.5 pt-2 space-y-2'}>
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-white/[0.07] border border-white/[0.16] px-3.5 py-2.5 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.24)]">
          <span className="inline-flex items-center gap-2 text-xs font-bold text-white">
            {isDark ? (
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#7c3aed] text-white">
                <Moon className="h-3.5 w-3.5 text-white fill-white" />
              </span>
            ) : (
              <Sun className="h-4 w-4 text-white" />
            )}
            <span>{isDark ? 'Obsidian Dark' : 'Dark Mode'}</span>
          </span>
          <Switch
            size="sm"
            theme="dark"
            color="#7c3aed"
            checked={isDark}
            onChange={(checked) => setTheme(checked ? 'dark' : 'light')}
            label=""
          />
        </div>

        <button
          type="button"
          onClick={() => handleSelectTab('progress')}
          className="flex w-full items-center justify-between gap-2 rounded-full bg-white/[0.1] hover:bg-white/[0.16] border border-white/[0.24] px-4 py-3 text-xs font-extrabold text-white transition cursor-pointer shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.42),0_10px_24px_-8px_rgba(0,0,0,0.4)]"
          aria-label="View learning progress"
        >
          <span className="inline-flex items-center gap-1.5 text-white tabular-nums">
            <Flame className="h-4 w-4 fill-[#7c3aed] text-[#7c3aed]" />
            <span>{completedVerseKeys.length}</span>
            <span className="font-semibold text-white/75">studied</span>
          </span>
          <span className="inline-flex items-center gap-1 text-white tabular-nums">
            <Zap className="h-4 w-4 fill-[#7c3aed] text-[#7c3aed]" />
            <span>{totalXp} XP</span>
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop / Large iPad: Persistent Floating Apple Liquid Glass Left Sidebar */}
      <aside className="hidden lg:flex lg:w-[278px] xl:w-[290px] shrink-0 flex-col p-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-20 select-none">
        {renderPanelContent(false)}
      </aside>

      {/* Mobile / Tablet: Full-Screen Frosted Apple Liquid Glass Slide-Over Menu */}
      <div
        className={`lg:hidden fixed inset-0 z-50 transition-opacity duration-300 ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        aria-hidden={!mobileOpen}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
          className={`fixed inset-0 z-50 w-screen h-[100dvh] select-none transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            mobileOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          {renderPanelContent(true)}
        </div>
      </div>
    </>
  );
}
