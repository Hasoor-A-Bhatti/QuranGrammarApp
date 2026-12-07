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
}

const COLOR_THEMES: Record<ColorToken, ColorTheme> = {
  emerald: {
    badge: 'bg-emerald-500/12 text-emerald-800 ring-1 ring-emerald-500/25',
    badgeSolid: 'bg-emerald-600 text-white shadow-sm shadow-emerald-600/25',
    pillActive: 'bg-emerald-600 text-white shadow-md shadow-emerald-600/25 ring-1 ring-emerald-700/20',
    ring: 'ring-emerald-500/30',
    text: 'text-emerald-700',
    bar: 'bg-gradient-to-r from-emerald-500 to-teal-500',
    softBg: 'bg-emerald-50/80',
    cardTint: 'glass-card-emerald',
    iconBg: 'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-md shadow-emerald-600/25',
    orbPrimary: '#10b981',
    orbSecondary: '#14b8a6',
  },
  sky: {
    badge: 'bg-sky-500/12 text-sky-800 ring-1 ring-sky-500/25',
    badgeSolid: 'bg-sky-600 text-white shadow-sm shadow-sky-600/25',
    pillActive: 'bg-sky-600 text-white shadow-md shadow-sky-600/25 ring-1 ring-sky-700/20',
    ring: 'ring-sky-500/30',
    text: 'text-sky-700',
    bar: 'bg-gradient-to-r from-sky-500 to-blue-500',
    softBg: 'bg-sky-50/80',
    cardTint: 'glass-card-sky',
    iconBg: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-md shadow-sky-600/25',
    orbPrimary: '#0ea5e9',
    orbSecondary: '#3b82f6',
  },
  amber: {
    badge: 'bg-amber-500/14 text-amber-900 ring-1 ring-amber-500/30',
    badgeSolid: 'bg-amber-600 text-white shadow-sm shadow-amber-600/25',
    pillActive: 'bg-amber-600 text-white shadow-md shadow-amber-600/25 ring-1 ring-amber-700/20',
    ring: 'ring-amber-500/30',
    text: 'text-amber-700',
    bar: 'bg-gradient-to-r from-amber-500 to-orange-500',
    softBg: 'bg-amber-50/80',
    cardTint: 'glass-card-amber',
    iconBg: 'bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-md shadow-amber-500/25',
    orbPrimary: '#f59e0b',
    orbSecondary: '#fb923c',
  },
  violet: {
    badge: 'bg-violet-500/12 text-violet-800 ring-1 ring-violet-500/25',
    badgeSolid: 'bg-violet-600 text-white shadow-sm shadow-violet-600/25',
    pillActive: 'bg-violet-600 text-white shadow-md shadow-violet-600/25 ring-1 ring-violet-700/20',
    ring: 'ring-violet-500/30',
    text: 'text-violet-700',
    bar: 'bg-gradient-to-r from-violet-500 to-purple-500',
    softBg: 'bg-violet-50/80',
    cardTint: 'glass-card-violet',
    iconBg: 'bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-md shadow-violet-600/25',
    orbPrimary: '#8b5cf6',
    orbSecondary: '#6366f1',
  },
  rose: {
    badge: 'bg-rose-500/12 text-rose-800 ring-1 ring-rose-500/25',
    badgeSolid: 'bg-rose-600 text-white shadow-sm shadow-rose-600/25',
    pillActive: 'bg-rose-600 text-white shadow-md shadow-rose-600/25 ring-1 ring-rose-700/20',
    ring: 'ring-rose-500/30',
    text: 'text-rose-700',
    bar: 'bg-gradient-to-r from-rose-500 to-pink-500',
    softBg: 'bg-rose-50/80',
    cardTint: 'glass-card-rose',
    iconBg: 'bg-gradient-to-br from-rose-500 to-pink-600 text-white shadow-md shadow-rose-600/25',
    orbPrimary: '#f43f5e',
    orbSecondary: '#ec4899',
  },
  teal: {
    badge: 'bg-teal-500/12 text-teal-800 ring-1 ring-teal-500/25',
    badgeSolid: 'bg-teal-600 text-white shadow-sm shadow-teal-600/25',
    pillActive: 'bg-teal-600 text-white shadow-md shadow-teal-600/25 ring-1 ring-teal-700/20',
    ring: 'ring-teal-500/30',
    text: 'text-teal-700',
    bar: 'bg-gradient-to-r from-teal-500 to-cyan-500',
    softBg: 'bg-teal-50/80',
    cardTint: 'glass-card-teal',
    iconBg: 'bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-md shadow-teal-600/25',
    orbPrimary: '#14b8a6',
    orbSecondary: '#06b6d4',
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
