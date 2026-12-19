'use client';

import { useEffect, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

export interface CountUpProps {
  value: number;
  durationMs?: number;
  className?: string;
}

/**
 * Smooth ease-out count-up number display.
 * Immediately displays the final target value under prefers-reduced-motion.
 */
export function CountUp({ value, durationMs = 900, className }: CountUpProps) {
  const prefersReduced = useReducedMotion();
  const [displayValue, setDisplayValue] = useState(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced || value === 0) {
      setDisplayValue(value);
      return;
    }

    let rafId = 0;
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(eased * value));

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, durationMs, prefersReduced]);

  return <span className={className}>{displayValue.toLocaleString('en-IN')}</span>;
}
