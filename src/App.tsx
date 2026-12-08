import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CurriculumPathView } from './components/CurriculumPathView';
import { GeometricPattern } from './components/GeometricPattern';
import { HomeView } from './components/HomeView';
import { GlassToaster } from './components/liquid-glass/glass-toast';
import { ProgressView } from './components/ProgressView';
import { RulesLexiconView } from './components/RulesLexiconView';
import { Sidebar, type NavTab } from './components/Sidebar';
import { TopNav } from './components/TopNav';
import { VerseLessonView } from './components/VerseLessonView';
import { LearningProvider } from './context/LearningContext';
import { fetchArabicRules, fetchCurriculumIndex } from './data/curriculumService';
import type {
  ArabicRulesCatalog,
  CurriculumIndex,
  TierNumber,
} from './types/grammar';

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
  const [curriculumIndex, setCurriculumIndex] = useState<CurriculumIndex | null>(null);
  const [rulesCatalog, setRulesCatalog] = useState<ArabicRulesCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [dataWarnings, setDataWarnings] = useState<string[]>([]);
  const [route, setRoute] = useState<RouteState>(parseHashRoute);
  const [sidebarOpen, setSidebarOpen] = useState(false);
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
      setSidebarOpen(false);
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

  if (loading && !curriculumIndex && !rulesCatalog) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#f5f5f7] pt-safe pb-safe text-[#070b18]/75">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#3b82f6] shadow-[0_8px_28px_rgba(59,130,246,0.45)] text-white">
          <Loader2 className="h-7 w-7 animate-spin" />
        </div>
        <p className="text-base font-bold tracking-tight text-[#070b18]">Loading Qawa&apos;id...</p>
      </div>
    );
  }

  return (
    <div className="relative flex h-[100dvh] overflow-hidden text-[#070b18] bg-[#f5f5f7]">
      {/* Apple.com Light Canvas (#F5F5F7) + Soft Royal Blue Light Shapes & Geometric Lattice for Live Glassmorphism Refraction */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#f5f5f7]" aria-hidden="true">
        {/* Subtle drifting royal-blue ambient pools behind the light canvas */}
        <div
          className="apple-orb-drift absolute -top-24 -left-24 h-[400px] w-[400px] rounded-full bg-[#3b82f6]/[0.10] blur-[95px]"
        />
        <div
          className="apple-orb-drift-slow absolute top-[28%] -right-28 h-[440px] w-[440px] rounded-full bg-[#60a5fa]/[0.11] blur-[105px]"
        />
        <div
          className="apple-orb-drift absolute -bottom-24 left-[18%] h-[380px] w-[380px] rounded-full bg-[#3b82f6]/[0.09] blur-[95px]"
        />
        <GeometricPattern variant="rosette" color="#070b18" opacity={0.08} />
        <div
          className="absolute inset-0 opacity-[0.042]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #070b18 1px, transparent 1px), linear-gradient(to bottom, #070b18 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      {/* Apple macOS Tahoe / iOS 26 Floating Liquid Glass Left Side Menu */}
      <Sidebar
        activeTab={route.tab}
        activeTier={activeTierForGlow}
        tiers={curriculumIndex?.tiers ?? []}
        mobileOpen={sidebarOpen}
        onCloseMobile={() => setSidebarOpen(false)}
        onSelectTab={navigateTab}
        onSelectTier={(tier) => openTier(tier)}
      />

      {/* Main Content Column with Sticky Apple Liquid Glass Top Bar */}
      <main
        ref={mainScrollRef}
        className="ios-scroll relative z-10 min-w-0 flex-1 overflow-y-auto overflow-x-clip overscroll-contain pb-[calc(2.25rem+env(safe-area-inset-bottom,0px))]"
      >
        <TopNav
          activeTab={route.tab}
          activeTier={activeTierForGlow}
          totalVerses={curriculumIndex?.uniqueCurriculumVerses ?? 1382}
          onSelectTab={navigateTab}
          onOpenSidebar={() => setSidebarOpen(true)}
        />
        {/* Defensive Banner if data JSONs are still being generated or unreachable */}
        {dataWarnings.length > 0 && (
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 mt-4">
            <div className="rounded-2xl bg-[#3b82f6]/16 border border-[#3b82f6]/40 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-white">
                <AlertCircle className="h-4 w-4 text-[#60a5fa] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold">Some curriculum datasets are still preparing:</div>
                  <div className="text-white/75">{dataWarnings.join(' • ')}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => loadCoreData(true)}
                className="btn-3d btn-3d-orange px-3.5 py-1.5 text-xs"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          </div>
        )}

        <div
          key={`${route.tab}-${route.tab === 'verse' ? route.alislamKey : ''}`}
          className="apple-view-enter"
        >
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
        </div>
      </main>

      {/* Root Liquid Glass Notifications */}
      <GlassToaster
        side="top"
        align="center"
        offset={14}
        gather={false}
        className="mt-[env(safe-area-inset-top,0px)]"
      />
    </div>
  );
}

export default function App() {
  return (
    <LearningProvider>
      <AppShell />
    </LearningProvider>
  );
}
