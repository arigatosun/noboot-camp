'use client';

import type { Player, PokemonMaster } from '@/types';
import clsx from 'clsx';

/**
 * プレイヤー1人分の GET コレクション行。
 * 問題数に応じてアイコンサイズを自動調整。
 */
export function GetCollectionRow({
  player,
  totalQuestions,
  masterById,
  large,
}: {
  player: Player;
  totalQuestions: number;
  masterById: Map<number, PokemonMaster>;
  /** 結果画面用の拡大表示 */
  large?: boolean;
}) {
  const ratio = totalQuestions > 0 ? player.caughtIds.length / totalQuestions : 0;
  const badge = ratio === 1.0 ? '🏆' : ratio >= 0.5 ? '⭐' : '';
  const borderColor = player.color === 'blue' ? 'border-p1' : 'border-p2';
  const bgAccent = player.color === 'blue' ? 'bg-p1/10' : 'bg-p2/10';

  // 問題数に応じたアイコンサイズ
  const iconSize = large
    ? 'w-20 h-20'
    : totalQuestions <= 3
      ? 'w-20 h-20'
      : totalQuestions <= 5
        ? 'w-16 h-16'
        : totalQuestions <= 10
          ? 'w-14 h-14'
          : 'w-12 h-12';

  return (
    <div className={clsx('flex-1 border-2 rounded-lg p-2', borderColor, bgAccent)}>
      <div className="flex items-center justify-between mb-1.5">
        <span className="text-sm font-bold truncate">
          {player.color === 'blue' ? '🔵' : '🔴'} {player.name}
        </span>
        <span className="text-xs whitespace-nowrap">
          GET {player.caughtIds.length}/{totalQuestions} {badge}
        </span>
      </div>
      <div className="flex gap-1 overflow-x-auto min-h-[3rem]">
        {player.caughtIds.map((id, idx) => {
          const pm = masterById.get(id);
          if (!pm) return null;
          return (
            <div
              key={`${id}-${idx}`}
              className={clsx(
                'flex-shrink-0 rounded bg-slate-900 p-0.5 animate-[popIn_0.4s_ease-out]',
                iconSize
              )}
              title={pm.nameJa}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pm.spriteUrl}
                alt={pm.nameJa}
                className="w-full h-full object-contain"
                onError={(e) => {
                  (e.currentTarget as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
          );
        })}
        {player.caughtIds.length === 0 && (
          <span className="text-xs opacity-40 self-center">まだ 0 ひき</span>
        )}
      </div>
    </div>
  );
}
