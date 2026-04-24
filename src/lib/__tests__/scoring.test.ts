import { describe, it, expect } from 'vitest';
import {
  zoomMultiplier,
  comboBonus,
  calcCorrectDelta,
  calcWrongDelta,
  calcTimeoutDelta,
  nextCombo,
  perfectBonus,
} from '../scoring';
import type { Player } from '@/types';

function makePlayer(overrides: Partial<Player> = {}): Player {
  return {
    slot: 'P1',
    name: 'P1',
    color: 'blue',
    difficulty: 'kids',
    buzzerKey: 'Q',
    score: 0,
    combo: 0,
    caughtIds: [],
    wrongCount: 0,
    timeoutCount: 0,
    maxCombo: 0,
    attemptedCount: 0,
    lastDelta: 0,
    lastBreakdown: null,
    ...overrides,
  };
}

describe('scoring.ts', () => {
  describe('zoomMultiplier (TC-I-01, TC-I-02)', () => {
    it.each([
      [1.0, 1.0],
      [4.0, 3.0],
      [2.5, 2.0],
    ])('zoom=%f → %f', (zoom, expected) => {
      expect(zoomMultiplier(zoom)).toBeCloseTo(expected, 5);
    });

    it('clamps below 1.0 to 1.0', () => {
      expect(zoomMultiplier(0.5)).toBe(1.0);
    });
    it('clamps above 4.0 to 3.0', () => {
      expect(zoomMultiplier(5.0)).toBe(3.0);
    });
  });

  describe('comboBonus (TC-I-03)', () => {
    it('returns 0 when combo < 3', () => {
      expect(comboBonus(0)).toBe(0);
      expect(comboBonus(2)).toBe(0);
    });
    it('returns 50 when 3 <= combo < 5', () => {
      expect(comboBonus(3)).toBe(50);
      expect(comboBonus(4)).toBe(50);
    });
    it('returns 150 when combo >= 5', () => {
      expect(comboBonus(5)).toBe(150);
      expect(comboBonus(10)).toBe(150);
    });
  });

  describe('calcCorrectDelta (TC-I-04)', () => {
    it('kids, zoom=1.0, no bonus → 100', () => {
      expect(calcCorrectDelta('kids', 1.0, 0, 1, false)).toBe(100);
    });
    it('reduces 30% when hint used (normal, zoom=1.0 → 140)', () => {
      expect(calcCorrectDelta('normal', 1.0, 0, 1, true)).toBe(140);
    });
    it('normal, zoom=4.0, remainSec=10 → 200×3 + 100 = 700', () => {
      expect(calcCorrectDelta('normal', 4.0, 10, 1, false)).toBe(700);
    });
    it('gachi, zoom=4.0, remainSec=5, combo=5 → 500×3 + 50 + 150 = 1700', () => {
      expect(calcCorrectDelta('gachi', 4.0, 5, 5, false)).toBe(1700);
    });
  });

  describe('calcWrongDelta / calcTimeoutDelta', () => {
    it('wrong returns -50', () => {
      expect(calcWrongDelta()).toBe(-50);
    });
    it('timeout returns 0', () => {
      expect(calcTimeoutDelta()).toBe(0);
    });
  });

  describe('nextCombo (TC-I-05)', () => {
    it('increments on correct', () => {
      expect(nextCombo(3, true)).toBe(4);
    });
    it('resets on wrong', () => {
      expect(nextCombo(3, false)).toBe(0);
    });
  });

  describe('perfectBonus', () => {
    it('returns floor(score * 0.5) when all questions are caught', () => {
      const p = makePlayer({ score: 1000, caughtIds: [1, 2, 3] });
      expect(perfectBonus(p, 3)).toBe(500);
    });
    it('returns 0 when not perfect', () => {
      const p = makePlayer({ score: 1000, caughtIds: [1, 2] });
      expect(perfectBonus(p, 3)).toBe(0);
    });
  });
});
