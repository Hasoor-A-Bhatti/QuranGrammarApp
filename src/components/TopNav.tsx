import { Award, BookOpen, Compass, Sparkles } from 'lucide-react';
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

export function TopNav({ activeTab, activeTier, totalVerses, onSelectTab }: TopNavProps) {
  const { completedVerseKeys } = useLearning();
  const currentTab: Exclude<NavTab, 'verse'> = activeTab === 'verse' ? 'path' : activeTab;
  const pct =
    totalVerses > 0
      ? Math.min(100, Math.round((completedVerseKeys.length / totalVerses) * 100))
      : 0;

  return (
    <header className="sticky top-0 z-30 pt-[calc(0.625rem+env(safe-area-inset-top,0px))] pb-1.5 px-3.5 sm:px-6 lg:px-8 pointer-events-none select-none">
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-2 sm:gap-3">
        {/* Left: Floating Liquid Glass Brand Capsule */}
        <div className="pointer-events-auto min-w-0">
          <GlassButton
            size="md"
            material="clear"
            tint={0.84}
            pull={false}
            onClick={() => onSelectTab('home')}
            className="!px-3 sm:!px-3.5 !text-slate-900 data-[glass-tone=dark]:!text-slate-900 data-[glass-tone=light]:!text-slate-900"
            aria-label="Qawa'id Home"
          >
            <span className="inline-flex items-center gap-2 sm:gap-2.5">
              <BrandMark className="h-6 w-6 rounded-lg shrink-0" />
              <span className="text-[14.5px] sm:text-[15px] font-bold tracking-tight text-slate-900">
                Qawa&apos;id
              </span>
              <span dir="rtl" lang="ar" className="hidden xs:inline sm:inline font-arabic text-base text-emerald-700 leading-none">
                قَوَاعِد
              </span>
            </span>
          </GlassButton>
        </div>

        {/* Center: Floating WebGL2 Liquid Glass Segmented Navigation (Desktop/Tablet) */}
        <div className="hidden md:block pointer-events-auto">
          <div className="rounded-full bg-white/82 p-1 backdrop-blur-xl ring-1 ring-slate-900/[0.08] shadow-[0_8px_28px_-8px_rgba(15,23,42,0.16),inset_0_1px_0_rgba(255,255,255,0.95)]">
            <GlassTabs
              aria-label="Primary navigation"
              size="md"
              value={currentTab}
              onValueChange={(val) => {
                triggerHaptic('selection');
                onSelectTab(val as Exclude<NavTab, 'verse'>);
              }}
              className="!bg-slate-900/[0.05]"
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

        {/* Right: Floating Live Progress / Active Course Capsule */}
        <div className="pointer-events-auto shrink-0 flex items-center gap-2">
          <GlassButton
            size="md"
            material="clear"
            tint={0.84}
            pull={false}
            onClick={() => onSelectTab('progress')}
            className="!px-3 sm:!px-3.5 !text-slate-900 data-[glass-tone=dark]:!text-slate-900 data-[glass-tone=light]:!text-slate-900"
          >
            <span className="inline-flex items-center gap-1.5 sm:gap-2 text-xs font-semibold text-slate-800 tabular-nums">
              <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)] shrink-0" />
              {completedVerseKeys.length > 0 ? (
                <>
                  <span className="sm:hidden">{completedVerseKeys.length} · {pct}%</span>
                  <span className="hidden sm:inline">{completedVerseKeys.length} studied · {pct}%</span>
                </>
              ) : (
                <>
                  <span className="sm:hidden">Tier {activeTier}</span>
                  <span className="hidden sm:inline">Tier {activeTier} · 36 Lessons</span>
                </>
              )}
            </span>
          </GlassButton>
        </div>
      </div>
    </header>
  );
}
