import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Moon, Sun } from 'lucide-react';
import { useAppTheme } from '../../context/ThemeContext';
import { amicroPresets } from './presets';

interface ThemeModeToggleProps {
  compact?: boolean;
  className?: string;
}

/**
 * Amicro Sun ↔ Moon morphing dark mode switch in strict 3-colour palette
 * (#050816 Obsidian Navy, #FFFFFF White, #7C3AED Purplish).
 */
export function ThemeModeToggle({ compact = true, className = '' }: ThemeModeToggleProps) {
  const { isDark, toggleTheme } = useAppTheme();
  const shouldReduceMotion = useReducedMotion();
  const spring = shouldReduceMotion ? { duration: 0 } : amicroPresets.snappy;

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.94 }}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark obsidian navy mode'}
      aria-pressed={isDark}
      title={isDark ? 'Light Mode' : 'Dark Mode'}
      className={`relative inline-flex items-center justify-center rounded-full border transition-colors cursor-pointer select-none ${
        compact ? 'h-10 w-10' : 'h-10 gap-2 px-3.5 text-xs font-bold'
      } ${
        isDark
          ? 'bg-[#7c3aed] border-white/30 text-white hover:brightness-110 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.42),0_10px_24px_-8px_rgba(124,58,237,0.55)]'
          : 'bg-[#050816] border-white/22 text-white hover:border-[#7c3aed] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.34),0_10px_24px_-8px_rgba(5,8,22,0.42)]'
      } ${className}`}
    >
      <AnimatePresence mode="wait" initial={false}>
        {isDark ? (
          <motion.span
            key="moon"
            initial={{ rotate: -60, scale: 0.6, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: 60, scale: 0.6, opacity: 0 }}
            transition={spring}
            className="flex items-center justify-center"
          >
            <Moon className="h-4 w-4 text-white fill-white" />
          </motion.span>
        ) : (
          <motion.span
            key="sun"
            initial={{ rotate: 60, scale: 0.6, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            exit={{ rotate: -60, scale: 0.6, opacity: 0 }}
            transition={spring}
            className="flex items-center justify-center"
          >
            <Sun className="h-4 w-4 text-white" />
          </motion.span>
        )}
      </AnimatePresence>
      {!compact && <span>{isDark ? 'Dark' : 'Light'}</span>}
    </motion.button>
  );
}
