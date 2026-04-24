'use client';

import { useEffect, useRef } from 'react';
import type { Player, PokemonMaster, RevealReason } from '@/types';
import { getTTS } from '@/lib/tts';

export function DexRevealModal({
  pokemon,
  ttsEnabled,
  ttsRate,
  explanation,
  revealReason,
  winningPlayer,
  onNext,
}: {
  pokemon: PokemonMaster;
  ttsEnabled: boolean;
  ttsRate: 0.8 | 1.0 | 1.2;
  explanation?: string | null;
  revealReason: RevealReason;
  winningPlayer: Player | null;
  onNext: () => void;
}) {
  // v6.1: TTS の二重実行を防止（React StrictMode 対策）
  const spokenRef = useRef<number | null>(null);

  useEffect(() => {
    if (!ttsEnabled || !pokemon) return;
    if (spokenRef.current === pokemon.id) return;
    spokenRef.current = pokemon.id;

    const tts = getTTS();
    tts.cancel();
    // v6.1: タイプは読み上げ対象から除外（画面表示のみ）
    const text = `${pokemon.nameJa}。${pokemon.flavorText}`;
    tts.speak(text, { rate: ttsRate, voice: 'kids' });
    return () => {
      tts.cancel();
    };
  }, [pokemon, ttsEnabled, ttsRate]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-slate-800 border-2 border-yellow-400 rounded-xl p-6 shadow-2xl shadow-yellow-500/30 animate-[fadeIn_0.4s_ease-out]">
        {/* v6.1: REVEAL 理由ごとに表示を分岐 */}
        {revealReason === 'correct' && winningPlayer && (
          <div className="bg-yellow-500/20 border-2 border-yellow-400 rounded-lg p-4 mb-4 animate-[popIn_0.5s_ease-out]">
            <div className="text-sm opacity-75 text-center">
              🎉 {winningPlayer.color === 'blue' ? '🔵' : '🔴'} {winningPlayer.name} がキャッチ！
            </div>
            <div className="text-5xl font-black text-yellow-300 text-center my-1 tabular-nums">
              +{winningPlayer.lastDelta} pt
            </div>
            {winningPlayer.lastBreakdown && (
              <div className="text-xs opacity-80 flex flex-wrap justify-center gap-x-3 gap-y-0.5">
                <span>基礎 {winningPlayer.lastBreakdown.base}</span>
                <span>× ズーム {winningPlayer.lastBreakdown.zoomMult.toFixed(2)}</span>
                {winningPlayer.lastBreakdown.buzzBonus > 0 && (
                  <span>+ 早押し {winningPlayer.lastBreakdown.buzzBonus}</span>
                )}
                {winningPlayer.lastBreakdown.comboBonus > 0 && (
                  <span>+ コンボ {winningPlayer.lastBreakdown.comboBonus}</span>
                )}
              </div>
            )}
          </div>
        )}
        {revealReason === 'both_wrong' && (
          <div className="bg-red-500/20 border-2 border-red-400 rounded-lg p-4 mb-4">
            <div className="text-2xl font-bold text-red-300 text-center">❌ 両者不正解</div>
            <div className="text-sm opacity-75 text-center mt-1">
              どちらも間違えてしまいました…
            </div>
          </div>
        )}
        {revealReason === 'timeout' && (
          <div className="bg-orange-500/20 border-2 border-orange-400 rounded-lg p-4 mb-4">
            <div className="text-2xl font-bold text-orange-300 text-center">⏰ 時間切れ！</div>
            <div className="text-sm opacity-75 text-center mt-1">
              早押しが間に合いませんでした…
            </div>
          </div>
        )}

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
