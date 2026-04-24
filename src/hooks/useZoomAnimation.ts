'use client';

import { useEffect, useRef, useState } from 'react';
import { computeCurrentZoom, useGameStore } from '@/stores/gameStore';

/**
 * Returns current zoom level for the silhouette, ticking at requestAnimationFrame cadence.
 * - While phase === 'PLAYING': zoom follows timerStartedAt + elapsedBeforePause
 * - Otherwise: returns a frozen value based on elapsedBeforePause snapshot
 */
export function useZoomAnimation(): number {
  const [zoom, setZoom] = useState<number>(() => {
    const q = useGameStore.getState().currentQuestion;
    return q?.initialZoom ?? 1.0;
  });

  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    const tick = () => {
      const s = useGameStore.getState();
      const q = s.currentQuestion;
      if (!q) {
        setZoom(1.0);
      } else {
        const now = performance.now();
        const elapsedMs =
          s.phase === 'PLAYING' && s.timerStartedAt !== null
            ? s.elapsedBeforePause + (now - s.timerStartedAt)
            : s.elapsedBeforePause;
        setZoom(computeCurrentZoom(elapsedMs, q));
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return zoom;
}

/**
 * Returns remaining seconds of the current question (0 when phase not PLAYING).
 */
export function useRemainingTime(): number {
  const [remaining, setRemaining] = useState<number>(12);

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const s = useGameStore.getState();
      const limit = s.config?.timeLimitPerQuestion ?? 12;
      if (!s.currentQuestion || s.phase === 'IDLE' || s.phase === 'QUESTION_LOADING') {
        setRemaining(limit);
      } else {
        const now = performance.now();
        const elapsedMs =
          s.phase === 'PLAYING' && s.timerStartedAt !== null
            ? s.elapsedBeforePause + (now - s.timerStartedAt)
            : s.elapsedBeforePause;
        setRemaining(Math.max(0, limit - elapsedMs / 1000));
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return remaining;
}
