import type { BuzzEvent, GamePhase, PlayerSlot } from '@/types';

export const SIMULTANEOUS_WINDOW_MS = 10;

export function resolveBuzz(events: BuzzEvent[]): PlayerSlot {
  if (events.length === 0) {
    throw new Error('resolveBuzz called with empty events');
  }
  const sorted = [...events].sort((a, b) => a.timestamp - b.timestamp);
  const earliest = sorted[0];
  const contenders = sorted.filter(
    (e) => e.timestamp - earliest.timestamp <= SIMULTANEOUS_WINDOW_MS
  );
  if (contenders.length === 1) return earliest.slot;
  return contenders[Math.floor(Math.random() * contenders.length)].slot;
}

// 付録C.1 の状態遷移表を参照用に定義（実装はZustandストア側で行う）
export type GameEvent =
  | { type: 'NEXT_QUESTION' }
  | { type: 'READY' }
  | { type: 'BUZZ'; slot: PlayerSlot; ts: number; zoom: number; remainingSec: number }
  | { type: 'HOST_PAUSE' }
  | { type: 'HOST_RESUME' }
  | { type: 'TIMEOUT' }
  | { type: 'JUDGE_CORRECT' }
  | { type: 'JUDGE_WRONG' }
  | { type: 'HOST_NEXT' };

/**
 * 指定フェーズで指定イベントが受理されるか判定
 * @returns 受理される場合は次フェーズ、そうでなければ null（無視）
 */
export function nextPhase(current: GamePhase, event: GameEvent): GamePhase | null {
  switch (current) {
    case 'IDLE':
      if (event.type === 'NEXT_QUESTION') return 'QUESTION_LOADING';
      return null;
    case 'QUESTION_LOADING':
      if (event.type === 'READY') return 'PLAYING';
      return null;
    case 'PLAYING':
      if (event.type === 'BUZZ') return 'JUDGING';
      if (event.type === 'HOST_PAUSE') return 'PAUSED';
      if (event.type === 'TIMEOUT') return 'REVEAL';
      return null;
    case 'PAUSED':
      if (event.type === 'HOST_RESUME') return 'PLAYING';
      return null;
    case 'JUDGING':
      if (event.type === 'JUDGE_CORRECT') return 'REVEAL';
      if (event.type === 'JUDGE_WRONG') return 'PLAYING';
      return null;
    case 'REVEAL':
      if (event.type === 'HOST_NEXT') return 'NEXT_PROMPT';
      return null;
    case 'NEXT_PROMPT':
      if (event.type === 'HOST_NEXT') return 'IDLE';
      return null;
    case 'GAME_OVER':
      return null;
    default:
      return null;
  }
}
