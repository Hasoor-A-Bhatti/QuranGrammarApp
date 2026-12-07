import type { ColorToken, TierNumber } from '../types/grammar';

export interface ColorTheme {
  badge: string;
  badgeSolid: string;
  pillActive: string;
  ring: string;
  text: string;
  bar: string;
  softBg: string;
  cardTint: string;
  iconBg: string;
  orbPrimary: string;
  orbSecondary: string;
  /** Rich architectural jewel cover background (CSS gradient for Babbel-style course cards & WebGL2 refraction) */
  jewelGradient: string;
  /** Accent hex color for progress rings & sliders */
  accentHex: string;
  /** Subtle geometric pattern variant */
  patternVariant: 'rosette' | 'lattice' | 'arch';
}

const COLOR_THEMES: Record<ColorToken, ColorTheme> = {
  emerald: {
    badge: 'bg-emerald-500/12 text-emerald-800 ring-1 ring-emerald-500/25',
    badgeSolid: 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25',
    pillActive: 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25 ring-1 ring-emerald-700/20',
    ring: 'ring-emerald-500/30',
    text: 'text-emerald-700',
    bar: 'bg-gradient-to-r from-emerald-500 to-teal-400',
    softBg: 'bg-emerald-50/80',
    cardTint: 'card-tint-emerald',
    iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/25',
    orbPrimary: '#10b981',
    orbSecondary: '#14b8a6',
    jewelGradient:
      'radial-gradient(85% 95% at 88% 12%, rgba(52, 211, 153, 0.36) 0%, transparent 62%), radial-gradient(70% 80% at 10% 96%, rgba(251, 191, 36, 0.22) 0%, transparent 58%), linear-gradient(140deg, #064e3b 0%, #065f46 46%, #0f766e 100%)',
    accentHex: '#10b981',
    patternVariant: 'rosette',
  },
  sky: {
    badge: 'bg-sky-500/12 text-sky-800 ring-1 ring-sky-500/25',
    badgeSolid: 'bg-sky-600 text-white shadow-sm shadow-sky-600/25',
    pillActive: 'bg-sky-600 text-white shadow-md shadow-sky-600/25 ring-1 ring-sky-700/20',
    ring: 'ring-sky-500/30',
    text: 'text-sky-700',
    bar: 'bg-gradient-to-r from-sky-500 to-blue-400',
    softBg: 'bg-sky-50/80',
    cardTint: 'card-tint-sky',
    iconBg: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-sky-600/25',
    orbPrimary: '#0ea5e9',
    orbSecondary: '#3b82f6',
    jewelGradient:
      'radial-gradient(85% 95% at 88% 12%, rgba(56, 189, 248, 0.38) 0%, transparent 62%), radial-gradient(70% 80% at 10% 96%, rgba(129, 140, 248, 0.24) 0%, transparent 58%), linear-gradient(140deg, #0c4a6e 0%, #075985 48%, #1d4ed8 100%)',
    accentHex: '#0ea5e9',
    patternVariant: 'lattice',
  },
  amber: {
    badge: 'bg-amber-500/14 text-amber-900 ring-1 ring-amber-500/30',
    badgeSolid: 'bg-amber-600 text-white shadow-sm shadow-amber-600/25',
    pillActive: 'bg-amber-600 text-white shadow-md shadow-amber-600/25 ring-1 ring-amber-700/20',
    ring: 'ring-amber-500/30',
    text: 'text-amber-700',
    bar: 'bg-gradient-to-r from-amber-500 to-orange-400',
    softBg: 'bg-amber-50/80',
    cardTint: 'card-tint-amber',
    iconBg: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25',
    orbPrimary: '#f59e0b',
    orbSecondary: '#fb923c',
    jewelGradient:
      'radial-gradient(85% 95% at 88% 12%, rgba(251, 191, 36, 0.40) 0%, transparent 62%), radial-gradient(70% 80% at 10% 96%, rgba(251, 113, 133, 0.22) 0%, transparent 58%), linear-gradient(140deg, #78350f 0%, #92400e 48%, #c2410c 100%)',
    accentHex: '#f59e0b',
    patternVariant: 'arch',
  },
  violet: {
    badge: 'bg-violet-500/12 text-violet-800 ring-1 ring-violet-500/25',
    badgeSolid: 'bg-violet-600 text-white shadow-sm shadow-violet-600/25',
    pillActive: 'bg-violet-600 text-white shadow-md shadow-violet-600/25 ring-1 ring-violet-700/20',
    ring: 'ring-violet-500/30',
    text: 'text-violet-700',
    bar: 'bg-gradient-to-r from-violet-500 to-purple-400',
    softBg: 'bg-violet-50/80',
    cardTint: 'card-tint-violet',
    iconBg: 'bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md shadow-violet-600/25',
    orbPrimary: '#8b5cf6',
    orbSecondary: '#6366f1',
    jewelGradient:
      'radial-gradient(85% 95% at 88% 12%, rgba(167, 139, 250, 0.40) 0%, transparent 62%), radial-gradient(70% 80% at 10% 96%, rgba(56, 189, 248, 0.22) 0%, transparent 58%), linear-gradient(140deg, #3b0764 0%, #4c1d95 48%, #4338ca 100%)',
    accentHex: '#8b5cf6',
    patternVariant: 'rosette',
  },
  rose: {
    badge: 'bg-rose-500/12 text-rose-800 ring-1 ring-rose-500/25',
    badgeSolid: 'bg-rose-600 text-white shadow-sm shadow-rose-600/25',
    pillActive: 'bg-rose-600 text-white shadow-md shadow-rose-600/25 ring-1 ring-rose-700/20',
    ring: 'ring-rose-500/30',
    text: 'text-rose-700',
    bar: 'bg-gradient-to-r from-rose-500 to-pink-400',
    softBg: 'bg-rose-50/80',
    cardTint: 'card-tint-rose',
    iconBg: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-600/25',
    orbPrimary: '#f43f5e',
    orbSecondary: '#ec4899',
    jewelGradient:
      'radial-gradient(85% 95% at 88% 12%, rgba(251, 113, 133, 0.38) 0%, transparent 62%), radial-gradient(70% 80% at 10% 96%, rgba(251, 191, 36, 0.22) 0%, transparent 58%), linear-gradient(140deg, #881337 0%, #9f1239 48%, #be185d 100%)',
    accentHex: '#f43f5e',
    patternVariant: 'lattice',
  },
  teal: {
    badge: 'bg-teal-500/12 text-teal-800 ring-1 ring-teal-500/25',
    badgeSolid: 'bg-teal-600 text-white shadow-sm shadow-teal-600/25',
    pillActive: 'bg-teal-600 text-white shadow-md shadow-teal-600/25 ring-1 ring-teal-700/20',
    ring: 'ring-teal-500/30',
    text: 'text-teal-700',
    bar: 'bg-gradient-to-r from-teal-500 to-cyan-400',
    softBg: 'bg-teal-50/80',
    cardTint: 'card-tint-teal',
    iconBg: 'bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-md shadow-teal-600/25',
    orbPrimary: '#14b8a6',
    orbSecondary: '#06b6d4',
    jewelGradient:
      'radial-gradient(85% 95% at 88% 12%, rgba(45, 212, 191, 0.38) 0%, transparent 62%), radial-gradient(70% 80% at 10% 96%, rgba(99, 102, 241, 0.24) 0%, transparent 58%), linear-gradient(140deg, #134e4a 0%, #115e59 48%, #0e7490 100%)',
    accentHex: '#14b8a6',
    patternVariant: 'arch',
  },
};

export const TIER_DEFAULT_COLOR: Record<TierNumber, ColorToken> = {
  1: 'emerald',
  2: 'sky',
  3: 'amber',
  4: 'violet',
  5: 'rose',
  6: 'teal',
};

export function getColorTheme(token?: string | null): ColorTheme {
  if (token && token in COLOR_THEMES) {
    return COLOR_THEMES[token as ColorToken];
  }
  return COLOR_THEMES.emerald;
}

export function getTierTheme(tier: number, explicitToken?: string | null): ColorTheme {
  if (explicitToken && explicitToken in COLOR_THEMES) {
    return COLOR_THEMES[explicitToken as ColorToken];
  }
  const safeTier = (tier >= 1 && tier <= 6 ? Math.floor(tier) : 1) as TierNumber;
  return COLOR_THEMES[TIER_DEFAULT_COLOR[safeTier]];
}
