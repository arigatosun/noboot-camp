'use client';

import { useEffect } from 'react';
import type { PokemonMaster } from '@/types';
import { getTTS } from '@/lib/tts';

export function DexRevealModal({
  pokemon,
  ttsEnabled,
  ttsRate,
  explanation,
  onNext,
}: {
  pokemon: PokemonMaster;
  ttsEnabled: boolean;
  ttsRate: 0.8 | 1.0 | 1.2;
  explanation?: string | null;
  onNext: () => void;
}) {
  useEffect(() => {
    if (!ttsEnabled) return;
    const tts = getTTS();
    const text = `${pokemon.nameJa}。${pokemon.types.join('・')}タイプ。${pokemon.flavorText}`;
    tts.speak(text, { rate: ttsRate, voice: 'kids' });
    return () => tts.cancel();
  }, [pokemon, ttsEnabled, ttsRate]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-slate-800 border-2 border-yellow-400 rounded-xl p-6 shadow-2xl shadow-yellow-500/30 animate-[fadeIn_0.4s_ease-out]">
        <div className="flex items-baseline justify-between mb-3">
          <div>
            <span className="text-xs opacity-60">No.{String(pokemon.id).padStart(3, '0')}</span>
            <h2 className="text-3xl font-bold text-yellow-300">{pokemon.nameJa}</h2>
          </div>
          <div className="text-sm">
            {pokemon.types.map((t) => (
              <span key={t} className="inline-block px-2 py-0.5 mr-1 bg-slate-700 rounded">
                {t}
              </span>
            ))}
          </div>
        </div>
        <p className="text-xs opacity-75 mb-3">{pokemon.genus}</p>
        <p className="text-base leading-relaxed bg-slate-900 rounded-lg p-4 border border-slate-700">
          {pokemon.flavorText}
        </p>
        {explanation && (
          <p className="text-sm mt-3 italic text-sky-300">💡 {explanation}</p>
        )}
        <div className="flex justify-end mt-5">
          <button
            type="button"
            onClick={onNext}
            className="bg-yellow-500 hover:bg-yellow-400 text-slate-900 font-bold rounded-lg px-6 py-2"
          >
            Enter: 次の問題へ ▶
          </button>
        </div>
      </div>
    </div>
  );
}
