import {
  Award,
  BookOpen,
  Compass,
  GraduationCap,
  Home,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLearning } from '../context/LearningContext';
import type { TierNumber, TierSummary } from '../types/grammar';
import { getTierTheme } from '../utils/theme';

export type NavTab = 'home' | 'path' | 'rules' | 'progress' | 'verse';

interface SidebarProps {
  activeTab: NavTab;
  activeTier: TierNumber | null;
  tiers: TierSummary[];
  onSelectTab: (tab: Exclude<NavTab, 'verse'>) => void;
  onSelectTier: (tier: TierNumber) => void;
}

const FALLBACK_TIERS: { tier: TierNumber; title: string; arabicTitle: string; range: string }[] = [
  { tier: 1, title: 'Reading & Harakat', arabicTitle: 'الحروف والحركات', range: '0–18' },
  { tier: 2, title: 'Word Decoding', arabicTitle: 'القراءة والوصل', range: '18–32' },
  { tier: 3, title: 'Core Tajweed', arabicTitle: 'أحكام التجويد', range: '32–48' },
  { tier: 4, title: 'Waqf & Cadence', arabicTitle: 'الوقف والابتداء', range: '48–64' },
  { tier: 5, title: 'Morphology (Sarf)', arabicTitle: 'الصرف والتراكيب', range: '64–80' },
  { tier: 6, title: 'Advanced Syntax', arabicTitle: 'النحو والآيات الطوال', range: '80–100' },
];

export function Sidebar({
  activeTab,
  activeTier,
  tiers,
  onSelectTab,
  onSelectTier,
}: SidebarProps) {
  const { user, signOut } = useAuth();
  const { completedByTier, showRepeatedBismillah, completedVerseKeys } = useLearning();

  const navItems: { id: Exclude<NavTab, 'verse'>; label: string; icon: typeof Home }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'path', label: 'Learning Path', icon: Compass },
    { id: 'rules', label: 'Rules & Lexicon', icon: BookOpen },
    { id: 'progress', label: 'My Progress', icon: Award },
  ];

  return (
    <aside className="hidden lg:flex lg:w-72 xl:w-80 shrink-0 flex-col gap-3 p-3 pr-0 pb-3 select-none">
      {/* Brand + Main Nav */}
      <div className="glass-panel rounded-3xl p-4 ring-1 ring-slate-900/[0.08]">
        <button
          type="button"
          onClick={() => onSelectTab('home')}
          className="mb-4 flex w-full items-center gap-3 text-left group cursor-pointer"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/25">
            <Sparkles className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="text-base font-extrabold tracking-tight text-slate-900 group-hover:text-emerald-700 transition-colors">
                Qawa&apos;id
              </span>
              <span dir="rtl" className="font-arabic text-sm font-bold text-emerald-700/80">
                قَوَاعِد
              </span>
            </div>
            <div className="text-[11px] font-medium text-slate-500">
              Quranic Arabic &amp; Grammar
            </div>
          </div>
        </button>

        <nav className="space-y-1" aria-label="Primary navigation">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active =
              activeTab === id || (activeTab === 'verse' && id === 'path');
            return (
              <button
                key={id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => onSelectTab(id)}
                className={`flex w-full items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-white/90 text-slate-900 shadow-sm ring-1 ring-slate-900/[0.08]'
                    : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'text-emerald-600' : ''}`} />
                <span>{label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* 6-Tier Quick Jump Shelf */}
      <div className="glass-panel flex min-h-0 flex-1 flex-col rounded-3xl ring-1 ring-slate-900/[0.08]">
        <div className="flex items-center justify-between px-4 pt-4 pb-2.5">
          <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
            <GraduationCap className="h-3.5 w-3.5 text-emerald-600" />
            6-Tier Curriculum
          </span>
          <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
            {completedVerseKeys.length} studied
          </span>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-2.5 pb-3 space-y-1.5">
          {(tiers.length > 0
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
              }))
          ).map((t) => {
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
                className={`group flex w-full flex-col gap-1.5 rounded-2xl p-2.5 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'bg-white/95 shadow-sm ring-1 ring-slate-900/[0.09]'
                    : 'hover:bg-white/65'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <div
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold shadow-xs ${theme.iconBg}`}
                  >
                    T{t.tier}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-bold text-slate-900">
                      {t.title}
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                      <span>
                        {totalForTier > 0 ? `${totalForTier.toLocaleString()} verses` : 'Loading...'}
                      </span>
                      <span dir="rtl" className="font-arabic text-xs text-slate-600">
                        {t.arabicTitle}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Mini completion bar */}
                <div className="flex items-center gap-2 pl-10">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-900/[0.07]">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${theme.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 tabular-nums w-7 text-right">
                    {pct}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Signed-in Google Profile Card */}
      {user && (
        <div className="glass-panel rounded-3xl p-3 ring-1 ring-slate-900/[0.08] flex items-center gap-2.5">
          {user.picture ? (
            <img
              src={user.picture}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="h-9 w-9 shrink-0 rounded-full object-cover ring-2 ring-white shadow-xs"
            />
          ) : (
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-xs font-extrabold text-white shadow-xs">
              {user.name.slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-extrabold text-slate-900">{user.name}</div>
            <div className="truncate text-[11px] font-medium text-slate-500">{user.email}</div>
          </div>
          <button
            type="button"
            onClick={signOut}
            aria-label="Sign out"
            title="Sign out"
            className="glass-control flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-slate-600 hover:text-rose-700 transition cursor-pointer"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      )}
    </aside>
  );
}
