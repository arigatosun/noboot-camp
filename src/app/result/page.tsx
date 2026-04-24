'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useGameStore } from '@/stores/gameStore';
import { perfectBonus } from '@/lib/scoring';
import { GetCollectionRow } from '@/components/GetCollectionRow';
import { ConfettiRain } from '@/components/ConfettiRain';
import { playSfx } from '@/lib/sfx';
import type { PokemonMaster } from '@/types';
import clsx from 'clsx';

function useCountUp(target: number, durationMs = 1200): number {
  const [val, setVal] = useState(0);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const from = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      // easeOutQuart
      const eased = 1 - Math.pow(1 - t, 4);
      setVal(Math.round(from + (target - from) * eased));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, durationMs]);
  return val;
}

export default function ResultPage() {
  const config = useGameStore((s) => s.config);
  const master = useGameStore((s) => s.master);

  const masterById = useMemo<Map<number, PokemonMaster>>(
    () => new Map(master.map((m) => [m.id, m])),
    [master]
  );

  const totals = useMemo(() => {
    if (!config) return null;
    const p1 = config.players[0];
    const p2 = config.players[1];
    const total = config.questionCount;
    const p1Bonus = perfectBonus(p1, total);
    const p2Bonus = perfectBonus(p2, total);
    return {
      p1, p2, total,
      p1Bonus, p2Bonus,
      p1Final: p1.score + p1Bonus,
      p2Final: p2.score + p2Bonus,
      p1Perfect: p1Bonus > 0,
      p2Perfect: p2Bonus > 0,
    };
  }, [config]);

  const [showCelebration, setShowCelebration] = useState(false);

  useEffect(() => {
    if (!totals) return;
    const anyPerfect = totals.p1Perfect || totals.p2Perfect;
    if (anyPerfect) {
      setShowCelebration(true);
      playSfx('complete');
      const timer = setTimeout(() => setShowCelebration(false), 4000);
      return () => clearTimeout(timer);
    }
    playSfx('result');
  }, [totals]);

  const p1Display = useCountUp(totals?.p1Final ?? 0);
  const p2Display = useCountUp(totals?.p2Final ?? 0);

  if (!config || !totals) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <Link href="/" className="underline">タイトルへ</Link>
      </main>
    );
  }

  const { p1, p2, total, p1Bonus, p2Bonus, p1Final, p2Final } = totals;
  const winner = p1Final === p2Final ? null : p1Final > p2Final ? p1 : p2;
  const perfectPlayer = totals.p1Perfect && totals.p2Perfect
    ? { name: '両者', color: 'yellow' }
    : totals.p1Perfect
      ? { name: p1.name, color: 'blue' }
      : totals.p2Perfect
        ? { name: p2.name, color: 'red' }
        : null;

  return (
    <main className="min-h-screen p-6 max-w-5xl mx-auto relative">
      <ConfettiRain active={showCelebration} />

      {showCelebration && perfectPlayer && (
        <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
          <div className="text-center animate-[zoomPulse_2s_ease-out]">
            <div className="text-8xl font-black text-yellow-300 drop-shadow-[0_0_20px_rgba(255,255,0,0.8)]">
              🌟 PERFECT! 🌟
            </div>
            <div className="text-4xl mt-4 text-white font-bold">
              {perfectPlayer.name} 全問正解！
            </div>
            <div className="text-2xl mt-2 text-yellow-200">
              パーフェクトボーナス ×1.5
            </div>
          </div>
        </div>
      )}

      <h1 className="text-4xl md:text-5xl font-black text-yellow-300 text-center mb-1 drop-shadow-lg">
        🎉 RESULT 🎉
      </h1>
      <p className="text-center opacity-75 mb-6">{total}問勝負</p>

      {winner ? (
        <div className="bg-gradient-to-b from-yellow-500/30 to-transparent border-2 border-yellow-400 rounded-xl p-6 mb-6 text-center">
          <div className="text-2xl opacity-90">👑 WINNER 👑</div>
          <div className={clsx(
            'text-5xl md:text-6xl font-black mt-2',
            winner.color === 'blue' ? 'text-p1' : 'text-p2'
          )}>
            {winner.color === 'blue' ? '🔵' : '🔴'} {winner.name}
          </div>
          <div className="text-4xl font-bold text-yellow-300 mt-2 tabular-nums">
            ✨ {winner === p1 ? p1Display : p2Display} pt ✨
          </div>
        </div>
      ) : (
        <div className="bg-slate-800 rounded-xl p-5 mb-6 text-center">
          <div className="text-3xl font-bold">🤝 DRAW</div>
          <p className="opacity-75 text-sm mt-1">同点の好勝負でした！</p>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-4 mb-6">
        {[
          { player: p1, bonus: p1Bonus, final: p1Final, display: p1Display, tint: 'bg-p1/20 border-p1' },
          { player: p2, bonus: p2Bonus, final: p2Final, display: p2Display, tint: 'bg-p2/20 border-p2' },
        ].map(({ player, bonus, final, display, tint }) => (
          <div key={player.slot} className={clsx('rounded-xl p-5 border-2', tint)}>
            <div className="flex items-baseline justify-between">
              <div>
                <div className="text-xs opacity-75">{player.slot}</div>
                <div className="text-2xl font-bold">{player.name}</div>
              </div>
              <div className="text-5xl font-bold tabular-nums text-right">{display}</div>
            </div>
            <div className="text-sm opacity-75 mt-1 text-right">
              base: {player.score} {bonus > 0 && `+ perfect: ${bonus}`}
            </div>
            <div className="grid grid-cols-4 gap-2 mt-4 text-center text-xs">
              <div className="bg-slate-900/60 rounded py-2">
                <div className="text-lg">✅ {player.caughtIds.length}</div>
                <div className="opacity-60">正解</div>
              </div>
              <div className="bg-slate-900/60 rounded py-2">
                <div className="text-lg">❌ {player.wrongCount}</div>
                <div className="opacity-60">誤答</div>
              </div>
              <div className="bg-slate-900/60 rounded py-2">
                <div className="text-lg">⏰ {player.timeoutCount}</div>
                <div className="opacity-60">タイムアップ</div>
              </div>
              <div className="bg-slate-900/60 rounded py-2">
                <div className="text-lg">🔥 {player.maxCombo}</div>
                <div className="opacity-60">最大連続</div>
              </div>
            </div>
            {final === p1Final && winner === player && player.caughtIds.length > 0 && (
              <div className="mt-3 animate-[fadeIn_0.5s_ease-out]">
                <div className="text-xs opacity-75 mb-1">🎒 GET したポケモン</div>
                <GetCollectionRow
                  player={player}
                  totalQuestions={total}
                  masterById={masterById}
                  large
                />
              </div>
            )}
          </div>
        ))}
      </div>

      <h2 className="text-xl font-bold mb-3">🎒 今日のコレクション</h2>
      <div className="grid md:grid-cols-2 gap-3 mb-8">
        <GetCollectionRow player={p1} totalQuestions={total} masterById={masterById} large />
        <GetCollectionRow player={p2} totalQuestions={total} masterById={masterById} large />
      </div>

      <div className="flex gap-3 justify-center">
        <Link
          href="/setup"
          className="bg-sky-500 hover:bg-sky-400 text-white rounded-lg px-6 py-2 font-bold"
        >
          🔄 もう一度プレイ
        </Link>
        <Link
          href="/"
          className="bg-slate-700 hover:bg-slate-600 rounded-lg px-6 py-2"
        >
          🏠 タイトルへ
        </Link>
      </div>
    </main>
  );
}
