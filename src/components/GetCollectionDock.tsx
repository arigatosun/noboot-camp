'use client';

import type { Player, PokemonMaster } from '@/types';
import { GetCollectionRow } from './GetCollectionRow';

export function GetCollectionDock({
  players,
  totalQuestions,
  masterById,
}: {
  players: [Player, Player];
  totalQuestions: number;
  masterById: Map<number, PokemonMaster>;
}) {
  return (
    <div className="grid grid-cols-2 gap-2 px-2 py-1.5">
      <GetCollectionRow
        player={players[0]}
        totalQuestions={totalQuestions}
        masterById={masterById}
      />
      <GetCollectionRow
        player={players[1]}
        totalQuestions={totalQuestions}
        masterById={masterById}
      />
    </div>
  );
}
