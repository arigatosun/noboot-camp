'use client';

import type { GamePhase, PlayerSlot } from '@/types';
import clsx from 'clsx';

/**
 * 選択肢ボタン（両プレイヤー共通の1セット）。
 * JUDGING 中は buzz したプレイヤーの色でハイライト、キー `1〜6` で自動判定。
 */
export function ChoiceButtons({
  choices,
  phase,
  currentBuzzer,
  onPick,
}: {
  choices: string[];
  phase: GamePhase;
  currentBuzzer: PlayerSlot | null;
  onPick?: (index: number) => void;
}) {
  const judging = phase === 'JUDGING';
  const highlight =
    currentBuzzer === 'P1' ? 'ring-4 ring-p1/60' :
    currentBuzzer === 'P2' ? 'ring-4 ring-p2/60' :
    '';

  return (
    <div>
      {judging && (
        <div className="text-center text-sm mb-1.5 font-bold animate-pulse">
          {currentBuzzer === 'P1' ? '🔵 P1 ' : '🔴 P2 '}
          選択肢キー <kbd className="bg-slate-700 px-1.5 rounded">1</kbd>〜<kbd className="bg-slate-700 px-1.5 rounded">6</kbd> を おして！
        </div>
      )}
      <div className={clsx('grid grid-cols-2 md:grid-cols-3 gap-2 rounded-lg p-1', highlight)}>
        {choices.map((c, i) => (
          <button
            key={`${i}-${c}`}
            type="button"
            disabled={!judging}
            onClick={() => onPick?.(i)}
            className={clsx(
              'rounded-md border-2 px-2 py-2 text-left transition flex items-center gap-2',
              judging
                ? 'border-slate-400 bg-slate-800 hover:bg-slate-700 cursor-pointer'
                : 'border-slate-700 bg-slate-800/60 opacity-70'
            )}
          >
            <span className={clsx(
              'inline-flex items-center justify-center w-7 h-7 rounded-full font-bold text-sm flex-shrink-0',
              judging ? 'bg-yellow-500 text-slate-900' : 'bg-slate-700'
            )}>
              {i + 1}
            </span>
            <span className="text-sm truncate">{c}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
