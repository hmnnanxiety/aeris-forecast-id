"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
const media = () => window.matchMedia("(prefers-reduced-motion: reduce)");
function subscribe(fn: () => void) {
  const q = media();
  q.addEventListener("change", fn);
  return () => q.removeEventListener("change", fn);
}
export function useReducedMotion() {
  return useSyncExternalStore(
    subscribe,
    () => media().matches,
    () => true,
  );
}
export function Reading({ value }: { value: number }) {
  const current = useRef(value),
    [shown, setShown] = useState(value),
    reduced = useReducedMotion();
  useEffect(() => {
    if (reduced) return;
    const start = performance.now(),
      from = current.current;
    let frame = 0;
    function tick(time: number) {
      const t = Math.min(1, (time - start) / 350);
      current.current = from + (value - from) * (1 - (1 - t) ** 3);
      setShown(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, reduced]);
  return (
    <strong aria-label={value.toFixed(1)}>
      {(reduced ? value : shown).toFixed(1)}
    </strong>
  );
}
export function CardTopProgress({ active }: { active: boolean }) {
  return active ? <span className="card-progress" aria-hidden="true" /> : null;
}
