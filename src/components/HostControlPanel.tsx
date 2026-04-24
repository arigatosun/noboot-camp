'use client';

import type { GamePhase, PlayerSlot } from '@/types';

export function HostControlPanel({
  hostName,
  phase,
  currentBuzzer,
  onPauseResume,
  onNext,
  onManualJudge,
  onReplayCry,
}: {
  hostName: string;
  phase: GamePhase;
  currentBuzzer: PlayerSlot | null;
  onPauseResume: () => void;
  onNext: () => void;
  /** 口頭回答時のホスト手動判定（マウスクリック） */
  onManualJudge: (slot: PlayerSlot, correct: boolean) => void;
  onReplayCry: () => void;
}) {
  const judgeEnabled = phase === 'JUDGING';
  const revealOrNext = phase === 'REVEAL' || phase === 'NEXT_PROMPT';

  return (
    <div className="bg-slate-800 border-t border-host px-3 py-2 shadow-2xl">
      <div className="flex items-baseline gap-3 mb-1.5">
        <span className="text-host text-xs">🎙 HOST: {hostName}</span>
        <span className="text-[10px] opacity-60">phase: {phase}</span>
        {currentBuzzer && (
          <span className="text-[10px] px-2 py-0.5 bg-yellow-600 rounded">
            BUZZ: {currentBuzzer} — マウスで口頭回答を判定
          </span>
        )}
      </div>
      <div className="grid grid-cols-7 gap-1.5 text-xs">
        <button
          type="button"
          onClick={onPauseResume}
          className="col-span-2 bg-slate-700 hover:bg-slate-600 rounded px-2 py-1.5"
        >
          Space: {phase === 'PAUSED' ? '▶ 再開' : '⏸ 停止'}
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={!revealOrNext}
          className="col-span-2 bg-slate-700 hover:bg-slate-600 disabled:opacity-40 rounded px-2 py-1.5"
        >
          Enter: ⏭ 次の問題
        </button>
        <button
          type="button"
          onClick={onReplayCry}
          className="col-span-3 bg-slate-700 hover:bg-slate-600 rounded px-2 py-1.5"
        >
          R: 🎤 鳴き声もう一度
        </button>

        <button
          type="button"
          disabled={!judgeEnabled || currentBuzzer !== 'P1'}
          onClick={() => onManualJudge('P1', true)}
          className="col-span-2 bg-p1 hover:bg-blue-500 disabled:opacity-30 rounded px-2 py-1.5"
        >
          ⭕ P1 正解
        </button>
        <button
          type="button"
          disabled={!judgeEnabled || currentBuzzer !== 'P1'}
          onClick={() => onManualJudge('P1', false)}
          className="col-span-1 bg-slate-700 border border-p1 disabled:opacity-30 rounded px-2 py-1.5"
        >
          ❌
        </button>
        <button
          type="button"
          disabled={!judgeEnabled || currentBuzzer !== 'P2'}
          onClick={() => onManualJudge('P2', true)}
          className="col-span-2 bg-p2 hover:bg-red-500 disabled:opacity-30 rounded px-2 py-1.5"
        >
          ⭕ P2 正解
        </button>
        <button
          type="button"
          disabled={!judgeEnabled || currentBuzzer !== 'P2'}
          onClick={() => onManualJudge('P2', false)}
          className="col-span-2 bg-slate-700 border border-p2 disabled:opacity-30 rounded px-2 py-1.5"
        >
          ❌ 不正解
        </button>
      </div>
    </div>
  );
}
