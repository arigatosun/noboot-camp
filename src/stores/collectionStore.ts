import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { DexEntry, PlayerSlot, PokemonId } from '@/types';

interface CollectionState {
  entries: DexEntry[];
  addCatch: (pokemonId: PokemonId, by: PlayerSlot) => void;
  reset: () => void;
}

export const useCollectionStore = create<CollectionState>()(
  persist(
    (set) => ({
      entries: [],
      addCatch: (pokemonId, by) =>
        set((s) => {
          const existing = s.entries.find((e) => e.pokemonId === pokemonId);
          if (existing) {
            return {
              entries: s.entries.map((e) =>
                e.pokemonId === pokemonId
                  ? { ...e, totalCatches: e.totalCatches + 1 }
                  : e
              ),
            };
          }
          return {
            entries: [
              ...s.entries,
              {
                pokemonId,
                firstCaughtBy: by,
                firstCaughtAt: new Date().toISOString(),
                totalCatches: 1,
              },
            ],
          };
        }),
      reset: () => set({ entries: [] }),
    }),
    { name: 'pokemon-quiz-collection' }
  )
);
