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
    <header className="sticky top-0 z-30 bg-[#f7f7f7]/78 backdrop-blur-2xl backdrop-saturate-180 border-b border-black/[0.06] pt-[calc(0.5rem+env(safe-area-inset-top,0px))] pb-2.5 px-3.5 sm:px-6 lg:px-8 select-none">
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Apple Liquid Glass Brand Capsule */}
        <div className="min-w-0">
          <GlassButton
            size="md"
            material="clear"
            tint={0.84}
            pull={false}
            onClick={() => {
              triggerHaptic('selection');
              onSelectTab('home');
            }}
            className="!px-3 sm:!px-3.5 !text-[#1f2937] data-[glass-tone=dark]:!text-[#1f2937] data-[glass-tone=light]:!text-[#1f2937]"
            aria-label="Qawa'id Home"
          >
            <span className="inline-flex items-center gap-2 sm:gap-2.5">
              <BrandMark className="h-6 w-6 rounded-lg shrink-0" />
              <span className="font-editorial text-[15.5px] sm:text-[16.5px] font-extrabold tracking-tight text-[#1f2937]">
                Qawa&apos;id
              </span>
              <span
                dir="rtl"
                lang="ar"
                className="hidden sm:inline font-arabic text-base font-bold text-[#15803d] leading-none"
              >
                قَوَاعِد
              </span>
            </span>
          </GlassButton>
        </div>

        {/* Center: Apple WebGL2 Liquid Glass Segmented Navigation (Desktop/Tablet) */}
        <div className="hidden md:block">
          <div className="rounded-full bg-white/85 p-1 backdrop-blur-xl ring-1 ring-black/[0.08] shadow-[0_8px_24px_-8px_rgba(15,23,42,0.14),inset_0_1px_0_rgba(255,255,255,0.95)]">
            <GlassTabs
              aria-label="Primary navigation"
              size="md"
              value={currentTab}
              onValueChange={(val) => {
                triggerHaptic('selection');
                onSelectTab(val as Exclude<NavTab, 'verse'>);
              }}
              className="!bg-black/[0.04]"
              highlightClassName="bg-white shadow-[0_1px_4px_rgba(15,23,42,0.14)]"
              options={[
                { value: 'home', label: 'Today', icon: <Sparkles className="h-3.5 w-3.5" /> },
                { value: 'path', label: 'Courses', icon: <Compass className="h-3.5 w-3.5" /> },
                { value: 'rules', label: 'Grammar', icon: <BookOpen className="h-3.5 w-3.5" /> },
                { value: 'progress', label: 'Progress', icon: <Award className="h-3.5 w-3.5" /> },
              ]}
            />
          </div>
        </div>

        {/* Right: Apple Liquid Glass Capsule with Duolingo Telemetry (Flame + XP + Unit) */}
        <div className="shrink-0 flex items-center gap-2">
          <GlassButton
            size="md"
            material="clear"
            tint={0.84}
            pull={false}
            onClick={() => {
              triggerHaptic('selection');
              onSelectTab('progress');
            }}
            className="!px-3 sm:!px-3.5 !text-[#1f2937] data-[glass-tone=dark]:!text-[#1f2937] data-[glass-tone=light]:!text-[#1f2937]"
            aria-label="View learning progress"
          >
            <span className="inline-flex items-center gap-2.5 text-xs font-extrabold tabular-nums">
              <span className="inline-flex items-center gap-1 text-[#c2410c]">
                <Flame className="h-3.5 w-3.5 fill-[#ea580c] text-[#ea580c]" />
                {completedVerseKeys.length}
              </span>
              <span className="inline-flex items-center gap-1 text-[#a16207]">
                <Zap className="h-3.5 w-3.5 fill-[#eab308] text-[#ca8a04]" />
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
