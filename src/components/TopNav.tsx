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

export function TopNav({
  activeTab,
  onSelectTab,
  onOpenSidebar,
}: TopNavProps) {
  const { completedVerseKeys, masteredRuleIds } = useLearning();
  const totalXp = completedVerseKeys.length * 10 + masteredRuleIds.length * 25;
  const sectionTitle = SECTION_TITLES[activeTab];

  return (
    <header className="sticky top-0 z-30 bg-[#0d1528]/45 backdrop-blur-2xl backdrop-saturate-200 border-b border-white/[0.10] pt-[calc(0.5rem+env(safe-area-inset-top,0px))] pb-2.5 px-3.5 sm:px-6 lg:px-8 select-none">
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-2.5 sm:gap-3">
        {/* Mobile & Tablet (< lg): WebGL2 Liquid Glass Left Menu Trigger + Compact Brand Lockup */}
        <div className="flex min-w-0 items-center gap-2.5 lg:hidden">
          <GlassButton
            size="md"
            material="clear"
            tint={0.26}
            pull={false}
            icon={<PanelLeft className="h-[18px] w-[18px]" />}
            aria-label="Open menu"
            onClick={() => {
              triggerHaptic('light');
              onOpenSidebar();
            }}
            className="!w-10 !px-0 !gap-0 !text-white data-[glass-tone=dark]:!text-white data-[glass-tone=light]:!text-white shrink-0"
          />

          <button
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              onSelectTab('home');
            }}
            className="flex min-w-0 items-center gap-2 rounded-full py-1 pr-2 text-left transition-opacity hover:opacity-90 active:scale-[0.98] cursor-pointer"
            aria-label="Qawa'id Home"
          >
            <BrandMark className="h-7 w-7 rounded-[9px] shrink-0" />
            <span className="font-editorial truncate text-[16px] sm:text-[17px] font-extrabold tracking-tight text-white">
              Qawa&apos;id
            </span>
            <span
              dir="rtl"
              lang="ar"
              className="hidden sm:inline font-arabic text-base font-bold text-emerald-300 leading-none shrink-0"
            >
              قَوَاعِد
            </span>
          </button>
        </div>

        {/* Desktop (lg+): Minimal Airy Current Section Title */}
        <div className="hidden lg:flex min-w-0 items-center gap-2.5">
          <span className="font-editorial truncate text-[17px] font-extrabold tracking-tight text-white/95">
            {sectionTitle}
          </span>
        </div>

        {/* Right (All Screens): WebGL2 Liquid Glass Telemetry Capsule */}
        <div className="shrink-0 flex items-center gap-2">
          <GlassButton
            size="md"
            material="clear"
            tint={0.26}
            pull={false}
            onClick={() => {
              triggerHaptic('selection');
              onSelectTab('progress');
            }}
            className="!px-3 sm:!px-3.5 !text-white data-[glass-tone=dark]:!text-white data-[glass-tone=light]:!text-white"
            aria-label="View learning progress"
          >
            <span className="inline-flex items-center gap-2.5 text-xs font-extrabold tabular-nums">
              <span className="inline-flex items-center gap-1 text-orange-300">
                <Flame className="h-3.5 w-3.5 fill-orange-400 text-orange-400" />
                {completedVerseKeys.length}
              </span>
              <span className="inline-flex items-center gap-1 text-amber-300">
                <Zap className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                {totalXp.toLocaleString()}
                <span className="hidden sm:inline">XP</span>
              </span>
            </span>
          </GlassButton>
        </div>
      </div>
    </header>
  );
}
