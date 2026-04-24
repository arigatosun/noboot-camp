import { describe, it, expect } from 'vitest';
import { pickCropRect } from '../silhouette';

describe('silhouette.ts', () => {
  describe('pickCropRect (TC-S-02)', () => {
    it('crop rect stays inside bbox across many iterations', () => {
      const bbox = { x: 0, y: 0, w: 100, h: 100 };
      const zoomLevel = 4;
      for (let i = 0; i < 100; i++) {
        const rect = pickCropRect(bbox, zoomLevel);
        expect(rect.w).toBeCloseTo(25, 5);
        expect(rect.h).toBeCloseTo(25, 5);
        expect(rect.x).toBeGreaterThanOrEqual(0);
        expect(rect.y).toBeGreaterThanOrEqual(0);
        expect(rect.x).toBeLessThanOrEqual(75);
        expect(rect.y).toBeLessThanOrEqual(75);
      }
    });

    it('crop rect at zoomLevel=1 equals full bbox size', () => {
      const bbox = { x: 10, y: 20, w: 50, h: 50 };
      const rect = pickCropRect(bbox, 1);
      expect(rect.w).toBe(50);
      expect(rect.h).toBe(50);
      expect(rect.x).toBe(10);
      expect(rect.y).toBe(20);
    });
  });

  // Note: TC-S-01 (computeBoundingBox) relies on real Canvas ImageData which
  // jsdom does not implement. Skipped per test_design.md note.
});
