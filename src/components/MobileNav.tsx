import { Award, BookOpen, Compass, Home } from 'lucide-react';
import type { NavTab } from './Sidebar';

interface MobileNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: Exclude<NavTab, 'verse'>) => void;
}

export function MobileNav({ activeTab, onSelectTab }: MobileNavProps) {
  const items: { id: Exclude<NavTab, 'verse'>; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Desk', icon: Home },
    { id: 'path', label: 'Path', icon: Compass },
    { id: 'rules', label: 'Rules', icon: BookOpen },
    { id: 'progress', label: 'Journal', icon: Award },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="lg:hidden fixed inset-x-0 bottom-0 z-30 glass-dock rounded-t-3xl border-b-0 border-x-0 pb-safe select-none"
    >
      <div className="grid grid-cols-4 h-[66px] px-2">
        {items.map(({ id, label, icon: Icon }) => {
          const active =
            activeTab === id || (activeTab === 'verse' && id === 'path');
          return (
            <button
              key={id}
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => onSelectTab(id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors active:scale-95 ${
                active ? 'text-[#1e4d3b]' : 'text-stone-500 active:text-stone-900'
              }`}
            >
              <span
                className={`flex h-8 w-12 items-center justify-center rounded-full transition-colors ${
                  active ? 'bg-[#1e4d3b]/12 text-[#1e4d3b]' : ''
                }`}
              >
                <Icon className="h-[19px] w-[19px]" />
              </span>
              <span className="text-[11px] font-semibold tracking-wide leading-none">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
