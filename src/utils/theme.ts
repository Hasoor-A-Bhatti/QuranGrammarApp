import type { ColorToken, TierNumber } from '../types/grammar';

export interface ColorTheme {
  badge: string;
  badgeSolid: string;
  pillActive: string;
  ring: string;
  text: string;
  bar: string;
  softBg: string;
  iconBg: string;
  orbPrimary: string;
  orbSecondary: string;
}

/**
 * Natural mineral & manuscript ink pigment tokens — warm, grounded, and high-contrast
 * over frosted parchment glass (replacing sterile neon SaaS gradients).
 */
const COLOR_THEMES: Record<ColorToken, ColorTheme> = {
  // Deep Botanical Cypress (Foundations / Reading)
  emerald: {
    badge: 'bg-[#1e4d3b]/[0.09] text-[#173d2e] ring-1 ring-[#1e4d3b]/20',
    badgeSolid: 'bg-[#1e4d3b] text-[#faf7f0] shadow-xs',
    pillActive: 'bg-[#1e4d3b] text-[#faf7f0] shadow-sm ring-1 ring-[#163a2c]/30',
    ring: 'ring-[#1e4d3b]/25',
    text: 'text-[#1e4d3b]',
    bar: 'bg-[#1e4d3b]',
    softBg: 'bg-[#eef4f0]/85',
    iconBg: 'bg-[#1e4d3b] text-[#f6f1e6]',
    orbPrimary: '#9cb8a5',
    orbSecondary: '#d8c5a0',
  },
  // Mineral Lapis / Mediterranean Slate-Blue (Waqf & Phrasing)
  sky: {
    badge: 'bg-[#2a5078]/[0.09] text-[#1f3d5c] ring-1 ring-[#2a5078]/20',
    badgeSolid: 'bg-[#2a5078] text-[#faf7f0] shadow-xs',
    pillActive: 'bg-[#2a5078] text-[#faf7f0] shadow-sm ring-1 ring-[#1f3d5c]/30',
    ring: 'ring-[#2a5078]/25',
    text: 'text-[#2a5078]',
    bar: 'bg-[#2a5078]',
    softBg: 'bg-[#edf2f7]/85',
    iconBg: 'bg-[#2a5078] text-[#f6f1e6]',
    orbPrimary: '#a2bdd1',
    orbSecondary: '#d8c9b0',
  },
  // Saffron Ochre / Illuminated Manuscript Gold (Tajweed)
  amber: {
    badge: 'bg-[#9c6b1c]/[0.11] text-[#6f4a0e] ring-1 ring-[#9c6b1c]/24',
    badgeSolid: 'bg-[#9c6b1c] text-[#faf7f0] shadow-xs',
    pillActive: 'bg-[#9c6b1c] text-[#faf7f0] shadow-sm ring-1 ring-[#785112]/30',
    ring: 'ring-[#9c6b1c]/28',
    text: 'text-[#8c5d14]',
    bar: 'bg-[#a67322]',
    softBg: 'bg-[#f8f2e4]/85',
    iconBg: 'bg-[#9c6b1c] text-[#faf6ec]',
    orbPrimary: '#dfc596',
    orbSecondary: '#b9cab7',
  },
  // Mulberry / Plum Ink (Morphology / Sarf)
  violet: {
    badge: 'bg-[#5c3c6b]/[0.09] text-[#462c52] ring-1 ring-[#5c3c6b]/20',
    badgeSolid: 'bg-[#5c3c6b] text-[#faf7f0] shadow-xs',
    pillActive: 'bg-[#5c3c6b] text-[#faf7f0] shadow-sm ring-1 ring-[#462c52]/30',
    ring: 'ring-[#5c3c6b]/25',
    text: 'text-[#5c3c6b]',
    bar: 'bg-[#5c3c6b]',
    softBg: 'bg-[#f4eff6]/85',
    iconBg: 'bg-[#5c3c6b] text-[#f8f4fa]',
    orbPrimary: '#c3b2cc',
    orbSecondary: '#dfc9ab',
  },
  // Terracotta Clay / Cinnabar Ink (Syntax / Nahw)
  rose: {
    badge: 'bg-[#9c4132]/[0.10] text-[#752e23] ring-1 ring-[#9c4132]/22',
    badgeSolid: 'bg-[#9c4132] text-[#faf7f0] shadow-xs',
    pillActive: 'bg-[#9c4132] text-[#faf7f0] shadow-sm ring-1 ring-[#752e23]/30',
    ring: 'ring-[#9c4132]/25',
    text: 'text-[#9c4132]',
    bar: 'bg-[#a64b34]',
    softBg: 'bg-[#f8efec]/85',
    iconBg: 'bg-[#9c4132] text-[#faf5f2]',
    orbPrimary: '#d9b1a5',
    orbSecondary: '#d8c5a0',
  },
  // Mineral Verdigris / Aegean Sea-Teal (Fluency / Joining)
  teal: {
    badge: 'bg-[#215c63]/[0.09] text-[#17444a] ring-1 ring-[#215c63]/20',
    badgeSolid: 'bg-[#215c63] text-[#faf7f0] shadow-xs',
    pillActive: 'bg-[#215c63] text-[#faf7f0] shadow-sm ring-1 ring-[#17444a]/30',
    ring: 'ring-[#215c63]/25',
    text: 'text-[#215c63]',
    bar: 'bg-[#215c63]',
    softBg: 'bg-[#edf5f5]/85',
    iconBg: 'bg-[#215c63] text-[#f5f9f9]',
    orbPrimary: '#9dc4c4',
    orbSecondary: '#dbc9aa',
  },
};

export const TIER_DEFAULT_COLOR: Record<TierNumber, ColorToken> = {
  1: 'emerald',
  2: 'teal',
  3: 'amber',
  4: 'sky',
  5: 'violet',
  6: 'rose',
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
