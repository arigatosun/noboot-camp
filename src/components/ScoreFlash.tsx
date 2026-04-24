'use client';

import { useEffect, useState } from 'react';

/**
 * プレイヤーの lastDelta が変化したときに、+NNN / -NNN を短時間フラッシュ表示
 */
export function ScoreFlash({ delta }: { delta: number }) {
  const [shown, setShown] = useState<{ value: number; key: number } | null>(null);

  useEffect(() => {
    if (delta === 0) return;
    setShown({ value: delta, key: Date.now() });
    const timer = setTimeout(() => setShown(null), 1200);
    return () => clearTimeout(timer);
  }, [delta]);

  if (!shown) return null;

  const positive = shown.value > 0;
  const color = positive ? 'text-green-400' : 'text-red-400';
  const icon = positive ? '▲' : '▼';
  const sign = positive ? '+' : '';

  return (
    <span
      key={shown.key}
      className={`inline-block font-bold text-lg tabular-nums animate-[flashFade_1.2s_ease-out] ${color}`}
    >
      {icon} {sign}{shown.value}
    </span>
  );
}
