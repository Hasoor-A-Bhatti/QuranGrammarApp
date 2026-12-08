import { Award, BookOpen, Compass, Sparkles } from 'lucide-react';
import { triggerHaptic } from '../utils/nativeIos';
import { GlassLens } from './liquid-glass';
import type { NavTab } from './TopNav';

interface MobileNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: Exclude<NavTab, 'verse'>) => void;
}

export function MobileNav({ activeTab, onSelectTab }: MobileNavProps) {
  const items: { id: Exclude<NavTab, 'verse'>; label: string; icon: typeof Sparkles }[] = [
    { id: 'home', label: 'Today', icon: Sparkles },
    { id: 'path', label: 'Courses', icon: Compass },
    { id: 'rules', label: 'Grammar', icon: BookOpen },
    { id: 'progress', label: 'Progress', icon: Award },
  ];

  const currentTab: Exclude<NavTab, 'verse'> =
    activeTab === 'verse' ? 'path' : activeTab;

  return (
    <nav
      aria-label="Mobile navigation"
      className="md:hidden fixed inset-x-3.5 bottom-[calc(0.625rem+env(safe-area-inset-bottom,0px))] z-30 mx-auto max-w-[390px] select-none"
    >
      <div
        role="radiogroup"
        aria-label="App sections"
        data-glass-host=""
        className="mobile-glass-dock relative isolate grid grid-cols-4 rounded-full p-1.5"
      >
        <GlassLens value={currentTab} />
        {items.map(({ id, label, icon: Icon }) => {
          const active = currentTab === id;
          return (
            <button
              key={id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => {
                triggerHaptic('selection');
                onSelectTab(id);
              }}
              className="relative flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-full py-1.5 px-1 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#7c3aed] active:scale-[0.96] transition-transform"
            >
              {active && (
                <span
                  data-glass-highlight=""
                  className="pointer-events-none absolute inset-0 rounded-full bg-[#7c3aed] ring-1 ring-white/25 shadow-[0_4px_14px_rgba(124,58,237,0.45)] [[data-glass-moving]_&]:opacity-0"
                />
              )}
              <span
                className={`relative z-20 flex flex-col items-center gap-1 transition-colors ${
                  active
                    ? 'text-white [[data-glass-traveling]_&]:text-white/75'
                    : 'text-white/75'
                }`}
              >
                <Icon className="h-[19px] w-[19px] stroke-[2.2]" />
                <span className="text-[10px] font-bold tracking-wide leading-none">
                  {label}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
