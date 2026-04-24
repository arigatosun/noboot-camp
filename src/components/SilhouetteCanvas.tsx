'use client';

import { useEffect, useState } from 'react';
import type { GamePhase, Question } from '@/types';
import { useZoomAnimation } from '@/hooks/useZoomAnimation';
import clsx from 'clsx';

/**
 * シルエット＋ズームクロップ表示。
 * Phase 3 では画像不在時の色プレースホルダーに対応。
 * REVEAL フェーズでは本来の色のスプライトに切替（画像が無い場合はプレースホルダー継続）。
 */
export function SilhouetteCanvas({
  question,
  phase,
  spriteUrl,
  pokemonIdFallbackLabel,
}: {
  question: Question;
  phase: GamePhase;
  spriteUrl: string;
  pokemonIdFallbackLabel?: string;
}) {
  const rawZoom = useZoomAnimation();
  const [imgLoaded, setImgLoaded] = useState(false);
  const [imgBroken, setImgBroken] = useState(false);

  useEffect(() => {
    setImgLoaded(false);
    setImgBroken(false);
    const img = new Image();
    img.onload = () => setImgLoaded(true);
    img.onerror = () => setImgBroken(true);
    img.src = spriteUrl;
  }, [spriteUrl]);

  const reveal = phase === 'REVEAL' || phase === 'NEXT_PROMPT' || phase === 'GAME_OVER';
  const isPaused = phase === 'PAUSED' || phase === 'JUDGING';
  const isLoading = phase === 'QUESTION_LOADING';
  // REVEAL フェーズでは zoom を 1.0 に固定してポケモンを全身表示
  const zoom = reveal ? 1.0 : rawZoom;

  const transformOriginX =
    ((question.initialCropRect.x + question.initialCropRect.w / 2) / question.spriteBBox.w) * 100;
  const transformOriginY =
    ((question.initialCropRect.y + question.initialCropRect.h / 2) / question.spriteBBox.h) * 100;

  return (
    <div
      className={clsx(
        'relative w-full aspect-square rounded-xl border-4 overflow-hidden bg-slate-950 shadow-inner',
        isPaused ? 'border-red-500 animate-pulse' : 'border-slate-700'
      )}
      data-testid="silhouette-canvas"
    >
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center text-slate-400">
          LOADING...
        </div>
      )}
      <div
        className="absolute inset-0 flex items-center justify-center"
        style={{
          transform: `scale(${zoom})`,
          transformOrigin: `${transformOriginX}% ${transformOriginY}%`,
          filter: reveal ? 'none' : 'brightness(0)',
          willChange: 'transform',
          transition: reveal
            ? 'transform 500ms ease-out, filter 300ms ease-out'
            : 'filter 300ms ease-out',
        }}
      >
        {imgLoaded && !imgBroken ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={spriteUrl} alt="" className="w-full h-full object-contain" />
        ) : (
          <PlaceholderSprite label={pokemonIdFallbackLabel ?? '?'} reveal={reveal} />
        )}
      </div>
      {isPaused && (
        <div className="absolute top-2 left-2 bg-red-500/80 text-white text-xs px-2 py-1 rounded">
          ⏸ PAUSED
        </div>
      )}
      <div className="absolute bottom-2 right-2 bg-slate-900/80 text-xs px-2 py-1 rounded tabular-nums">
        {zoom.toFixed(1)}x
      </div>
    </div>
  );
}

function PlaceholderSprite({ label, reveal }: { label: string; reveal: boolean }) {
  return (
    <div
      className={clsx(
        'w-4/5 h-4/5 rounded-full flex items-center justify-center text-4xl font-bold',
        reveal ? 'bg-yellow-400 text-slate-900' : 'bg-slate-200 text-slate-800'
      )}
    >
      {label}
    </div>
  );
}
