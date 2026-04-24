import { describe, it, expect, beforeEach } from 'vitest';
import { useCollectionStore } from '../collectionStore';

describe('collectionStore', () => {
  beforeEach(() => {
    useCollectionStore.getState().reset();
    localStorage.clear();
  });

  it('TC-CS-01: 初回捕獲で entries が1件追加され firstCaughtBy が記録される', () => {
    useCollectionStore.getState().addCatch(25, 'P1');
    const entries = useCollectionStore.getState().entries;
    expect(entries.length).toBe(1);
    expect(entries[0].pokemonId).toBe(25);
    expect(entries[0].firstCaughtBy).toBe('P1');
    expect(entries[0].totalCatches).toBe(1);
  });

  it('TC-CS-02: 2回目以降の捕獲で totalCatches 加算、firstCaughtBy は変化なし', () => {
    useCollectionStore.getState().addCatch(25, 'P1');
    useCollectionStore.getState().addCatch(25, 'P2');
    const entries = useCollectionStore.getState().entries;
    expect(entries.length).toBe(1);
    expect(entries[0].totalCatches).toBe(2);
    expect(entries[0].firstCaughtBy).toBe('P1');
  });

  it('TC-CS-03: localStorage に永続化される（キー: pokemon-quiz-collection）', () => {
    useCollectionStore.getState().addCatch(25, 'P1');
    const stored = localStorage.getItem('pokemon-quiz-collection');
    expect(stored).not.toBeNull();
    const parsed = JSON.parse(stored!);
    expect(parsed.state.entries).toBeDefined();
    expect(parsed.state.entries.length).toBeGreaterThanOrEqual(1);
  });
});
