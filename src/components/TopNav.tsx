import { Award, BookOpen, Compass, Sparkles } from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import type { TierNumber } from '../types/grammar';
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
    <header className="sticky top-0 z-30 pt-3 pb-1 px-4 sm:px-6 lg:px-8 pointer-events-none select-none">
      <div className="mx-auto max-w-6xl flex items-center justify-between gap-3">
        {/* Left: Floating Liquid Glass Brand Capsule */}
        <div className="pointer-events-auto">
          <GlassButton
            size="md"
            material="clear"
            pull={false}
            onClick={() => onSelectTab('home')}
            className="!px-3.5"
            aria-label="Qawa'id Home"
          >
            <span className="inline-flex items-center gap-2.5">
              <BrandMark className="h-6 w-6 rounded-lg" />
              <span className="text-[15px] font-bold tracking-tight text-slate-900">
                Qawa&apos;id
              </span>
              <span dir="rtl" lang="ar" className="font-arabic text-base text-emerald-700 leading-none">
                قَوَاعِد
              </span>
            </span>
          </GlassButton>
        </div>

        {/* Center: Floating WebGL2 Liquid Glass Segmented Navigation (Desktop/Tablet) */}
        <div className="hidden md:block pointer-events-auto">
          <GlassTabs
            aria-label="Primary navigation"
            size="md"
            value={currentTab}
            onValueChange={(val) => onSelectTab(val as Exclude<NavTab, 'verse'>)}
            options={[
              { value: 'home', label: 'Today', icon: <Sparkles className="h-3.5 w-3.5" /> },
              { value: 'path', label: 'Courses', icon: <Compass className="h-3.5 w-3.5" /> },
              { value: 'rules', label: 'Grammar', icon: <BookOpen className="h-3.5 w-3.5" /> },
              { value: 'progress', label: 'Progress', icon: <Award className="h-3.5 w-3.5" /> },
            ]}
          />
        </div>

        {/* Right: Floating Live Progress / Active Course Capsule */}
        <div className="pointer-events-auto flex items-center gap-2">
          <GlassButton
            size="md"
            material="clear"
            pull={false}
            onClick={() => onSelectTab('progress')}
            className="!px-3.5"
          >
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 tabular-nums">
              <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.65)]" />
              {completedVerseKeys.length > 0 ? (
                <span>
                  {completedVerseKeys.length} studied · {pct}%
                </span>
              ) : (
                <span>Tier {activeTier} · 36 Lessons</span>
              )}
            </span>
          </GlassButton>
        </div>
      </div>
    </header>
  );
}
