'use client';

import { useEffect, useRef, useState } from 'react';
import { useGameStore } from '@/stores/gameStore';

/**
 * JUDGING フェーズの回答制限時間（answerDeadline）を監視し、
 * 残り時間（ms）を返す。0 以下になったタイミングで onExpire を1回だけ呼ぶ。
 * phase や answerDeadline の変化でリセットされる。
 */
export function useAnswerTimer(onExpire: () => void): number {
  const [remainingMs, setRemainingMs] = useState(0);
  const expiredRef = useRef<number | null>(null); // 発火対象の deadline を記録
  const onExpireRef = useRef(onExpire);
  onExpireRef.current = onExpire;

  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const s = useGameStore.getState();
      if (s.phase !== 'JUDGING' || s.answerDeadline === null) {
        setRemainingMs(0);
        // deadline が無い/phase が違う → 発火リセット
        expiredRef.current = null;
        raf = requestAnimationFrame(tick);
        return;
      }
      const rem = Math.max(0, s.answerDeadline - performance.now());
      setRemainingMs(rem);
      if (rem <= 0 && expiredRef.current !== s.answerDeadline) {
        // 同じ deadline に対しては1度しか発火しない
        expiredRef.current = s.answerDeadline;
        onExpireRef.current();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return remainingMs;
}
