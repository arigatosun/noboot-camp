'use client';

import type { Player } from '@/types';
import { ScoreFlash } from './ScoreFlash';
import clsx from 'clsx';

export function ScoreBoard({ players }: { players: [Player, Player] }) {
  return (
    <div className="grid grid-cols-2 gap-2 px-3 py-2 bg-slate-800 border-b border-slate-700">
      {players.map((p) => (
        <PlayerCard key={p.slot} player={p} />
      ))}
    </div>
  );
}

function PlayerCard({ player }: { player: Player }) {
  const color = player.color === 'blue' ? 'bg-p1' : 'bg-p2';
  return (
    <div className={clsx('rounded-lg px-3 py-1.5 shadow-md', color)}>
      <div className="flex items-baseline justify-between">
        <div className="flex items-baseline gap-2 truncate">
          <span className="text-[10px] uppercase tracking-wider opacity-75">{player.slot}</span>
          <span className="text-base font-bold truncate">{player.name}</span>
          <span className="text-[10px] opacity-75">[{player.buzzerKey}]</span>
        </div>
        {player.combo >= 3 && (
          <span className="text-[10px] bg-yellow-500/30 text-yellow-100 px-1.5 rounded">
            🔥 {player.combo}連続
          </span>
        )}
      </div>
      <div className="flex items-baseline justify-between gap-2 mt-0.5">
        <span className="text-2xl font-bold tabular-nums">{player.score}</span>
        <ScoreFlash delta={player.lastDelta} />
      </div>
      <div className="text-[10px] opacity-80 mt-0.5 flex gap-2.5">
        <span>✅{player.caughtIds.length}</span>
        <span>❌{player.wrongCount}</span>
        <span>⏰{player.timeoutCount}</span>
        {player.maxCombo >= 2 && <span>🔥MAX {player.maxCombo}</span>}
      </div>
    </div>
  );
}
