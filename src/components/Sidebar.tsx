import {
  Award,
  BookOpen,
  Compass,
  Home,
} from 'lucide-react';
import { useLearning } from '../context/LearningContext';
import type { TierNumber, TierSummary } from '../types/grammar';
import { getTierTheme } from '../utils/theme';
import { BrandMark } from './BrandMark';

export type NavTab = 'home' | 'path' | 'rules' | 'progress' | 'verse';

interface SidebarProps {
  activeTab: NavTab;
  activeTier: TierNumber | null;
  tiers: TierSummary[];
  onSelectTab: (tab: Exclude<NavTab, 'verse'>) => void;
  onSelectTier: (tier: TierNumber) => void;
}

const FALLBACK_TIERS: { tier: TierNumber; title: string; arabicTitle: string }[] = [
  { tier: 1, title: 'Reading & Harakat', arabicTitle: 'الحروف والحركات' },
  { tier: 2, title: 'Word Decoding', arabicTitle: 'القراءة والوصل' },
  { tier: 3, title: 'Core Tajweed', arabicTitle: 'أحكام التجويد' },
  { tier: 4, title: 'Waqf & Cadence', arabicTitle: 'الوقف والابتداء' },
  { tier: 5, title: 'Morphology (Sarf)', arabicTitle: 'الصرف والتراكيب' },
  { tier: 6, title: 'Advanced Syntax', arabicTitle: 'النحو والآيات الطوال' },
];

export function Sidebar({
  activeTab,
  activeTier,
  tiers,
  onSelectTab,
  onSelectTier,
}: SidebarProps) {
  const { completedByTier, showRepeatedBismillah, completedVerseKeys } = useLearning();

  const navItems: { id: Exclude<NavTab, 'verse'>; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'path', label: 'Reading Path', icon: Compass },
    { id: 'rules', label: 'Rules', icon: BookOpen },
    { id: 'progress', label: 'Progress', icon: Award },
  ];

  const tierList =
    tiers.length > 0
      ? tiers
      : FALLBACK_TIERS.map((f) => ({
          tier: f.tier,
          slug: `tier-${f.tier}`,
          title: f.title,
          arabicTitle: f.arabicTitle,
          description: '',
          colorToken: undefined,
          minScore: 0,
          maxScore: 0,
          verseCount: 0,
          uniqueVerseCount: 0,
          rankStart: 0,
          rankEnd: 0,
          dataPath: '',
        }));

  return (
    <aside className="hidden lg:flex lg:w-[264px] xl:w-[280px] shrink-0 flex-col gap-3 p-3 select-none">
      {/* Brand + Primary Navigation */}
      <div className="glass-panel rounded-[26px] p-4">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="mb-4 flex w-full items-center gap-3 text-left group cursor-pointer"
        >
          <BrandMark className="h-9 w-9" />
          <div className="min-w-0 flex-1 flex items-baseline gap-2">
            <span className="text-[17px] font-bold tracking-tight text-stone-900 group-hover:text-[#1e4d3b] transition-colors">
              Qawa&apos;id
            </span>
            <span dir="rtl" lang="ar" className="font-arabic text-base text-[#1e4d3b]/80">
              قَوَاعِد
            </span>
          </div>
        </button>

        <nav className="space-y-0.5" aria-label="Primary navigation">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active =
              activeTab === id || (activeTab === 'verse' && id === 'path');
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(id)}
                className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-[13.5px] font-medium transition-all cursor-pointer ${
                  active
                    ? 'bg-[#faf7f2] text-stone-900 font-semibold shadow-xs ring-1 ring-stone-900/[0.07]'
                    : 'text-stone-600 hover:bg-[#faf7f2]/60 hover:text-stone-900'
                }`}
              >
                <Icon className={`h-[17px] w-[17px] ${active ? 'text-[#1e4d3b]' : 'text-stone-400'}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* T1–T6 Tiers */}
      <div className="glass-panel flex min-h-0 flex-1 flex-col rounded-[26px]">
        <div className="flex items-center justify-between px-4 pt-4 pb-2.5 border-b border-stone-900/[0.06]">
          <span className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Tiers
          </span>
          {completedVerseKeys.length > 0 && (
            <span className="text-[11px] font-semibold text-[#1e4d3b] tabular-nums">
              {completedVerseKeys.length} read
            </span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-2 space-y-1">
          {tierList.map((t) => {
            const theme = getTierTheme(t.tier, t.colorToken);
            const totalForTier = showRepeatedBismillah
              ? t.verseCount
              : t.uniqueVerseCount || t.verseCount;
            const done = completedByTier[t.tier] || 0;
            const pct = totalForTier > 0 ? Math.min(100, Math.round((done / totalForTier) * 100)) : 0;
            const isSelected =
              (activeTab === 'path' || activeTab === 'verse') && activeTier === t.tier;

            return (
              <button
                key={t.tier}
                type="button"
                onClick={() => onSelectTier(t.tier)}
                className={`group flex w-full flex-col gap-1.5 rounded-2xl px-3 py-2.5 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-[#faf7f2] shadow-xs ring-1 ring-stone-900/[0.08]'
                    : 'hover:bg-[#faf7f2]/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[11px] font-bold ${theme.badge}`}
                  >
                    T{t.tier}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-semibold text-stone-900">
                      {t.title}
                    </div>
                    <div className="text-[11px] text-stone-500 tabular-nums">
                      {totalForTier > 0 ? `${totalForTier.toLocaleString()} verses` : 'Loading...'}
                    </div>
                  </div>
                </div>

                {done > 0 && (
                  <div className="flex items-center gap-2 pl-9">
                    <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-stone-900/[0.08]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${theme.bar}`}
                        style={{ width: `${Math.max(3, pct)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-stone-500 tabular-nums">
                      {pct}%
                    </span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
