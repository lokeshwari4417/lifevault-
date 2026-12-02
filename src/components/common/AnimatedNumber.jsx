import React, { useEffect, useRef, useState } from 'react';

/**
 * Smoothly animates numeric statistics on mount/change while respecting reduced motion.
 */
export default function AnimatedNumber({ value, duration = 420 }) {
  const numericTarget = typeof value === 'number' && Number.isFinite(value) ? value : null;
  const [animatedValue, setAnimatedValue] = useState(numericTarget ?? value);
  const prevRef = useRef(numericTarget ?? 0);

  const animationsDisabled =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ||
      document.documentElement.getAttribute('data-animations') === 'off');

  useEffect(() => {
    if (numericTarget === null || animationsDisabled || duration <= 0) {
      prevRef.current = numericTarget ?? 0;
      return undefined;
    }

    const startVal = prevRef.current;
    const diff = numericTarget - startVal;
    if (diff === 0) return undefined;

    let rafId = null;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setAnimatedValue(Math.round(startVal + diff * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        prevRef.current = numericTarget;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      prevRef.current = numericTarget;
    };
  }, [numericTarget, duration, animationsDisabled]);

  if (numericTarget === null) return <>{value}</>;
  return <>{animationsDisabled ? numericTarget : animatedValue}</>;
}
