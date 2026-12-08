import { motion, useReducedMotion } from 'motion/react';
import { triggerHaptic } from '../../utils/nativeIos';
import { amicroPresets } from './presets';

export interface MorphTabItem<T extends string | number> {
  id: T;
  label: string;
  badge?: string | number;
}

interface MorphingTabsProps<T extends string | number> {
  items: MorphTabItem<T>[];
  value: T;
  onChange: (value: T) => void;
  layoutId: string;
  className?: string;
}

/**
 * Amicro MorphingTabs — shared-element `layoutId` spring pill switcher in strict
 * Super Dark Blue (#050816), White (#FFFFFF), and Purplish (#7C3AED).
 */
export function MorphingTabs<T extends string | number>({
  items,
  value,
  onChange,
  layoutId,
  className = '',
}: MorphingTabsProps<T>) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      className={`glass-card-surface flex gap-1.5 overflow-x-auto no-scrollbar rounded-full border border-white/22 p-1.5 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.3),0_12px_28px_-10px_rgba(5,8,22,0.42)] ${className}`}
    >
      {items.map((item) => {
        const active = item.id === value;
        return (
          <button
            key={String(item.id)}
            type="button"
            onClick={() => {
              triggerHaptic('selection');
              onChange(item.id);
            }}
            className={`relative shrink-0 inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
              active ? 'text-white' : 'text-white/75 hover:text-white'
            }`}
          >
            {active && (
              <motion.span
                layoutId={layoutId}
                transition={shouldReduceMotion ? { duration: 0 } : amicroPresets.snappy}
                className="absolute inset-0 rounded-full bg-[#7c3aed] border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.38),0_6px_18px_-4px_rgba(124,58,237,0.55)]"
              />
            )}
            {item.badge !== undefined && (
              <span
                className={`relative z-10 flex h-5 min-w-[20px] items-center justify-center rounded-full px-1.5 text-[10px] font-extrabold tabular-nums ${
                  active ? 'bg-white text-[#050816]' : 'bg-[#050816] border border-white/25 text-white'
                }`}
              >
                {item.badge}
              </span>
            )}
            <span className="relative z-10 whitespace-nowrap">{item.label}</span>
          </button>
        );
      })}
    </div>
  );
}
