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
  { tier: 1, title: 'Reading, Script & First Sentences', arabicTitle: 'الحروف والجمل البسيطة' },
  { tier: 2, title: 'Cases, Plurals, Pronouns & First Verbs', arabicTitle: 'الإعراب والجموع والإضافة والماضي' },
  { tier: 3, title: 'Imperfect Tense, Kana, Inna & Particles', arabicTitle: 'المضارع وكان وإنَّ والاستفهام والنداء' },
  { tier: 4, title: 'Derived Verbs, Moods, Passive & Relatives', arabicTitle: 'الأفعال المزيدة والنصب والجزم والمجهول' },
  { tier: 5, title: 'Weak Verbs, Elatives & Accusative Syntax', arabicTitle: 'الأفعال المعتلة وأفعل التفضيل والمنصوبات' },
  { tier: 6, title: 'Conditionals, Energetic, Oaths & Classical Syntax', arabicTitle: 'الشرط والتوكيد والقسم والأساليب القرآنية' },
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
    <aside className="hidden lg:flex lg:w-[264px] xl:w-[276px] shrink-0 flex-col p-3 select-none">
      {/* Unified full-height macOS Tahoe sidebar panel */}
      <div className="surface-sidebar flex min-h-0 flex-1 flex-col rounded-[24px] overflow-hidden">
        {/* Brand + Primary Source List */}
        <div className="p-3.5 pb-3">
          <button
            type="button"
            onClick={() => onSelectTab('home')}
            className="mb-3.5 flex w-full items-center gap-2.5 px-1.5 py-1 text-left group cursor-pointer"
          >
            <BrandMark className="h-8 w-8" />
            <div className="min-w-0 flex-1 flex items-baseline gap-2">
              <span className="text-[16px] font-bold tracking-tight text-slate-900 group-hover:text-emerald-700 transition-colors">
                Qawa&apos;id
              </span>
              <span dir="rtl" lang="ar" className="font-arabic text-base text-emerald-700/85">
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
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-[13.5px] transition-all cursor-pointer ${
                    active
                      ? 'bg-white text-slate-900 font-semibold shadow-[0_1px_3px_rgba(15,23,42,0.08)] ring-1 ring-slate-900/[0.06]'
                      : 'text-slate-600 font-medium hover:bg-slate-900/[0.045] hover:text-slate-900'
                  }`}
                >
                  <Icon
                    className={`h-[16px] w-[16px] ${
                      active ? 'text-emerald-600' : 'text-slate-400'
                    }`}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Hairline Section Divider */}
        <div className="mx-3.5 border-t border-slate-900/[0.07]" />

        {/* T1–T6 Tiers Source List */}
        <div className="flex items-center justify-between px-4 pt-3 pb-1.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Tiers
          </span>
          {completedVerseKeys.length > 0 && (
            <span className="text-[11px] font-semibold text-emerald-700 tabular-nums">
              {completedVerseKeys.length} read
            </span>
          )}
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-2.5 pb-3 space-y-0.5">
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
                className={`group flex w-full flex-col items-stretch gap-1.5 rounded-xl px-2.5 py-2 text-left transition-all cursor-pointer ${
                  isSelected
                    ? `bg-white shadow-[0_1px_3px_rgba(15,23,42,0.08)] ring-1 ${theme.ring}`
                    : 'hover:bg-slate-900/[0.04]'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`g2-squircle flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold ${theme.iconBg}`}
                  >
                    T{t.tier}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-semibold text-slate-900">
                      {t.title}
                    </div>
                    <div className="text-[11px] text-slate-500 tabular-nums">
                      {totalForTier > 0 ? `${totalForTier.toLocaleString()} verses` : 'Loading...'}
                    </div>
                  </div>
                </div>

                {done > 0 && (
                  <div className="flex items-center gap-2 pl-8">
                    <div className="h-[3px] flex-1 overflow-hidden rounded-full bg-slate-900/[0.08]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${theme.bar}`}
                        style={{ width: `${Math.max(3, pct)}%` }}
                      />
                    </div>
                    <span className="text-[10px] font-medium text-slate-500 tabular-nums">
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
