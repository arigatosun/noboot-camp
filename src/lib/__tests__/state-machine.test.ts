import { describe, it, expect } from 'vitest';
import { resolveBuzz, nextPhase, SIMULTANEOUS_WINDOW_MS } from '../state-machine';
import type { BuzzEvent } from '@/types';

function buzz(slot: 'P1' | 'P2', ts: number): BuzzEvent {
  return { slot, timestamp: ts, zoomAtBuzz: 3.0, remainingSec: 8 };
}

describe('state-machine.ts', () => {
  describe('resolveBuzz (TC-C-01〜C-03)', () => {
    it('TC-C-01: returns the only buzzer if alone', () => {
      expect(resolveBuzz([buzz('P1', 1000)])).toBe('P1');
    });

    it('TC-C-02: returns earliest when diff > 10ms', () => {
      expect(resolveBuzz([buzz('P2', 1050), buzz('P1', 1000)])).toBe('P1');
    });

    it('TC-C-03: randomly picks within 10ms window (≥30/200 each side)', () => {
      const counts: Record<'P1' | 'P2', number> = { P1: 0, P2: 0 };
      for (let i = 0; i < 200; i++) {
        const winner = resolveBuzz([buzz('P1', 1000), buzz('P2', 1005)]);
        counts[winner]++;
      }
      expect(counts.P1).toBeGreaterThan(50);
      expect(counts.P2).toBeGreaterThan(50);
    });

    it('exposes SIMULTANEOUS_WINDOW_MS constant', () => {
      expect(SIMULTANEOUS_WINDOW_MS).toBe(10);
    });
  });

  describe('nextPhase (状態遷移表の代表ケース)', () => {
    it('IDLE + NEXT_QUESTION → QUESTION_LOADING', () => {
      expect(nextPhase('IDLE', { type: 'NEXT_QUESTION' })).toBe('QUESTION_LOADING');
    });
    it('PLAYING + BUZZ → JUDGING', () => {
      expect(nextPhase('PLAYING', {
        type: 'BUZZ', slot: 'P1', ts: 0, zoom: 3.0, remainingSec: 8,
      })).toBe('JUDGING');
    });
    it('PAUSED + BUZZ → null (ignored)', () => {
      expect(nextPhase('PAUSED', {
        type: 'BUZZ', slot: 'P1', ts: 0, zoom: 3.0, remainingSec: 8,
      })).toBeNull();
    });
    it('JUDGING + JUDGE_WRONG → PLAYING', () => {
      expect(nextPhase('JUDGING', { type: 'JUDGE_WRONG' })).toBe('PLAYING');
    });
    it('REVEAL + HOST_NEXT → NEXT_PROMPT', () => {
      expect(nextPhase('REVEAL', { type: 'HOST_NEXT' })).toBe('NEXT_PROMPT');
    });
    it('GAME_OVER ignores all events', () => {
      expect(nextPhase('GAME_OVER', { type: 'NEXT_QUESTION' })).toBeNull();
    });
  });
});
