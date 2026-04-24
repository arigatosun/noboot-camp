'use client';

import type { DexEntry, PokemonMaster } from '@/types';
import clsx from 'clsx';

export function PokedexPanel({
  entries,
  masterById,
}: {
  entries: DexEntry[];
  masterById: Map<number, PokemonMaster>;
}) {
  const entryById = new Map(entries.map((e) => [e.pokemonId, e]));
  const rows = [25, 1, 4, 7, 133, 39, 143, 150, 152, 155];
  return (
    <div className="bg-slate-800 rounded-xl p-4 border border-slate-700">
      <div className="text-sm mb-2 flex items-baseline justify-between">
        <span>🗒 ポケモン図鑑</span>
        <span className="text-xs opacity-75">捕獲 {entries.length}体</span>
      </div>
      <div className="grid grid-cols-5 gap-2">
        {rows.map((id) => {
          const pm = masterById.get(id);
          const entry = entryById.get(id);
          const caught = !!entry;
          const tint =
            entry?.firstCaughtBy === 'P1'
              ? 'bg-p1 text-white'
              : entry?.firstCaughtBy === 'P2'
                ? 'bg-p2 text-white'
                : 'bg-slate-900 text-slate-500';
          return (
            <div
              key={id}
              className={clsx(
                'aspect-square rounded-md flex flex-col items-center justify-center text-xs border',
                tint,
                caught
                  ? 'border-yellow-300 shadow-lg shadow-yellow-500/20 transition-transform scale-105'
                  : 'border-slate-700'
              )}
              title={pm?.nameJa ?? `#${id}`}
            >
              <span className="text-base">{caught ? '⚡' : '👤'}</span>
              <span className="leading-none">{pm?.nameJa?.slice(0, 4) ?? `#${id}`}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
