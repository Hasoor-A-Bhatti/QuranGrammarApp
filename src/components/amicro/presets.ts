// Amicro motion spring configuration presets (from amicro.dev)
export const amicroPresets = {
  snappy: {
    type: 'spring' as const,
    stiffness: 400,
    damping: 28,
    mass: 0.8,
  },
  bouncy: {
    type: 'spring' as const,
    stiffness: 300,
    damping: 18,
    mass: 0.9,
  },
  smooth: {
    type: 'spring' as const,
    stiffness: 220,
    damping: 24,
    mass: 1,
  },
  gentle: {
    type: 'spring' as const,
    stiffness: 140,
    damping: 18,
    mass: 1,
  },
  stiff: {
    type: 'spring' as const,
    stiffness: 480,
    damping: 36,
    mass: 0.6,
  },
  island: {
    type: 'spring' as const,
    stiffness: 380,
    damping: 32,
    mass: 0.7,
  },
} as const;
