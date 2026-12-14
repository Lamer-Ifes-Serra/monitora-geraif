import { useEffect, useRef, useState } from 'react';

/** Mouse-wheel zoom over a data index range, anchored at the cursor. */
export function useWheelZoom<T>(rows: T[] | undefined, minSpan = 4) {
  const ref = useRef<HTMLDivElement>(null);
  const [range, setRange] = useState<[number, number] | null>(null);
  const [, setEl] = useState<HTMLDivElement | null>(null);
  const n = rows?.length ?? 0;
  useEffect(() => setRange(null), [rows]);
  const callback = (node: HTMLDivElement | null) => { ref.current = node; setEl(node); };
  useEffect(() => {
    const el = ref.current;
    if (!el || n <= minSpan) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 100 : 1);
      setRange(prev => {
        const [s, t] = prev ?? [0, n - 1];
        const span = t - s + 1;
        const rect = el.getBoundingClientRect();
        const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left - 50) / Math.max(1, rect.width - 100)));
        const next = Math.round(Math.min(n, Math.max(minSpan, span * Math.exp(dy * 0.0015))));
        if (next >= n) return null;
        if (next === span && prev) return prev;
        const anchor = s + ratio * (span - 1);
        const start = Math.max(0, Math.min(n - next, Math.round(anchor - ratio * (next - 1))));
        return [start, start + next - 1];
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  });
  const visible = range && rows ? rows.slice(range[0], range[1] + 1) : rows;
  return { ref: callback, visible, zoomed: range !== null, reset: () => setRange(null) };
}
