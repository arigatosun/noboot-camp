'use client';

import { useEffect, useRef, useState } from 'react';
import type { Player, PokemonMaster, RevealReason } from '@/types';
import { getTTS } from '@/lib/tts';
import { resolveFlavor } from '@/lib/flavor';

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
  const [imgBroken, setImgBroken] = useState(false);
  const flavorText = resolveFlavor(pokemon);

  useEffect(() => {
    if (!ttsEnabled || !pokemon) return;
    if (spokenRef.current === pokemon.id) return;
    spokenRef.current = pokemon.id;

    const tts = getTTS();
    tts.cancel();
    // v6.1: タイプは読み上げ対象から除外（画面表示のみ）
    // v7: flavorText が空の場合は resolveFlavor のテンプレを読む
    const text = `${pokemon.nameJa}。${flavorText}`;
    tts.speak(text, { rate: ttsRate, voice: 'kids' });
    return () => {
      tts.cancel();
    };
  }, [pokemon, ttsEnabled, ttsRate, flavorText]);

  useEffect(() => {
    setImgBroken(false);
  }, [pokemon.id]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="w-full max-w-3xl bg-slate-800 border-2 border-yellow-400 rounded-xl p-6 shadow-2xl shadow-yellow-500/30 animate-[fadeIn_0.4s_ease-out] max-h-[95vh] overflow-y-auto">
        {/* REVEAL 理由ごとに表示を分岐（v6.1） */}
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

        {/* v7: 全身画像（240×240） + メタ情報の 2 カラムレイアウト */}
        <div className="flex flex-col sm:flex-row gap-4 items-start mb-3">
          {!imgBroken && (
            <div className="w-60 h-60 flex-shrink-0 rounded-lg bg-slate-950 border border-slate-700 flex items-center justify-center p-2 mx-auto sm:mx-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={pokemon.spriteUrl}
                alt={pokemon.nameJa}
                className="max-w-full max-h-full object-contain"
                onError={() => setImgBroken(true)}
              />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between flex-wrap gap-2">
              <div>
                <span className="text-xs opacity-60">
                  No.{String(pokemon.id).padStart(3, '0')}
                </span>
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
            {pokemon.genus && <p className="text-xs opacity-75 mt-1">{pokemon.genus}</p>}
          </div>
        </div>

        <p className="text-base leading-relaxed bg-slate-900 rounded-lg p-4 border border-slate-700">
          {flavorText}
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
