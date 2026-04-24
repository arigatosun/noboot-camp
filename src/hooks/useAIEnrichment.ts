'use client';

import { useEffect, useState } from 'react';
import { useGameStore } from '@/stores/gameStore';
import type { PokemonMaster } from '@/types';

/**
 * PLAYINGに入ったとき、Claude API でダミー選択肢を取得して上書き。
 * 失敗時は loadNextQuestion 時のフォールバック選択肢のまま。
 */
export function useDistractorEnrichment(
  pokemon: PokemonMaster | undefined,
  choiceCount: number
) {
  useEffect(() => {
    if (!pokemon) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/generate-distractors', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ nameJa: pokemon.nameJa, count: choiceCount }),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !data.distractors) return;
        const all = [pokemon.nameJa, ...data.distractors.slice(0, choiceCount - 1)];
        for (let i = all.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [all[i], all[j]] = [all[j], all[i]];
        }
        const correctIndex = all.indexOf(pokemon.nameJa);
        useGameStore.getState().updateQuestionChoices(all, correctIndex);
      } catch { /* ignore */ }
    })();
    return () => {
      cancelled = true;
    };
  }, [pokemon, choiceCount]);
}

/**
 * REVEAL に入ったときに解説文を取得
 */
export function useExplanation(
  pokemon: PokemonMaster | undefined,
  active: boolean,
  audience: 'kids' | 'adult' = 'kids'
): string | null {
  const [text, setText] = useState<string | null>(null);
  useEffect(() => {
    if (!pokemon || !active) {
      setText(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/generate-explanation', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ nameJa: pokemon.nameJa, audience }),
        });
        if (!res.ok) return;
        const data = await res.json();
        if (!cancelled && data.explanation) setText(data.explanation);
      } catch { /* ignore */ }
    })();
    return () => {
      cancelled = true;
    };
  }, [pokemon, active, audience]);
  return text;
}
