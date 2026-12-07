import type {
  ArabicLetter,
  ArabicRulesCatalog,
  CurriculumIndex,
  GrammarRule,
  SortedVerse,
  TierData,
  TierNumber,
} from '../types/grammar';

const DATA_VERSION = '2026-12-07-retailored-v3';

let indexPromise: Promise<CurriculumIndex> | null = null;
let rulesPromise: Promise<ArabicRulesCatalog> | null = null;
const tierPromises = new Map<TierNumber, Promise<TierData>>();
const tierCache = new Map<TierNumber, TierData>();

async function fetchJsonStrict<T>(url: string, label: string): Promise<T> {
  const versionedUrl = `${url}${url.includes('?') ? '&' : '?'}v=${DATA_VERSION}`;
  const res = await fetch(versionedUrl, { cache: 'default' });
  if (!res.ok) {
    throw new Error(`${label} could not be loaded (HTTP ${res.status}).`);
  }
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/html')) {
    throw new Error(`${label} is not available yet at ${url}.`);
  }
  return (await res.json()) as T;
}

export function fetchCurriculumIndex(force = false): Promise<CurriculumIndex> {
  if (!indexPromise || force) {
    indexPromise = fetchJsonStrict<CurriculumIndex>(
      '/data/curriculum-index.json',
      'Curriculum index'
    ).catch((err) => {
      indexPromise = null;
      throw err;
    });
  }
  return indexPromise;
}

export function fetchArabicRules(force = false): Promise<ArabicRulesCatalog> {
  if (!rulesPromise || force) {
    rulesPromise = fetchJsonStrict<ArabicRulesCatalog>(
      '/data/arabic-rules.json',
      'Arabic grammar rules catalog'
    ).catch((err) => {
      rulesPromise = null;
      throw err;
    });
  }
  return rulesPromise;
}

export function fetchTierData(tier: TierNumber, force = false): Promise<TierData> {
  if (!force && tierCache.has(tier)) {
    return Promise.resolve(tierCache.get(tier)!);
  }
  const existing = tierPromises.get(tier);
  if (!force && existing) {
    return existing;
  }

  const promise = fetchJsonStrict<TierData>(
    `/data/tiers/tier-${tier}.json`,
    `Tier ${tier} verses`
  )
    .then((data) => {
      tierCache.set(tier, data);
      return data;
    })
    .catch((err) => {
      tierPromises.delete(tier);
      throw err;
    });

  tierPromises.set(tier, promise);
  return promise;
}

export function getCachedTierData(tier: TierNumber): TierData | null {
  return tierCache.get(tier) ?? null;
}

export function findVerseInTier(tierData: TierData, alislamKey: string): SortedVerse | undefined {
  return tierData.verses.find((v) => v.alislamKey === alislamKey);
}

export async function findVerseByKey(
  alislamKey: string,
  preferredTier?: TierNumber
): Promise<SortedVerse | null> {
  const orderedTiers: TierNumber[] = [1, 2, 3, 4, 5, 6];
  if (preferredTier && orderedTiers.includes(preferredTier)) {
    const idx = orderedTiers.indexOf(preferredTier);
    orderedTiers.splice(idx, 1);
    orderedTiers.unshift(preferredTier);
  }

  for (const tier of orderedTiers) {
    try {
      const data = await fetchTierData(tier);
      const found = findVerseInTier(data, alislamKey);
      if (found) return found;
    } catch {
      // Continue searching remaining tiers if one fails
    }
  }
  return null;
}

export interface AdjacentVersesResult {
  prev: SortedVerse | null;
  next: SortedVerse | null;
}

export async function getAdjacentVerses(
  currentVerse: SortedVerse,
  showRepeatedBismillah: boolean
): Promise<AdjacentVersesResult> {
  const filterList = (verses: SortedVerse[]) =>
    showRepeatedBismillah ? verses : verses.filter((v) => !v.isRepeatedBismillah);

  const currentTierData = await fetchTierData(currentVerse.tier);
  const list = filterList(currentTierData.verses);
  const idx = list.findIndex((v) => v.alislamKey === currentVerse.alislamKey);

  let prev: SortedVerse | null = null;
  let next: SortedVerse | null = null;

  if (idx > 0) {
    prev = list[idx - 1];
  } else if (currentVerse.tier > 1) {
    try {
      const prevTier = (currentVerse.tier - 1) as TierNumber;
      const prevData = await fetchTierData(prevTier);
      const prevList = filterList(prevData.verses);
      if (prevList.length > 0) prev = prevList[prevList.length - 1];
    } catch {
      prev = null;
    }
  }

  if (idx >= 0 && idx < list.length - 1) {
    next = list[idx + 1];
  } else if (currentVerse.tier < 6) {
    try {
      const nextTier = (currentVerse.tier + 1) as TierNumber;
      const nextData = await fetchTierData(nextTier);
      const nextList = filterList(nextData.verses);
      if (nextList.length > 0) next = nextList[0];
    } catch {
      next = null;
    }
  }

  return { prev, next };
}

export function buildRuleMap(catalog: ArabicRulesCatalog | null): Map<string, GrammarRule> {
  const map = new Map<string, GrammarRule>();
  if (!catalog?.rules) return map;
  for (const rule of catalog.rules) {
    map.set(rule.id, rule);
  }
  return map;
}

export function buildAlphabetMap(catalog: ArabicRulesCatalog | null): Map<string, ArabicLetter> {
  const map = new Map<string, ArabicLetter>();
  if (!catalog?.alphabet) return map;
  for (const letter of catalog.alphabet) {
    map.set(letter.letter, letter);
  }
  return map;
}

export function formatRuleIdFallback(ruleId: string): string {
  return ruleId
    .replace(/^(harakah|tajweed|waqf|sarf|nahw)_/, '')
    .split('_')
    .map((part) => (part ? part[0].toUpperCase() + part.slice(1) : ''))
    .join(' ');
}
