import { PanelLeft } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import type { TierNumber } from '../types/grammar';
import { triggerHaptic } from '../utils/nativeIos';
import { BrandMark } from './BrandMark';
import { DynamicStudyIsland } from './amicro';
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
  const totalXp = completedVerseKeys.length * 10 + masteredRuleIds.length * 25;

  return (
    <header className="sticky top-0 z-30 bg-[#f8fafc]/85 backdrop-blur-2xl backdrop-saturate-180 border-b border-[#050816]/10 pt-[calc(0.5rem+env(safe-area-inset-top,0px))] pb-2.5 px-3.5 sm:px-6 lg:px-8 select-none">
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
              className="!px-2.5 bg-[#050816] !text-white shrink-0"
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
              <span className="font-editorial text-[16px] font-extrabold tracking-tight text-[#050816] truncate">
                Qawa&apos;id
              </span>
            </button>
          </div>

          <div className="hidden lg:flex items-center gap-2.5 min-w-0">
            <h1 className="font-editorial text-[19px] font-extrabold tracking-tight text-[#050816] truncate">
              {SECTION_TITLES[activeTab]}
            </h1>
          </div>
        </div>

        {/* Right: Amicro Morphing Dynamic Study Island */}
        <DynamicStudyIsland
          studiedCount={completedVerseKeys.length}
          totalVerses={totalVerses}
          masteredRulesCount={masteredRuleIds.length}
          totalXp={totalXp}
          onOpenProgress={() => onSelectTab('progress')}
          onOpenCourses={() => onSelectTab('path')}
        />
      </div>
    </header>
  );
}
