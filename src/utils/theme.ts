import type { ColorToken, TierNumber } from '../types/grammar';

/**
 * Strict 3-Colour Palette:
 *   1. Deep & Bright Apple Blue  (#070B18 / #2563EB / #3B82F6)
 *   2. Pure White                (#FFFFFF / frosted white crystal)
 *   3. Bright Electric Orange    (#3B82F6)
 * Zero gradients on any glassified card or badge.
 */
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
  /** Intentionally 'none' — strictly no colour gradients on glass cards */
  jewelGradient: string;
  /** Solid face hex for orb nodes */
  solidHex: string;
  /** Solid border/lip hex */
  lipHex: string;
  /** Crisp single-hue glow */
  glowShadow: string;
  /** Accent hex for progress rings & sliders */
  accentHex: string;
  /** Subtle white hairline geometric pattern */
  patternVariant: 'rosette' | 'lattice' | 'arch';
}

const ORANGE_THEME: ColorTheme = {
  badge: 'bg-[#3b82f6]/18 text-[#93c5fd] border border-[#3b82f6]/40',
  badgeSolid: 'bg-[#3b82f6] text-white',
  pillActive: 'bg-[#3b82f6] text-white border border-white/25 shadow-[0_6px_22px_-4px_rgba(59,130,246,0.55)]',
  ring: 'ring-[#3b82f6]/65',
  text: 'text-[#60a5fa]',
  bar: 'bg-[#3b82f6]',
  softBg: 'bg-[#3b82f6]/14',
  cardTint: 'card-tint-amber',
  iconBg: 'bg-[#3b82f6] text-white shadow-[0_6px_18px_-4px_rgba(59,130,246,0.5)]',
  orbPrimary: '#3b82f6',
  orbSecondary: '#3b82f6',
  jewelGradient: 'none',
  solidHex: '#3b82f6',
  lipHex: '#1d4ed8',
  glowShadow: '0 8px 24px -4px rgba(59, 130, 246, 0.55)',
  accentHex: '#3b82f6',
  patternVariant: 'rosette',
};

const BLUE_THEME: ColorTheme = {
  badge: 'bg-[#3b82f6]/18 text-[#93c5fd] border border-[#3b82f6]/40',
  badgeSolid: 'bg-[#2563eb] text-white',
  pillActive: 'bg-[#2563eb] text-white border border-white/25 shadow-[0_6px_22px_-4px_rgba(37,99,235,0.55)]',
  ring: 'ring-[#3b82f6]/65',
  text: 'text-[#60a5fa]',
  bar: 'bg-[#3b82f6]',
  softBg: 'bg-[#3b82f6]/14',
  cardTint: 'card-tint-sky',
  iconBg: 'bg-[#2563eb] text-white shadow-[0_6px_18px_-4px_rgba(37,99,235,0.5)]',
  orbPrimary: '#3b82f6',
  orbSecondary: '#3b82f6',
  jewelGradient: 'none',
  solidHex: '#2563eb',
  lipHex: '#1d4ed8',
  glowShadow: '0 8px 24px -4px rgba(59, 130, 246, 0.55)',
  accentHex: '#3b82f6',
  patternVariant: 'lattice',
};

const WHITE_THEME: ColorTheme = {
  badge: 'bg-white/12 text-white border border-white/25',
  badgeSolid: 'bg-white text-[#070b18]',
  pillActive: 'bg-white text-[#070b18] border border-white shadow-[0_6px_22px_-4px_rgba(255,255,255,0.38)]',
  ring: 'ring-white/60',
  text: 'text-white',
  bar: 'bg-white',
  softBg: 'bg-white/10',
  cardTint: 'card-tint-white',
  iconBg: 'bg-white text-[#070b18] shadow-[0_6px_18px_-4px_rgba(255,255,255,0.35)]',
  orbPrimary: '#3b82f6',
  orbSecondary: '#3b82f6',
  jewelGradient: 'none',
  solidHex: '#ffffff',
  lipHex: '#cbd5e1',
  glowShadow: '0 8px 24px -4px rgba(255, 255, 255, 0.35)',
  accentHex: '#ffffff',
  patternVariant: 'arch',
};

// Map every legacy semantic token cleanly onto the strict 3-colour Blue / White / Bright Orange system
const COLOR_THEMES: Record<ColorToken, ColorTheme> = {
  emerald: ORANGE_THEME,
  sky: BLUE_THEME,
  amber: ORANGE_THEME,
  violet: WHITE_THEME,
  rose: ORANGE_THEME,
  teal: BLUE_THEME,
};

export const TIER_DEFAULT_COLOR: Record<TierNumber, ColorToken> = {
  1: 'amber',   // Bright Orange
  2: 'sky',     // Cobalt Blue
  3: 'violet',  // Pure White
  4: 'amber',   // Bright Orange
  5: 'sky',     // Cobalt Blue
  6: 'violet',  // Pure White
};

export function getColorTheme(token?: string | null): ColorTheme {
  if (token && token in COLOR_THEMES) {
    return COLOR_THEMES[token as ColorToken];
  }
  return BLUE_THEME;
}

export function getTierTheme(tier: number, _explicitToken?: string | null): ColorTheme {
  const safeTier = (tier >= 1 && tier <= 6 ? Math.floor(tier) : 1) as TierNumber;
  return COLOR_THEMES[TIER_DEFAULT_COLOR[safeTier]];
}
