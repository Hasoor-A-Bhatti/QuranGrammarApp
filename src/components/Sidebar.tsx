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
          : 'rounded-[28px]'
      }`}
    >
      {/* Top Brand Header */}
      <div className={isMobileDrawer ? 'px-5 pt-4 pb-4' : 'p-4 pb-3.5'}>
        <div className="mb-5 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => handleSelectTab('home')}
            className="flex min-w-0 flex-1 items-center gap-3 px-1 py-1 text-left group cursor-pointer"
          >
            <BrandMark className={isMobileDrawer ? 'h-9 w-9 shrink-0' : 'h-8 w-8 shrink-0'} />
            <div className="min-w-0 flex items-baseline gap-2">
              <span
                className={`font-editorial font-extrabold tracking-tight text-white group-hover:text-[#ff7643] transition-colors ${
                  isMobileDrawer ? 'text-[20px]' : 'text-[17px]'
                }`}
              >
                Qawa&apos;id
              </span>
              <span
                dir="rtl"
                lang="ar"
                className="font-arabic text-base font-bold text-[#ff7643] leading-none"
              >
                قَوَاعِد
              </span>
            </div>
          </button>

          {isMobileDrawer && (
            <GlassButton
              size="md"
              material="clear"
              tint={0.22}
              pull={false}
              icon={<X className="h-5 w-5" />}
              aria-label="Close menu"
              onClick={() => {
                triggerHaptic('selection');
                onCloseMobile();
              }}
              className="!px-2.5 !text-white data-[glass-tone=dark]:!text-white data-[glass-tone=light]:!text-white shrink-0"
            />
          )}
        </div>

        {/* Primary Apple Glass Navigation */}
        <nav className={isMobileDrawer ? 'space-y-1.5' : 'space-y-1'} aria-label="Primary navigation">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active =
              activeTab === id || (activeTab === 'verse' && id === 'path');
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => handleSelectTab(id)}
                className={`flex w-full items-center gap-3.5 rounded-2xl transition-all cursor-pointer ${
                  isMobileDrawer ? 'px-4 py-3.5 text-[16px]' : 'px-3.5 py-2.5 text-[14px]'
                } ${
                  active
                    ? 'bg-white/[0.16] text-white font-bold shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] ring-1 ring-white/30'
                    : 'text-white/75 hover:bg-white/[0.08] hover:text-white font-semibold'
                }`}
              >
                <Icon
                  className={`${isMobileDrawer ? 'h-5 w-5' : 'h-[17px] w-[17px]'} shrink-0 ${
                    active ? 'text-[#ff5a1f]' : 'text-white/55'
                  }`}
                />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Crisp White Glass Divider */}
      <div className={isMobileDrawer ? 'mx-5 border-t border-white/[0.14]' : 'mx-4 border-t border-white/[0.12]'} />

      {/* Courses (T1–T6) Quick-Jump List */}
      <div
        className={`flex items-center justify-between ${
          isMobileDrawer ? 'px-6 pt-4 pb-2' : 'px-5 pt-3.5 pb-1.5'
        }`}
      >
        <span className="text-[11px] font-bold uppercase tracking-wider text-white/50">
          Courses
        </span>
        {completedVerseKeys.length > 0 && (
          <span className="text-[11px] font-bold text-[#ff7643] tabular-nums">
            {completedVerseKeys.length} studied
          </span>
        )}
      </div>

      <div
        className={`ios-scroll flex-1 overflow-y-auto overscroll-contain space-y-1.5 ${
          isMobileDrawer ? 'px-5 pb-4' : 'px-3 pb-3'
        }`}
      >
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
            (activeTab === 'path' || activeTab === 'verse') && activeTier === t.tier;

          return (
            <button
              key={t.tier}
              type="button"
              onClick={() => handleSelectTier(t.tier)}
              className={`group flex w-full flex-col items-stretch gap-1.5 rounded-2xl text-left transition-all cursor-pointer ${
                isMobileDrawer ? 'px-3.5 py-3' : 'px-3 py-2.5'
              } ${
                isSelected
                  ? 'bg-white/[0.15] ring-1 ring-white/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.34)]'
                  : 'hover:bg-white/[0.08]'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex shrink-0 items-center justify-center rounded-xl text-[11px] font-extrabold ${
                    isMobileDrawer ? 'h-8 w-8' : 'h-7 w-7'
                  } ${theme.iconBg}`}
                >
                  T{t.tier}
                </span>
                <div className="min-w-0 flex-1">
                  <div
                    className={`truncate font-semibold text-white group-hover:text-white ${
                      isMobileDrawer ? 'text-[14.5px]' : 'text-[13px]'
                    }`}
                  >
                    {t.title}
                  </div>
                  <div className="text-[11.5px] text-white/55 tabular-nums">
                    {totalForTier > 0 ? `${totalForTier.toLocaleString()} verses` : 'Loading...'}
                  </div>
                </div>
              </div>

              {done > 0 && (
                <div className="flex items-center gap-2 pl-10">
                  <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/[0.14]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${theme.bar}`}
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                  <span className="text-[10.5px] font-bold text-white/65 tabular-nums">
                    {pct}%
                  </span>
                </div>
              )}
            </button>
          );
        })}
      </div>

      {/* Bottom Telemetry Glass Footer */}
      <div className={isMobileDrawer ? 'p-5 pt-2' : 'p-3 pt-2'}>
        <button
          type="button"
          onClick={() => handleSelectTab('progress')}
          className="flex w-full items-center justify-between gap-2 rounded-2xl bg-white/[0.09] hover:bg-white/[0.15] border border-white/[0.2] px-4 py-3 text-xs font-extrabold text-white transition cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]"
          aria-label="View learning progress"
        >
          <span className="inline-flex items-center gap-1.5 text-[#ff7643] tabular-nums">
            <Flame className="h-4 w-4 fill-[#ff5a1f] text-[#ff5a1f]" />
            <span>{completedVerseKeys.length}</span>
            <span className="font-semibold text-white/65">studied</span>
          </span>
          <span className="inline-flex items-center gap-1 text-[#60a5fa] tabular-nums">
            <Zap className="h-4 w-4 fill-[#3b82f6] text-[#3b82f6]" />
            <span>{totalXp} XP</span>
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop / Large iPad: Persistent Floating Apple Liquid Glass Left Sidebar */}
      <aside className="hidden lg:flex lg:w-[276px] xl:w-[288px] shrink-0 flex-col p-3 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-20 select-none">
        {renderPanelContent(false)}
      </aside>

      {/* Mobile / Tablet: Full-Screen Apple Liquid Glass Slide-Over Menu */}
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
