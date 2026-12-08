import type { ColorToken, TierNumber } from '../types/grammar';

/**
 * Strict 3-Colour Amicro × Apple Liquid Glass Palette (ZERO gradients on cards):
 *   1. Super Dark Blue    (#050816)
 *   2. White / Slate-White (#FFFFFF / #F8FAFC)
 *   3. Purplish Violet    (#7C3AED)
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

const VIOLET_THEME: ColorTheme = {
  badge: 'bg-[#050816] text-white border border-white/25',
  badgeSolid: 'bg-[#7c3aed] text-white',
  pillActive: 'bg-[#7c3aed] text-white border border-white/25 shadow-[0_6px_22px_-4px_rgba(124,58,237,0.5)]',
  ring: 'ring-[#7c3aed]',
  text: 'text-[#7c3aed]',
  bar: 'bg-[#7c3aed]',
  softBg: 'bg-[#050816]',
  cardTint: 'card-tint-sky',
  iconBg: 'bg-[#7c3aed] text-white shadow-[0_6px_18px_-4px_rgba(124,58,237,0.48)]',
  orbPrimary: '#7c3aed',
  orbSecondary: '#7c3aed',
  jewelGradient: 'none',
  solidHex: '#7c3aed',
  lipHex: '#7c3aed',
  glowShadow: '0 8px 24px -4px rgba(124, 58, 237, 0.5)',
  accentHex: '#7c3aed',
  patternVariant: 'rosette',
};

const VIOLET_LATTICE_THEME: ColorTheme = {
  ...VIOLET_THEME,
  patternVariant: 'lattice',
};

const WHITE_THEME: ColorTheme = {
  badge: 'bg-[#050816] text-white border border-white/25',
  badgeSolid: 'bg-white text-[#050816]',
  pillActive: 'bg-[#7c3aed] text-white border border-white/25 shadow-[0_6px_22px_-4px_rgba(124,58,237,0.5)]',
  ring: 'ring-white/60',
  text: 'text-white',
  bar: 'bg-white',
  softBg: 'bg-[#050816]',
  cardTint: 'card-tint-white',
  iconBg: 'bg-white text-[#050816] shadow-[0_6px_18px_-4px_rgba(255,255,255,0.35)]',
  orbPrimary: '#7c3aed',
  orbSecondary: '#7c3aed',
  jewelGradient: 'none',
  solidHex: '#ffffff',
  lipHex: '#ffffff',
  glowShadow: '0 8px 24px -4px rgba(255, 255, 255, 0.35)',
  accentHex: '#ffffff',
  patternVariant: 'arch',
};

const COLOR_THEMES: Record<ColorToken, ColorTheme> = {
  emerald: VIOLET_THEME,
  sky: VIOLET_LATTICE_THEME,
  amber: VIOLET_THEME,
  violet: WHITE_THEME,
  rose: VIOLET_THEME,
  teal: VIOLET_LATTICE_THEME,
};

export const TIER_DEFAULT_COLOR: Record<TierNumber, ColorToken> = {
  1: 'amber',   // Purplish (#7C3AED)
  2: 'sky',     // Purplish (#7C3AED)
  3: 'violet',  // White (#FFFFFF)
  4: 'amber',   // Purplish (#7C3AED)
  5: 'sky',     // Purplish (#7C3AED)
  6: 'violet',  // White (#FFFFFF)
};

export function getColorTheme(token?: string | null): ColorTheme {
  if (token && token in COLOR_THEMES) {
    return COLOR_THEMES[token as ColorToken];
  }
  return VIOLET_THEME;
}

export function getTierTheme(tier: number, _explicitToken?: string | null): ColorTheme {
  const safeTier = (tier >= 1 && tier <= 6 ? Math.floor(tier) : 1) as TierNumber;
  return COLOR_THEMES[TIER_DEFAULT_COLOR[safeTier]];
}
