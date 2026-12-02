import { AlertCircle, Loader2, LogOut, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CurriculumPathView } from './components/CurriculumPathView';
import { HomeView } from './components/HomeView';
import { LoginView } from './components/LoginView';
import { MobileNav } from './components/MobileNav';
import { ProgressView } from './components/ProgressView';
import { RulesLexiconView } from './components/RulesLexiconView';
import { Sidebar, type NavTab } from './components/Sidebar';
import { VerseLessonView } from './components/VerseLessonView';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LearningProvider } from './context/LearningContext';
import { fetchArabicRules, fetchCurriculumIndex } from './data/curriculumService';
import type {
  ArabicRulesCatalog,
  CurriculumIndex,
  TierNumber,
} from './types/grammar';
import { getTierTheme } from './utils/theme';

interface RouteState {
  tab: NavTab;
  tier: TierNumber;
  alislamKey: string | null;
  ruleId: string | null;
  pathRuleFilter: string | null;
  pathSurahFilter: number | null;
}

function clampTier(raw: string | null | undefined, fallback: TierNumber = 1): TierNumber {
  const n = Number(raw);
  if (Number.isInteger(n) && n >= 1 && n <= 6) return n as TierNumber;
  return fallback;
}

function parseHashRoute(): RouteState {
  const rawHash = window.location.hash.replace(/^#\/?/, '');
  const [pathPart, queryPart] = rawHash.split('?');
  const cleanPath = (pathPart || '').replace(/\/+$/, '');
  const params = new URLSearchParams(queryPart || '');

  // #/verse/:tier/:alislamKey
  if (cleanPath.startsWith('verse/')) {
    const segments = cleanPath.split('/');
    if (segments.length >= 3) {
      try {
        const tier = clampTier(segments[1], 1);
        const key = decodeURIComponent(segments.slice(2).join('/'));
        if (key) {
          return {
            tab: 'verse',
            tier,
            alislamKey: key,
            ruleId: null,
            pathRuleFilter: null,
            pathSurahFilter: null,
          };
        }
      } catch {
        // Fallback below
      }
    }
  }

  // #/rules or #/rules/:ruleId
  if (cleanPath === 'rules' || cleanPath.startsWith('rules/')) {
    let ruleId: string | null = null;
    if (cleanPath.startsWith('rules/')) {
      try {
        ruleId = decodeURIComponent(cleanPath.slice('rules/'.length)) || null;
      } catch {
        ruleId = null;
      }
    }
    return {
      tab: 'rules',
      tier: 1,
      alislamKey: null,
      ruleId,
      pathRuleFilter: null,
      pathSurahFilter: null,
    };
  }

  // #/path?tier=N&rule=...&surah=...
  if (cleanPath === 'path') {
    const surahNum = Number(params.get('surah'));
    return {
      tab: 'path',
      tier: clampTier(params.get('tier'), 1),
      alislamKey: null,
      ruleId: null,
      pathRuleFilter: params.get('rule') || null,
      pathSurahFilter: Number.isInteger(surahNum) && surahNum >= 1 && surahNum <= 114 ? surahNum : null,
    };
  }

  if (cleanPath === 'progress') {
    return {
      tab: 'progress',
      tier: 1,
      alislamKey: null,
      ruleId: null,
      pathRuleFilter: null,
      pathSurahFilter: null,
    };
  }

  return {
    tab: 'home',
    tier: 1,
    alislamKey: null,
    ruleId: null,
    pathRuleFilter: null,
    pathSurahFilter: null,
  };
}

function buildPathHash(tier: TierNumber, filters?: { rule?: string | null; surah?: number | null }): string {
  const params = new URLSearchParams();
  params.set('tier', String(tier));
  if (filters?.rule) params.set('rule', filters.rule);
  if (filters?.surah) params.set('surah', String(filters.surah));
  return `#/path?${params.toString()}`;
}

function AppShell() {
  const { user, signOut } = useAuth();
  const [curriculumIndex, setCurriculumIndex] = useState<CurriculumIndex | null>(null);
  const [rulesCatalog, setRulesCatalog] = useState<ArabicRulesCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [dataWarnings, setDataWarnings] = useState<string[]>([]);
  const [route, setRoute] = useState<RouteState>(parseHashRoute);
  const mainScrollRef = useRef<HTMLElement | null>(null);

  const loadCoreData = useCallback((force = false) => {
    setLoading(true);
    setDataWarnings([]);

    Promise.allSettled([fetchCurriculumIndex(force), fetchArabicRules(force)]).then(
      ([indexRes, rulesRes]) => {
        const warnings: string[] = [];

        if (indexRes.status === 'fulfilled') {
          setCurriculumIndex(indexRes.value);
        } else {
          warnings.push(
            indexRes.reason instanceof Error
              ? indexRes.reason.message
              : 'Curriculum index is not ready yet.'
          );
        }

        if (rulesRes.status === 'fulfilled') {
          setRulesCatalog(rulesRes.value);
        } else {
          warnings.push(
            rulesRes.reason instanceof Error
              ? rulesRes.reason.message
              : 'Arabic grammar rules catalog is not ready yet.'
          );
        }

        setDataWarnings(warnings);
        setLoading(false);
      }
    );
  }, []);

  useEffect(() => {
    loadCoreData(false);
  }, [loadCoreData]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHashRoute());
      if (mainScrollRef.current) mainScrollRef.current.scrollTop = 0;
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const setHashAndScroll = useCallback((nextHash: string) => {
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    } else {
      setRoute(parseHashRoute());
    }
    if (mainScrollRef.current) mainScrollRef.current.scrollTop = 0;
  }, []);

  const navigateTab = useCallback(
    (tab: Exclude<NavTab, 'verse'>) => {
      if (tab === 'home') {
        setHashAndScroll('#/');
      } else if (tab === 'path') {
        setHashAndScroll(buildPathHash(route.tier));
      } else if (tab === 'rules') {
        setHashAndScroll('#/rules');
      } else {
        setHashAndScroll('#/progress');
      }
    },
    [route.tier, setHashAndScroll]
  );

  const openTier = useCallback(
    (tier: TierNumber, filters?: { rule?: string | null; surah?: number | null }) => {
      setHashAndScroll(buildPathHash(tier, filters));
    },
    [setHashAndScroll]
  );

  const openVerse = useCallback(
    (tier: TierNumber, alislamKey: string) => {
      setHashAndScroll(`#/verse/${tier}/${encodeURIComponent(alislamKey)}`);
    },
    [setHashAndScroll]
  );

  const openRule = useCallback(
    (ruleId?: string) => {
      if (ruleId) {
        setHashAndScroll(`#/rules/${encodeURIComponent(ruleId)}`);
      } else {
        setHashAndScroll('#/rules');
      }
    },
    [setHashAndScroll]
  );

  const activeTierForGlow: TierNumber =
    route.tab === 'path' || route.tab === 'verse' ? route.tier : 1;
  const glowTheme = getTierTheme(activeTierForGlow);

  if (loading && !curriculumIndex && !rulesCatalog) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#eef2f7] pt-safe pb-safe text-slate-600">
        <Loader2 className="h-7 w-7 animate-spin text-emerald-600" />
        <p className="text-sm font-semibold">Loading Qawa&apos;id Arabic &amp; Grammar Studio...</p>
      </div>
    );
  }

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-[#eef2f7] text-slate-900">
      {/* Luminous Liquid Glass Aurora Mesh Background */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-36 -left-28 h-[560px] w-[560px] rounded-full blur-[125px] opacity-[0.32] transition-colors duration-700"
          style={{ backgroundColor: glowTheme.orbPrimary }}
        />
        <div
          className="absolute top-1/3 -right-28 h-[520px] w-[520px] rounded-full blur-[135px] opacity-[0.24] transition-colors duration-700"
          style={{ backgroundColor: glowTheme.orbSecondary }}
        />
        <div
          className="absolute -bottom-36 left-1/4 h-[500px] w-[500px] rounded-full blur-[140px] opacity-[0.20] transition-colors duration-700"
          style={{ backgroundColor: '#6366f1' }}
        />
      </div>

      {/* Main Workspace: Desktop Sidebar + Frosted Viewport */}
      <div className="relative z-10 flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          activeTab={route.tab}
          activeTier={route.tab === 'path' || route.tab === 'verse' ? route.tier : null}
          tiers={curriculumIndex?.tiers ?? []}
          onSelectTab={navigateTab}
          onSelectTier={(tier) => openTier(tier)}
        />

        <main
          ref={mainScrollRef}
          className="relative min-w-0 flex-1 overflow-y-auto overscroll-contain lg:m-3 lg:rounded-3xl lg:glass-panel lg:ring-1 lg:ring-slate-900/[0.08] pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] lg:pb-6"
        >
          {/* Compact Mobile Account Bar */}
          {user && (
            <div className="lg:hidden sticky top-0 z-20 flex items-center justify-between gap-2 px-4 py-2.5 pt-[calc(0.625rem+env(safe-area-inset-top,0px))] bg-[#eef2f7]/80 backdrop-blur-xl border-b border-slate-900/[0.06]">
              <div className="flex items-center gap-2 min-w-0">
                {user.picture ? (
                  <img
                    src={user.picture}
                    alt={user.name}
                    referrerPolicy="no-referrer"
                    className="h-7 w-7 shrink-0 rounded-full object-cover ring-2 ring-white shadow-xs"
                  />
                ) : (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-[11px] font-extrabold text-white">
                    {user.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="truncate text-xs font-extrabold text-slate-900">{user.name}</div>
                  <div className="truncate text-[10px] font-medium text-slate-500">{user.email}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={signOut}
                className="glass-control inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:text-rose-700 transition cursor-pointer shrink-0"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          )}

          {/* Defensive Banner if data JSONs are still being generated or unreachable */}
          {dataWarnings.length > 0 && (
            <div className="mx-4 sm:mx-6 mt-4 rounded-2xl bg-amber-50/90 px-4 py-3 ring-1 ring-amber-300/60 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-amber-950">
                <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Some curriculum datasets are still preparing:</div>
                  <div className="text-amber-800">{dataWarnings.join(' • ')}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => loadCoreData(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 transition cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          )}

          {route.tab === 'home' && (
            <HomeView
              curriculumIndex={curriculumIndex}
              rulesCatalog={rulesCatalog}
              onOpenTier={(tier) => openTier(tier)}
              onOpenVerse={openVerse}
              onOpenRule={openRule}
              onOpenProgress={() => navigateTab('progress')}
            />
          )}

          {route.tab === 'path' && (
            <CurriculumPathView
              curriculumIndex={curriculumIndex}
              rulesCatalog={rulesCatalog}
              selectedTier={route.tier}
              initialRuleFilter={route.pathRuleFilter}
              initialSurahFilter={route.pathSurahFilter}
              onChangeTier={(nextTier) =>
                openTier(nextTier, {
                  rule: route.pathRuleFilter,
                  surah: route.pathSurahFilter,
                })
              }
              onChangeFilters={(filters) => openTier(route.tier, filters)}
              onOpenVerse={openVerse}
              onOpenRule={(ruleId) => openRule(ruleId)}
            />
          )}

          {route.tab === 'verse' && route.alislamKey && (
            <VerseLessonView
              tier={route.tier}
              alislamKey={route.alislamKey}
              rulesCatalog={rulesCatalog}
              onBackToPath={(tier) => openTier(tier)}
              onOpenVerse={openVerse}
              onOpenRule={(ruleId) => openRule(ruleId)}
            />
          )}

          {route.tab === 'rules' && (
            <RulesLexiconView
              rulesCatalog={rulesCatalog}
              selectedRuleId={route.ruleId}
              onSelectRuleId={(ruleId) => openRule(ruleId || undefined)}
              onPracticeRuleInPath={(ruleId, tier) => openTier(tier, { rule: ruleId })}
            />
          )}

          {route.tab === 'progress' && (
            <ProgressView
              curriculumIndex={curriculumIndex}
              rulesCatalog={rulesCatalog}
              onOpenTier={(tier, filters) => openTier(tier, filters)}
              onOpenVerse={openVerse}
              onOpenRule={(ruleId) => openRule(ruleId)}
            />
          )}
        </main>
      </div>

      {/* Mobile Floating Liquid Glass Bottom Dock */}
      <MobileNav activeTab={route.tab} onSelectTab={navigateTab} />
    </div>
  );
}

function AuthenticatedApp() {
  const { user } = useAuth();

  if (!user) {
    return <LoginView />;
  }

  return (
    <LearningProvider key={user.sub} userId={user.sub}>
      <AppShell />
    </LearningProvider>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AuthenticatedApp />
    </AuthProvider>
  );
}
