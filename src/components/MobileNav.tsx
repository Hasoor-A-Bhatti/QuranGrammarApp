import { Award, BookOpen, Compass, Sparkles } from 'lucide-react';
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
      className="md:hidden fixed inset-x-4 bottom-[calc(0.75rem+env(safe-area-inset-bottom,0px))] z-30 mx-auto max-w-md select-none"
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
              onClick={() => onSelectTab(id)}
              className="relative flex flex-col items-center justify-center gap-0.5 rounded-full py-2 px-1 cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              {active && (
                <span
                  data-glass-highlight=""
                  className="pointer-events-none absolute inset-0 rounded-full bg-white shadow-[0_1px_3px_rgba(15,23,42,0.12)] [[data-glass-moving]_&]:opacity-0"
                />
              )}
              <span
                className={`relative z-20 flex flex-col items-center gap-0.5 transition-colors ${
                  active
                    ? 'text-emerald-700 [[data-glass-traveling]_&]:text-slate-600'
                    : 'text-slate-600'
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
                <span className="text-[10.5px] font-semibold leading-none">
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
