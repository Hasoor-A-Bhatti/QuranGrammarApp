import { Flame, PanelLeft, Zap } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import type { TierNumber } from '../types/grammar';
import { triggerHaptic } from '../utils/nativeIos';
import { BrandMark } from './BrandMark';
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

export function TopNav({ activeTab, onSelectTab, onOpenSidebar }: TopNavProps) {
  const { completedVerseKeys, masteredRuleIds } = useLearning();
  const totalXp = completedVerseKeys.length * 10 + masteredRuleIds.length * 25;

  return (
    <header className="sticky top-0 z-30 bg-[#0b1528]/62 backdrop-blur-2xl backdrop-saturate-200 border-b border-white/[0.12] pt-[calc(0.5rem+env(safe-area-inset-top,0px))] pb-2.5 px-3.5 sm:px-6 lg:px-8 select-none">
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Mobile Apple Liquid Glass Menu Trigger + Brand / Desktop Section Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="lg:hidden flex items-center gap-2 min-w-0">
            <GlassButton
              size="md"
              material="clear"
              tint={0.24}
              pull={false}
              onClick={() => {
                triggerHaptic('selection');
                onOpenSidebar();
              }}
              icon={<PanelLeft className="h-[18px] w-[18px]" />}
              aria-label="Open menu"
              className="!px-2.5 !text-white data-[glass-tone=dark]:!text-white data-[glass-tone=light]:!text-white shrink-0"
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
              <span className="font-editorial text-[16px] font-extrabold tracking-tight text-white truncate">
                Qawa&apos;id
              </span>
            </button>
          </div>

          <div className="hidden lg:flex items-center gap-2.5 min-w-0">
            <h1 className="font-editorial text-[19px] font-extrabold tracking-tight text-white truncate">
              {SECTION_TITLES[activeTab]}
            </h1>
          </div>
        </div>

        {/* Right: Apple Liquid Glass Telemetry Capsule (Bright Orange Flame + Cobalt Blue XP) */}
        <div className="shrink-0 flex items-center gap-2">
          <GlassButton
            size="md"
            material="clear"
            tint={0.24}
            pull={false}
            onClick={() => {
              triggerHaptic('selection');
              onSelectTab('progress');
            }}
            className="!px-3 sm:!px-3.5 !text-white data-[glass-tone=dark]:!text-white data-[glass-tone=light]:!text-white"
            aria-label="View learning progress"
          >
            <span className="inline-flex items-center gap-2.5 text-xs font-extrabold tabular-nums">
              <span className="inline-flex items-center gap-1 text-[#ff7643]">
                <Flame className="h-3.5 w-3.5 fill-[#ff5a1f] text-[#ff5a1f]" />
                {completedVerseKeys.length}
              </span>
              <span className="inline-flex items-center gap-1 text-[#60a5fa]">
                <Zap className="h-3.5 w-3.5 fill-[#3b82f6] text-[#3b82f6]" />
                {totalXp}
                <span className="hidden sm:inline">XP</span>
              </span>
            </span>
          </GlassButton>
        </div>
      </div>
    </header>
  );
}
