import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { CurriculumPathView } from './components/CurriculumPathView';
import { HomeView } from './components/HomeView';
import { MobileNav } from './components/MobileNav';
import { ProgressView } from './components/ProgressView';
import { RulesLexiconView } from './components/RulesLexiconView';
import { Sidebar, type NavTab } from './components/Sidebar';
import { VerseLessonView } from './components/VerseLessonView';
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
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-[#f3eee5] paper-grain pt-safe pb-safe text-stone-600">
        <Loader2 className="h-6 w-6 animate-spin text-[#1e4d3b]" />
        <p className="font-display text-base text-stone-800">Preparing Qawa&apos;id...</p>
      </div>
    );
  }

  return (
    <div className="relative flex h-[100dvh] flex-col overflow-hidden bg-[#f3eee5] text-stone-900">
      {/* Organic sunlit watercolor washes + subtle fine paper grain behind frosted glass */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden" aria-hidden="true">
        <div
          className="absolute -top-44 -left-32 h-[620px] w-[620px] rounded-full blur-[130px] opacity-[0.42] transition-colors duration-700"
          style={{ backgroundColor: glowTheme.orbPrimary }}
        />
        <div
          className="absolute top-1/4 -right-36 h-[560px] w-[560px] rounded-full blur-[140px] opacity-[0.38] transition-colors duration-700"
          style={{ backgroundColor: glowTheme.orbSecondary }}
        />
        <div
          className="absolute -bottom-44 left-1/3 h-[540px] w-[540px] rounded-full blur-[150px] opacity-[0.32]"
          style={{ backgroundColor: '#e4d2b4' }}
        />
        <div className="absolute inset-0 paper-grain" />
      </div>

      {/* Main Workspace: Editorial Desktop Rail + Frosted Study Pane */}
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
          className="relative min-w-0 flex-1 overflow-y-auto overscroll-contain lg:my-3 lg:mr-3 lg:rounded-[28px] lg:glass-panel pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] lg:pb-8"
        >
          {/* Defensive Banner if data JSONs are still being generated or unreachable */}
          {dataWarnings.length > 0 && (
            <div className="mx-4 sm:mx-6 mt-4 rounded-2xl bg-[#f8f2e4]/95 px-4 py-3 ring-1 ring-[#9c6b1c]/25 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-stone-800">
                <AlertCircle className="h-4 w-4 text-[#9c6b1c] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">Some curriculum datasets are still preparing:</div>
                  <div className="text-stone-600">{dataWarnings.join(' • ')}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => loadCoreData(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#9c6b1c] px-3 py-1.5 text-xs font-semibold text-[#faf7f0] hover:bg-[#7f5614] transition cursor-pointer"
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

export default function App() {
  return (
    <LearningProvider>
      <AppShell />
    </LearningProvider>
  );
}
