import { motion, useReducedMotion } from 'motion/react';
import { amicroPresets } from './presets';

interface PlayPauseMorphButtonProps {
  isPlaying: boolean;
  onClick: () => void;
  disabled?: boolean;
  size?: 'sm' | 'md' | 'lg';
  ariaLabel?: string;
  className?: string;
}

/**
 * Amicro PlayPauseMorph — two-half geometric SVG path morph between Play triangle and Pause bars.
 */
export function PlayPauseMorphButton({
  isPlaying,
  onClick,
  disabled = false,
  size = 'md',
  ariaLabel,
  className = '',
}: PlayPauseMorphButtonProps) {
  const shouldReduceMotion = useReducedMotion();
  const spring = shouldReduceMotion ? { duration: 0 } : amicroPresets.island;

  const leftBarPath = isPlaying
    ? 'M 14 5 L 18 5 L 18 19 L 14 19 Z'
    : 'M 13 8.5 L 19 12 L 19 12 L 13 15.5 Z';

  const rightBarPath = isPlaying
    ? 'M 6 5 L 10 5 L 10 19 L 6 19 Z'
    : 'M 7 5 L 13 8.5 L 13 15.5 L 7 19 Z';

  const dims =
    size === 'sm'
      ? 'h-9 w-9 [&_svg]:h-4 [&_svg]:w-4'
      : size === 'lg'
        ? 'h-12 w-12 [&_svg]:h-5 [&_svg]:w-5'
        : 'h-11 w-11 [&_svg]:h-[18px] [&_svg]:w-[18px]';

  return (
    <motion.button
      type="button"
      onClick={onClick}
      disabled={disabled}
      whileHover={disabled ? undefined : { scale: 1.06 }}
      whileTap={disabled ? undefined : { scale: 0.94 }}
      aria-pressed={isPlaying}
      aria-label={ariaLabel || (isPlaying ? 'Pause recitation' : 'Play recitation')}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-[#7c3aed] border border-white/30 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.45),0_10px_24px_-6px_rgba(124,58,237,0.58)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${dims} ${className}`}
    >
      <svg viewBox="0 0 24 24" className="fill-current" xmlns="http://www.w3.org/2000/svg">
        <motion.path d={rightBarPath} animate={{ d: rightBarPath }} transition={spring} fill="currentColor" />
        <motion.path d={leftBarPath} animate={{ d: leftBarPath }} transition={spring} fill="currentColor" />
      </svg>
    </motion.button>
  );
}
