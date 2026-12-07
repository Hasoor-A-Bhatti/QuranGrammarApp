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
  /** High-contrast vivid Babbel × Duolingo colour-blocked banner background (≥5.5:1 white contrast) */
  jewelGradient: string;
  /** Solid face hex for 3D buttons & Duolingo skill nodes */
  solidHex: string;
  /** Darker 3D bottom lip hex for chunky tactile elevation */
  lipHex: string;
  /** Accent hex color for progress rings & sliders */
  accentHex: string;
  /** Subtle geometric pattern variant */
  patternVariant: 'rosette' | 'lattice' | 'arch';
}

const COLOR_THEMES: Record<ColorToken, ColorTheme> = {
  emerald: {
    badge: 'bg-[#dcfce7] text-[#15803d] border border-[#86efac]',
    badgeSolid: 'bg-[#16a34a] text-white border-b-2 border-[#15803d]',
    pillActive: 'bg-[#16a34a] text-white border-2 border-[#16a34a] border-b-4 border-b-[#15803d]',
    ring: 'ring-[#16a34a]',
    text: 'text-[#15803d]',
    bar: 'bg-[#16a34a]',
    softBg: 'bg-[#f0fdf4]',
    cardTint: 'card-tint-emerald',
    iconBg: 'bg-[#16a34a] text-white border-b-[3px] border-[#15803d]',
    orbPrimary: '#16a34a',
    orbSecondary: '#10b981',
    jewelGradient: 'linear-gradient(135deg, #15803d 0%, #047857 100%)',
    solidHex: '#16a34a',
    lipHex: '#14532d',
    accentHex: '#16a34a',
    patternVariant: 'rosette',
  },
  sky: {
    badge: 'bg-[#e0f2fe] text-[#0369a1] border border-[#7dd3fc]',
    badgeSolid: 'bg-[#0284c7] text-white border-b-2 border-[#0369a1]',
    pillActive: 'bg-[#0284c7] text-white border-2 border-[#0284c7] border-b-4 border-b-[#0369a1]',
    ring: 'ring-[#0284c7]',
    text: 'text-[#0369a1]',
    bar: 'bg-[#0284c7]',
    softBg: 'bg-[#f0f9ff]',
    cardTint: 'card-tint-sky',
    iconBg: 'bg-[#0284c7] text-white border-b-[3px] border-[#0369a1]',
    orbPrimary: '#0284c7',
    orbSecondary: '#2563eb',
    jewelGradient: 'linear-gradient(135deg, #0369a1 0%, #1d4ed8 100%)',
    solidHex: '#0284c7',
    lipHex: '#0c4a6e',
    accentHex: '#0284c7',
    patternVariant: 'lattice',
  },
  amber: {
    badge: 'bg-[#ffedd5] text-[#c2410c] border border-[#fdba74]',
    badgeSolid: 'bg-[#ea580c] text-white border-b-2 border-[#c2410c]',
    pillActive: 'bg-[#ea580c] text-white border-2 border-[#ea580c] border-b-4 border-b-[#c2410c]',
    ring: 'ring-[#ea580c]',
    text: 'text-[#c2410c]',
    bar: 'bg-[#ea580c]',
    softBg: 'bg-[#fff7ed]',
    cardTint: 'card-tint-amber',
    iconBg: 'bg-[#ea580c] text-white border-b-[3px] border-[#c2410c]',
    orbPrimary: '#ea580c',
    orbSecondary: '#f97316',
    jewelGradient: 'linear-gradient(135deg, #d9480f 0%, #b45309 100%)',
    solidHex: '#ea580c',
    lipHex: '#9a3412',
    accentHex: '#ea580c',
    patternVariant: 'arch',
  },
  violet: {
    badge: 'bg-[#ede9fe] text-[#6d28d9] border border-[#c4b5fd]',
    badgeSolid: 'bg-[#7c3aed] text-white border-b-2 border-[#6d28d9]',
    pillActive: 'bg-[#7c3aed] text-white border-2 border-[#7c3aed] border-b-4 border-b-[#6d28d9]',
    ring: 'ring-[#7c3aed]',
    text: 'text-[#6d28d9]',
    bar: 'bg-[#7c3aed]',
    softBg: 'bg-[#f5f3ff]',
    cardTint: 'card-tint-violet',
    iconBg: 'bg-[#7c3aed] text-white border-b-[3px] border-[#6d28d9]',
    orbPrimary: '#7c3aed',
    orbSecondary: '#6366f1',
    jewelGradient: 'linear-gradient(135deg, #6d28d9 0%, #4f46e5 100%)',
    solidHex: '#7c3aed',
    lipHex: '#4c1d95',
    accentHex: '#7c3aed',
    patternVariant: 'rosette',
  },
  rose: {
    badge: 'bg-[#ffe4e6] text-[#be123c] border border-[#fda4af]',
    badgeSolid: 'bg-[#e11d48] text-white border-b-2 border-[#be123c]',
    pillActive: 'bg-[#e11d48] text-white border-2 border-[#e11d48] border-b-4 border-b-[#be123c]',
    ring: 'ring-[#e11d48]',
    text: 'text-[#be123c]',
    bar: 'bg-[#e11d48]',
    softBg: 'bg-[#fff1f2]',
    cardTint: 'card-tint-rose',
    iconBg: 'bg-[#e11d48] text-white border-b-[3px] border-[#be123c]',
    orbPrimary: '#e11d48',
    orbSecondary: '#db2777',
    jewelGradient: 'linear-gradient(135deg, #be123c 0%, #9d174d 100%)',
    solidHex: '#e11d48',
    lipHex: '#881337',
    accentHex: '#e11d48',
    patternVariant: 'lattice',
  },
  teal: {
    badge: 'bg-[#ccfbf1] text-[#0f766e] border border-[#5eead4]',
    badgeSolid: 'bg-[#0d9488] text-white border-b-2 border-[#0f766e]',
    pillActive: 'bg-[#0d9488] text-white border-2 border-[#0d9488] border-b-4 border-b-[#0f766e]',
    ring: 'ring-[#0d9488]',
    text: 'text-[#0f766e]',
    bar: 'bg-[#0d9488]',
    softBg: 'bg-[#f0fdfa]',
    cardTint: 'card-tint-teal',
    iconBg: 'bg-[#0d9488] text-white border-b-[3px] border-[#0f766e]',
    orbPrimary: '#0d9488',
    orbSecondary: '#0891b2',
    jewelGradient: 'linear-gradient(135deg, #0f766e 0%, #0e7490 100%)',
    solidHex: '#0d9488',
    lipHex: '#115e59',
    accentHex: '#0d9488',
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
