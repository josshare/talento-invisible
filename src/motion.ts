import { useEffect, useRef, useState } from 'react';

const REDUCE = '(prefers-reduced-motion: reduce)';
const hasMatchMedia = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function';

export function useReducedMotion(): boolean {
  const [reduce, setReduce] = useState(() => hasMatchMedia() && window.matchMedia(REDUCE).matches);
  useEffect(() => {
    if (!hasMatchMedia()) return;
    const query = window.matchMedia(REDUCE);
    const update = () => setReduce(query.matches);
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return reduce;
}

// Reveals `total` items one at a time. Resets when the list empties.
export function useDrip(total: number, intervalMs: number, instant: boolean): number {
  const [shown, setShown] = useState(0);

  useEffect(() => {
    if (total === 0) setShown(0);
    if (instant || total === 0) return;
    const timer = setInterval(() => setShown((n) => (n >= total ? n : n + 1)), intervalMs);
    return () => clearInterval(timer);
  }, [total, intervalMs, instant]);

  return instant ? total : Math.min(shown, total);
}

// Tweens a number toward `target` with a strong ease-out.
export function useCountUp(target: number, durationMs: number, instant: boolean): number {
  const [value, setValue] = useState(target);
  const current = useRef(target);

  useEffect(() => {
    if (instant) {
      current.current = target;
      setValue(target);
      return;
    }
    const from = current.current;
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      current.current = Math.round(from + (target - from) * eased);
      setValue(current.current);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs, instant]);

  return value;
}
