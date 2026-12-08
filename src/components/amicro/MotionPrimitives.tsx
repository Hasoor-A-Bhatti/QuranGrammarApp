import React, { useRef } from 'react';
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';

/**
 * Amicro BlurText — smooth word/phrase blur-to-crisp reveal on mount.
 */
export function BlurText({
  text,
  className = '',
  delay = 0,
}: {
  text: string;
  className?: string;
  delay?: number;
}) {
  const shouldReduceMotion = useReducedMotion();
  const words = text.split(' ');

  if (shouldReduceMotion) {
    return <span className={className}>{text}</span>;
  }

  return (
    <motion.span
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: { staggerChildren: 0.035, delayChildren: delay },
        },
      }}
      className={`inline-flex flex-wrap gap-x-[0.26em] ${className}`}
    >
      {words.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          variants={{
            hidden: { opacity: 0, filter: 'blur(8px)', y: 6 },
            visible: {
              opacity: 1,
              filter: 'blur(0px)',
              y: 0,
              transition: { duration: 0.36, ease: [0.22, 1, 0.36, 1] },
            },
          }}
          className="inline-block"
        >
          {word}
        </motion.span>
      ))}
    </motion.span>
  );
}

/**
 * Amicro MorphLoader — sleek continuous rounded-square ↔ circle morphing loader.
 */
export function MorphLoader({
  size = 44,
  className = '',
}: {
  size?: number;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      className={`relative flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <motion.div
        animate={
          shouldReduceMotion
            ? undefined
            : {
                borderRadius: ['26%', '50%', '50%', '26%', '26%'],
                rotate: [0, 90, 180, 270, 360],
                scale: [1, 0.82, 1.08, 0.82, 1],
              }
        }
        transition={{
          duration: 2.1,
          ease: 'easeInOut',
          repeat: Infinity,
        }}
        style={{ width: size, height: size }}
        className="rounded-2xl bg-[#7c3aed] border border-white/30 shadow-[0_10px_28px_-4px_rgba(124,58,237,0.55)]"
      />
    </div>
  );
}

/**
 * Amicro AppleSoundWave — crisp reactive 5-bar audio wave in white/purple.
 */
export function AppleSoundWave({
  active = true,
  colorClass = 'bg-[#7c3aed]',
  className = '',
}: {
  active?: boolean;
  colorClass?: string;
  className?: string;
}) {
  const shouldReduceMotion = useReducedMotion();
  const heights = [1, 2.2, 3, 2, 1.2];

  return (
    <div className={`flex items-center gap-[3px] h-5 ${className}`} aria-hidden="true">
      {heights.map((val, i) => (
        <motion.span
          key={i}
          className={`w-[3px] rounded-full ${colorClass}`}
          animate={
            active && !shouldReduceMotion
              ? { height: [4, Math.round(val * 6), 4] }
              : { height: 6 }
          }
          transition={{
            duration: 0.85,
            repeat: active ? Infinity : 0,
            delay: i * 0.1,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}

/**
 * Amicro TiltGlassWrapper — subtle 3D spring parallax tilt around liquid glass surfaces.
 */
export function TiltGlassWrapper({
  children,
  maxTilt = 7,
  className = '',
}: {
  children: React.ReactNode;
  maxTilt?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const x = useMotionValue(0);
  const y = useMotionValue(0);

  const springCfg = { damping: 22, stiffness: 220, mass: 0.55 };
  const rotateX = useSpring(useTransform(y, [-0.5, 0.5], [maxTilt, -maxTilt]), springCfg);
  const rotateY = useSpring(useTransform(x, [-0.5, 0.5], [-maxTilt, maxTilt]), springCfg);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (shouldReduceMotion || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    x.set((e.clientX - rect.left) / rect.width - 0.5);
    y.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const handleMouseLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{ perspective: '900px' }}
      className={className}
    >
      <motion.div
        style={
          shouldReduceMotion
            ? undefined
            : { rotateX, rotateY, transformStyle: 'preserve-3d' }
        }
        className="w-full h-full"
      >
        {children}
      </motion.div>
    </div>
  );
}
