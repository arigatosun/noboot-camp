'use client';

import { useRemainingTime } from '@/hooks/useZoomAnimation';
import clsx from 'clsx';

export function Timer() {
  const remaining = useRemainingTime();
  const urgent = remaining <= 3;
  return (
    <div className={clsx('text-center', urgent && 'text-red-400 animate-pulse')}>
      <span className="text-xs opacity-75">のこり</span>
      <span className="ml-2 text-3xl font-bold tabular-nums">{remaining.toFixed(1)}</span>
      <span className="ml-1 text-sm">秒</span>
    </div>
  );
}
