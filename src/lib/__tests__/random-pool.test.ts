import { describe, it, expect } from 'vitest';
import { pickRandomId, pickWithFallback } from '../random-pool';

describe('random-pool.ts', () => {
  describe('pickRandomId (TC-H-01〜H-03)', () => {
    it('TC-H-01: excluded IDs are skipped', () => {
      const pool = [1, 2, 3, 4, 5];
      const excluded = new Set([1, 2]);
      for (let i = 0; i < 50; i++) {
        const id = pickRandomId(pool, excluded);
        expect(id).not.toBeNull();
        expect([3, 4, 5]).toContain(id!);
      }
    });

    it('TC-H-02: returns null when all pool items are excluded', () => {
      const pool = [1, 2];
      const excluded = new Set([1, 2]);
      expect(pickRandomId(pool, excluded)).toBeNull();
    });

    it('TC-H-03: weighted pool respects distribution (id=1 weight 10 vs id=2 weight 1 → id=1 >80%)', () => {
      const pool = [
        { id: 1, weight: 10 },
        { id: 2, weight: 1 },
      ];
      const counts = new Map<number, number>();
      const runs = 1000;
      for (let i = 0; i < runs; i++) {
        const id = pickRandomId(pool, new Set());
        counts.set(id!, (counts.get(id!) ?? 0) + 1);
      }
      expect(counts.get(1) ?? 0).toBeGreaterThan(800);
    });

    it('returns null for empty pool', () => {
      expect(pickRandomId([], new Set())).toBeNull();
      expect(pickRandomId([] as { id: number; weight: number }[], new Set())).toBeNull();
    });
  });

  describe('pickWithFallback', () => {
    it('returns an id from primary pool when available', () => {
      const pools = { kids: [25], normal: [1], hard: [2] };
      expect(pickWithFallback(pools, 'kids', new Set())).toBe(25);
    });

    it('falls back to normal when kids is exhausted', () => {
      const pools = { kids: [25], normal: [1], hard: [2] };
      expect(pickWithFallback(pools, 'kids', new Set([25]))).toBe(1);
    });

    it('returns null when all chain pools are exhausted', () => {
      const pools = { kids: [25], normal: [1], hard: [2] };
      expect(pickWithFallback(pools, 'kids', new Set([25, 1, 2]))).toBeNull();
    });
  });
});
