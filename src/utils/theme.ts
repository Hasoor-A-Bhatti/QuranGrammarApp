import type { ColorToken, TierNumber } from '../types/grammar';

/**
 * Strict 3-Colour Palette (ZERO extra shades, ZERO gradients):
 *   1. Dark Blue    (#081024)
 *   2. Lighter Blue (#3B82F6)
 *   3. Pure White   (#FFFFFF)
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

const LIGHTER_BLUE_THEME: ColorTheme = {
  badge: 'bg-white/10 text-white border border-white/25',
  badgeSolid: 'bg-[#3b82f6] text-white',
  pillActive: 'bg-[#3b82f6] text-white border border-white/25 shadow-[0_6px_22px_-4px_rgba(59,130,246,0.5)]',
  ring: 'ring-[#3b82f6]',
  text: 'text-[#3b82f6]',
  bar: 'bg-[#3b82f6]',
  softBg: 'bg-white/10',
  cardTint: 'card-tint-sky',
  iconBg: 'bg-[#3b82f6] text-white shadow-[0_6px_18px_-4px_rgba(59,130,246,0.45)]',
  orbPrimary: '#3b82f6',
  orbSecondary: '#3b82f6',
  jewelGradient: 'none',
  solidHex: '#3b82f6',
  lipHex: '#3b82f6',
  glowShadow: '0 8px 24px -4px rgba(59, 130, 246, 0.5)',
  accentHex: '#3b82f6',
  patternVariant: 'rosette',
};

const LIGHTER_BLUE_LATTICE_THEME: ColorTheme = {
  ...LIGHTER_BLUE_THEME,
  patternVariant: 'lattice',
};

const WHITE_THEME: ColorTheme = {
  badge: 'bg-white/10 text-white border border-white/25',
  badgeSolid: 'bg-white text-[#081024]',
  pillActive: 'bg-[#3b82f6] text-white border border-white/25 shadow-[0_6px_22px_-4px_rgba(59,130,246,0.5)]',
  ring: 'ring-white/60',
  text: 'text-white',
  bar: 'bg-white',
  softBg: 'bg-white/10',
  cardTint: 'card-tint-white',
  iconBg: 'bg-white text-[#081024] shadow-[0_6px_18px_-4px_rgba(255,255,255,0.35)]',
  orbPrimary: '#3b82f6',
  orbSecondary: '#3b82f6',
  jewelGradient: 'none',
  solidHex: '#ffffff',
  lipHex: '#ffffff',
  glowShadow: '0 8px 24px -4px rgba(255, 255, 255, 0.35)',
  accentHex: '#ffffff',
  patternVariant: 'arch',
};

// Map every legacy semantic token strictly onto the 3-colour Dark Blue / Lighter Blue / White system
const COLOR_THEMES: Record<ColorToken, ColorTheme> = {
  emerald: LIGHTER_BLUE_THEME,
  sky: LIGHTER_BLUE_LATTICE_THEME,
  amber: LIGHTER_BLUE_THEME,
  violet: WHITE_THEME,
  rose: LIGHTER_BLUE_THEME,
  teal: LIGHTER_BLUE_LATTICE_THEME,
};

export const TIER_DEFAULT_COLOR: Record<TierNumber, ColorToken> = {
  1: 'amber',   // Lighter Blue (#3B82F6)
  2: 'sky',     // Lighter Blue (#3B82F6)
  3: 'violet',  // Pure White (#FFFFFF)
  4: 'amber',   // Lighter Blue (#3B82F6)
  5: 'sky',     // Lighter Blue (#3B82F6)
  6: 'violet',  // Pure White (#FFFFFF)
};

export function getColorTheme(token?: string | null): ColorTheme {
  if (token && token in COLOR_THEMES) {
    return COLOR_THEMES[token as ColorToken];
  }
  return LIGHTER_BLUE_THEME;
}

export function getTierTheme(tier: number, _explicitToken?: string | null): ColorTheme {
  const safeTier = (tier >= 1 && tier <= 6 ? Math.floor(tier) : 1) as TierNumber;
  return COLOR_THEMES[TIER_DEFAULT_COLOR[safeTier]];
}
