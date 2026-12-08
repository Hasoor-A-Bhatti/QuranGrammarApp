import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Search, X } from 'lucide-react';
import { amicroPresets } from './presets';

interface SearchExpandProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  defaultExpanded?: boolean;
  className?: string;
}

/**
 * Amicro SearchExpand — sleek circular liquid glass trigger morphing into a full search pill.
 */
export function SearchExpand({
  value,
  onChange,
  placeholder = 'Search...',
  ariaLabel = 'Search',
  defaultExpanded = true,
  className = '',
}: SearchExpandProps) {
  const [expanded, setExpanded] = useState(defaultExpanded || value.length > 0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const spring = shouldReduceMotion ? { duration: 0 } : amicroPresets.island;

  useEffect(() => {
    if (value.length > 0 && !expanded) setExpanded(true);
  }, [value, expanded]);

  useEffect(() => {
    if (expanded && !defaultExpanded) {
      const id = setTimeout(() => inputRef.current?.focus(), 60);
      return () => clearTimeout(id);
    }
  }, [expanded, defaultExpanded]);

  const handleBlur = (e: React.FocusEvent) => {
    if (
      !defaultExpanded &&
      containerRef.current &&
      !containerRef.current.contains(e.relatedTarget as Node) &&
      value.trim() === ''
    ) {
      setExpanded(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (value.length > 0) {
        onChange('');
      } else if (!defaultExpanded) {
        setExpanded(false);
      }
    }
  };

  return (
    <div ref={containerRef} onBlur={handleBlur} className={`relative flex items-center ${className}`}>
      <motion.div
        layout
        transition={spring}
        className={`relative flex items-center bg-white/[0.08] backdrop-blur-xl border transition-colors ${
          expanded
            ? 'w-full h-12 rounded-2xl px-3.5 gap-2.5 border-white/25 focus-within:border-[#7c3aed] focus-within:bg-white/[0.12] focus-within:shadow-[0_0_0_3px_rgba(124,58,237,0.22)]'
            : 'h-12 w-12 rounded-full justify-center border-white/25 hover:border-[#7c3aed] cursor-pointer'
        }`}
      >
        <button
          type="button"
          onClick={() => {
            setExpanded(true);
            setTimeout(() => inputRef.current?.focus(), 50);
          }}
          className={`flex items-center justify-center text-white/75 hover:text-white transition-colors cursor-pointer shrink-0 ${
            expanded ? '' : 'h-full w-full'
          }`}
          aria-label={ariaLabel}
        >
          <Search className="h-4 w-4" />
        </button>

        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, width: 0 }}
              animate={{ opacity: 1, width: '100%' }}
              exit={{ opacity: 0, width: 0 }}
              transition={spring}
              className="flex items-center flex-1 min-w-0 gap-1.5"
            >
              <input
                ref={inputRef}
                type="search"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={placeholder}
                aria-label={ariaLabel}
                className="w-full bg-transparent text-sm font-semibold text-white placeholder:font-medium placeholder:text-white/65 outline-none border-none"
              />
              {value && (
                <motion.button
                  initial={{ scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.7, opacity: 0 }}
                  type="button"
                  onClick={() => {
                    onChange('');
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="rounded-full p-1 text-white/75 hover:text-white hover:bg-white/10 transition cursor-pointer shrink-0"
                >
                  <X className="h-4 w-4" />
                </motion.button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
