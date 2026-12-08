import { PanelLeft } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import { useAppTheme } from '../context/ThemeContext';
import type { TierNumber } from '../types/grammar';
import { triggerHaptic } from '../utils/nativeIos';
import { BrandMark } from './BrandMark';
import { DynamicStudyIsland, ThemeModeToggle } from './amicro';
import { GlassButton } from './liquid-glass';
import type { NavTab } from './Sidebar';

export type { NavTab };

interface TopNavProps {
  activeTab: NavTab;
  activeTier: TierNumber;
  totalVerses: number;
  onSelectTab: (tab: Exclude<NavTab, 'verse'>) => void;
  onOpenSidebar: () => void;
}

const SECTION_TITLES: Record<NavTab, string> = {
  home: 'Today',
  path: 'Courses',
  rules: 'Grammar',
  progress: 'Progress',
  verse: 'Verse Study',
};

export function TopNav({
  activeTab,
  totalVerses,
  onSelectTab,
  onOpenSidebar,
}: TopNavProps) {
  const { completedVerseKeys, masteredRuleIds } = useLearning();
  const { isDark } = useAppTheme();
  const totalXp = completedVerseKeys.length * 10 + masteredRuleIds.length * 25;

  return (
    <header
      className={`sticky top-0 z-30 backdrop-blur-2xl backdrop-saturate-180 border-b transition-colors duration-300 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] pb-2.5 px-3.5 sm:px-6 lg:px-8 select-none ${
        isDark
          ? 'bg-[#050816]/82 border-white/12'
          : 'bg-[#f8fafc]/85 border-[#050816]/10'
      }`}
    >
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Mobile Liquid Glass Menu Trigger + Brand / Desktop Section Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="lg:hidden flex items-center gap-2 min-w-0">
            <GlassButton
              size="md"
              material="tinted"
              pull={false}
              onClick={() => {
                triggerHaptic('selection');
                onOpenSidebar();
              }}
              icon={<PanelLeft className="h-[18px] w-[18px]" />}
              aria-label="Open menu"
              className={`!px-2.5 !text-white shrink-0 ${
                isDark ? 'bg-white/[0.12] border border-white/25' : 'bg-[#050816]'
              }`}
            />

            <button
              type="button"
              onClick={() => {
                triggerHaptic('selection');
                onSelectTab('home');
              }}
              className="inline-flex items-center gap-2 rounded-full py-1 pr-2 text-left cursor-pointer min-w-0"
              aria-label="Qawa'id Home"
            >
              <BrandMark className="h-6 w-6 rounded-lg shrink-0" />
              <span
                className={`font-editorial text-[16px] font-extrabold tracking-tight truncate transition-colors ${
                  isDark ? 'text-white' : 'text-[#050816]'
                }`}
              >
                Qawa&apos;id
              </span>
            </button>
          </div>

          <div className="hidden lg:flex items-center gap-2.5 min-w-0">
            <h1
              className={`font-editorial text-[19px] font-extrabold tracking-tight truncate transition-colors ${
                isDark ? 'text-white' : 'text-[#050816]'
              }`}
            >
              {SECTION_TITLES[activeTab]}
            </h1>
          </div>
        </div>

        {/* Right: Dark Mode Morph Switch + Amicro Morphing Dynamic Study Island */}
        <div className="flex items-center gap-2 shrink-0">
          <ThemeModeToggle compact />
          <DynamicStudyIsland
            studiedCount={completedVerseKeys.length}
            totalVerses={totalVerses}
            masteredRulesCount={masteredRuleIds.length}
            totalXp={totalXp}
            onOpenProgress={() => onSelectTab('progress')}
            onOpenCourses={() => onSelectTab('path')}
          />
        </div>
      </div>
    </header>
  );
}
