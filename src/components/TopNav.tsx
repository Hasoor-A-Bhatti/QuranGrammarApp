import { Award, BookOpen, Compass, Flame, Sparkles, Zap } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import type { TierNumber } from '../types/grammar';
import { triggerHaptic } from '../utils/nativeIos';
import { BrandMark } from './BrandMark';
import { GlassButton, GlassTabs } from './liquid-glass';

export type NavTab = 'home' | 'path' | 'rules' | 'progress' | 'verse';

interface TopNavProps {
  activeTab: NavTab;
  activeTier: TierNumber;
  totalVerses: number;
  onSelectTab: (tab: Exclude<NavTab, 'verse'>) => void;
}

export function TopNav({ activeTab, onSelectTab }: TopNavProps) {
  const { completedVerseKeys, masteredRuleIds } = useLearning();
  const currentTab: Exclude<NavTab, 'verse'> = activeTab === 'verse' ? 'path' : activeTab;
  const totalXp = completedVerseKeys.length * 10 + masteredRuleIds.length * 25;

  return (
    <header className="sticky top-0 z-30 bg-[#12192b]/74 backdrop-blur-2xl backdrop-saturate-180 border-b border-white/[0.11] pt-[calc(0.5rem+env(safe-area-inset-top,0px))] pb-2.5 px-3.5 sm:px-6 lg:px-8 select-none">
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Apple Dark Liquid Glass Brand Capsule */}
        <div className="min-w-0">
          <GlassButton
            size="md"
            material="clear"
            tint={0.28}
            pull={false}
            onClick={() => {
              triggerHaptic('selection');
              onSelectTab('home');
            }}
            className="!px-3 sm:!px-3.5 !text-white data-[glass-tone=dark]:!text-white data-[glass-tone=light]:!text-white"
            aria-label="Qawa'id Home"
          >
            <span className="inline-flex items-center gap-2 sm:gap-2.5">
              <BrandMark className="h-6 w-6 rounded-lg shrink-0" />
              <span className="font-editorial text-[15.5px] sm:text-[16.5px] font-extrabold tracking-tight text-white">
                Qawa&apos;id
              </span>
              <span
                dir="rtl"
                lang="ar"
                className="hidden sm:inline font-arabic text-base font-bold text-emerald-300 leading-none"
              >
                قَوَاعِد
              </span>
            </span>
          </GlassButton>
        </div>

        {/* Center: Apple Dark WebGL2 Liquid Glass Segmented Navigation */}
        <div className="hidden md:block">
          <div className="rounded-full bg-white/[0.06] p-1 backdrop-blur-xl ring-1 ring-white/[0.12] shadow-[0_8px_28px_-8px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.14)]">
            <GlassTabs
              aria-label="Primary navigation"
              size="md"
              value={currentTab}
              onValueChange={(val) => {
                triggerHaptic('selection');
                onSelectTab(val as Exclude<NavTab, 'verse'>);
              }}
              className="!bg-transparent"
              highlightClassName="bg-white/[0.16] shadow-[0_2px_10px_rgba(0,0,0,0.35)]"
              options={[
                { value: 'home', label: 'Today', icon: <Sparkles className="h-3.5 w-3.5" /> },
                { value: 'path', label: 'Courses', icon: <Compass className="h-3.5 w-3.5" /> },
                { value: 'rules', label: 'Grammar', icon: <BookOpen className="h-3.5 w-3.5" /> },
                { value: 'progress', label: 'Progress', icon: <Award className="h-3.5 w-3.5" /> },
              ]}
            />
          </div>
        </div>

        {/* Right: Apple Dark Liquid Glass Telemetry Capsule */}
        <div className="shrink-0 flex items-center gap-2">
          <GlassButton
            size="md"
            material="clear"
            tint={0.28}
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
