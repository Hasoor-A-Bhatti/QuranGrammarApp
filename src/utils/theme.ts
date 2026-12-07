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
  /** Vivid electric aurora mesh background (Spotify Wrapped × Arc × iOS 26 style) */
  jewelGradient: string;
  /** Solid face hex for glowing orb skill nodes */
  solidHex: string;
  /** Darker 3D lip hex for orb nodes */
  lipHex: string;
  /** Luminous neon drop-shadow glow */
  glowShadow: string;
  /** Accent hex color for progress rings & sliders */
  accentHex: string;
  /** Subtle geometric pattern variant */
  patternVariant: 'rosette' | 'lattice' | 'arch';
}

const COLOR_THEMES: Record<ColorToken, ColorTheme> = {
  emerald: {
    badge: 'bg-emerald-500/18 text-emerald-300 border border-emerald-400/30',
    badgeSolid: 'bg-emerald-500 text-white shadow-[0_4px_14px_rgba(16,185,129,0.45)]',
    pillActive:
      'bg-gradient-to-r from-emerald-500 to-teal-500 text-white border border-emerald-300/45 shadow-[0_6px_22px_-4px_rgba(16,185,129,0.6)]',
    ring: 'ring-emerald-400/60',
    text: 'text-emerald-300',
    bar: 'bg-gradient-to-r from-emerald-400 to-teal-300',
    softBg: 'bg-emerald-500/12',
    cardTint: 'card-tint-emerald',
    iconBg: 'bg-gradient-to-br from-emerald-400 to-teal-600 text-white shadow-[0_8px_22px_-4px_rgba(16,185,129,0.55)]',
    orbPrimary: '#10b981',
    orbSecondary: '#06b6d4',
    jewelGradient:
      'radial-gradient(95% 90% at 92% 6%, rgba(52, 211, 153, 0.58) 0%, transparent 56%), radial-gradient(80% 85% at 6% 96%, rgba(250, 204, 21, 0.34) 0%, transparent 58%), linear-gradient(135deg, #065f46 0%, #059669 48%, #0e7490 100%)',
    solidHex: '#10b981',
    lipHex: '#047857',
    glowShadow: '0 10px 28px -4px rgba(16, 185, 129, 0.65)',
    accentHex: '#34d399',
    patternVariant: 'rosette',
  },
  sky: {
    badge: 'bg-sky-500/18 text-sky-300 border border-sky-400/30',
    badgeSolid: 'bg-sky-500 text-white shadow-[0_4px_14px_rgba(14,165,233,0.45)]',
    pillActive:
      'bg-gradient-to-r from-sky-500 to-blue-600 text-white border border-sky-300/45 shadow-[0_6px_22px_-4px_rgba(56,189,248,0.6)]',
    ring: 'ring-sky-400/60',
    text: 'text-sky-300',
    bar: 'bg-gradient-to-r from-sky-400 to-blue-400',
    softBg: 'bg-sky-500/12',
    cardTint: 'card-tint-sky',
    iconBg: 'bg-gradient-to-br from-sky-400 to-blue-600 text-white shadow-[0_8px_22px_-4px_rgba(56,189,248,0.55)]',
    orbPrimary: '#38bdf8',
    orbSecondary: '#6366f1',
    jewelGradient:
      'radial-gradient(95% 90% at 92% 8%, rgba(56, 189, 248, 0.62) 0%, transparent 56%), radial-gradient(80% 85% at 8% 96%, rgba(168, 85, 247, 0.42) 0%, transparent 58%), linear-gradient(135deg, #075985 0%, #1d4ed8 52%, #4338ca 100%)',
    solidHex: '#0ea5e9',
    lipHex: '#0369a1',
    glowShadow: '0 10px 28px -4px rgba(56, 189, 248, 0.65)',
    accentHex: '#38bdf8',
    patternVariant: 'lattice',
  },
  amber: {
    badge: 'bg-orange-500/18 text-orange-300 border border-orange-400/35',
    badgeSolid: 'bg-orange-500 text-white shadow-[0_4px_14px_rgba(249,115,22,0.45)]',
    pillActive:
      'bg-gradient-to-r from-orange-500 to-rose-500 text-white border border-orange-300/45 shadow-[0_6px_22px_-4px_rgba(249,115,22,0.65)]',
    ring: 'ring-orange-400/60',
    text: 'text-orange-300',
    bar: 'bg-gradient-to-r from-amber-400 to-orange-500',
    softBg: 'bg-orange-500/12',
    cardTint: 'card-tint-amber',
    iconBg: 'bg-gradient-to-br from-amber-400 to-orange-600 text-white shadow-[0_8px_22px_-4px_rgba(249,115,22,0.55)]',
    orbPrimary: '#f97316',
    orbSecondary: '#ec4899',
    jewelGradient:
      'radial-gradient(95% 90% at 92% 8%, rgba(251, 191, 36, 0.56) 0%, transparent 56%), radial-gradient(80% 85% at 8% 96%, rgba(244, 63, 94, 0.46) 0%, transparent 58%), linear-gradient(135deg, #9a3412 0%, #ea580c 48%, #be185d 100%)',
    solidHex: '#f97316',
    lipHex: '#c2410c',
    glowShadow: '0 10px 28px -4px rgba(249, 115, 22, 0.65)',
    accentHex: '#fb923c',
    patternVariant: 'arch',
  },
  violet: {
    badge: 'bg-violet-500/18 text-violet-300 border border-violet-400/30',
    badgeSolid: 'bg-violet-500 text-white shadow-[0_4px_14px_rgba(139,92,246,0.45)]',
    pillActive:
      'bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white border border-violet-300/45 shadow-[0_6px_22px_-4px_rgba(168,85,247,0.65)]',
    ring: 'ring-violet-400/60',
    text: 'text-violet-300',
    bar: 'bg-gradient-to-r from-violet-400 to-fuchsia-400',
    softBg: 'bg-violet-500/12',
    cardTint: 'card-tint-violet',
    iconBg: 'bg-gradient-to-br from-violet-400 to-fuchsia-600 text-white shadow-[0_8px_22px_-4px_rgba(168,85,247,0.55)]',
    orbPrimary: '#a855f7',
    orbSecondary: '#38bdf8',
    jewelGradient:
      'radial-gradient(95% 90% at 92% 8%, rgba(232, 121, 249, 0.55) 0%, transparent 56%), radial-gradient(80% 85% at 8% 96%, rgba(56, 189, 248, 0.4) 0%, transparent 58%), linear-gradient(135deg, #4c1d95 0%, #7c3aed 48%, #4338ca 100%)',
    solidHex: '#a855f7',
    lipHex: '#7e22ce',
    glowShadow: '0 10px 28px -4px rgba(168, 85, 247, 0.65)',
    accentHex: '#c084fc',
    patternVariant: 'rosette',
  },
  rose: {
    badge: 'bg-rose-500/18 text-rose-300 border border-rose-400/30',
    badgeSolid: 'bg-rose-500 text-white shadow-[0_4px_14px_rgba(244,63,94,0.45)]',
    pillActive:
      'bg-gradient-to-r from-rose-500 to-pink-600 text-white border border-rose-300/45 shadow-[0_6px_22px_-4px_rgba(244,63,94,0.65)]',
    ring: 'ring-rose-400/60',
    text: 'text-rose-300',
    bar: 'bg-gradient-to-r from-rose-400 to-pink-400',
    softBg: 'bg-rose-500/12',
    cardTint: 'card-tint-rose',
    iconBg: 'bg-gradient-to-br from-rose-400 to-pink-600 text-white shadow-[0_8px_22px_-4px_rgba(244,63,94,0.55)]',
    orbPrimary: '#f43f5e',
    orbSecondary: '#f59e0b',
    jewelGradient:
      'radial-gradient(95% 90% at 92% 8%, rgba(251, 113, 133, 0.58) 0%, transparent 56%), radial-gradient(80% 85% at 8% 96%, rgba(251, 191, 36, 0.36) 0%, transparent 58%), linear-gradient(135deg, #881337 0%, #e11d48 50%, #9d174d 100%)',
    solidHex: '#f43f5e',
    lipHex: '#be123c',
    glowShadow: '0 10px 28px -4px rgba(244, 63, 94, 0.65)',
    accentHex: '#fb7185',
    patternVariant: 'lattice',
  },
  teal: {
    badge: 'bg-teal-500/18 text-teal-300 border border-teal-400/30',
    badgeSolid: 'bg-teal-500 text-white shadow-[0_4px_14px_rgba(20,184,166,0.45)]',
    pillActive:
      'bg-gradient-to-r from-teal-500 to-cyan-500 text-white border border-teal-300/45 shadow-[0_6px_22px_-4px_rgba(20,184,166,0.6)]',
    ring: 'ring-teal-400/60',
    text: 'text-teal-300',
    bar: 'bg-gradient-to-r from-teal-400 to-cyan-300',
    softBg: 'bg-teal-500/12',
    cardTint: 'card-tint-teal',
    iconBg: 'bg-gradient-to-br from-teal-400 to-cyan-600 text-white shadow-[0_8px_22px_-4px_rgba(20,184,166,0.55)]',
    orbPrimary: '#14b8a6',
    orbSecondary: '#3b82f6',
    jewelGradient:
      'radial-gradient(95% 90% at 92% 8%, rgba(45, 212, 191, 0.58) 0%, transparent 56%), radial-gradient(80% 85% at 8% 96%, rgba(99, 102, 241, 0.42) 0%, transparent 58%), linear-gradient(135deg, #115e59 0%, #0d9488 48%, #0369a1 100%)',
    solidHex: '#14b8a6',
    lipHex: '#0f766e',
    glowShadow: '0 10px 28px -4px rgba(20, 184, 166, 0.65)',
    accentHex: '#2dd4bf',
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
