import type { PoolData, PokemonId, WeightedPoolEntry } from '@/types';

function isWeighted(pool: PoolData): pool is WeightedPoolEntry[] {
  return pool.length > 0 && typeof pool[0] === 'object' && pool[0] !== null && 'weight' in (pool[0] as object);
}

export function pickRandomId(
  pool: PoolData,
  excluded: Set<PokemonId>
): PokemonId | null {
  if (pool.length === 0) return null;

  if (!isWeighted(pool)) {
    const candidates = (pool as PokemonId[]).filter((id) => !excluded.has(id));
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  const weighted = (pool as WeightedPoolEntry[]).filter((e) => !excluded.has(e.id));
  if (weighted.length === 0) return null;
  const total = weighted.reduce((s, e) => s + e.weight, 0);
  if (total <= 0) return null;
  let r = Math.random() * total;
  for (const e of weighted) {
    r -= e.weight;
    if (r <= 0) return e.id;
  }
  return weighted[weighted.length - 1].id;
}

/**
 * プール昇格チェーン：kids → normal → hard
 * 指定プールが枯渇したら一段広いプールを試す
 */
export function pickWithFallback(
  pools: { kids: PokemonId[]; normal: PokemonId[]; hard: PokemonId[] },
  primary: 'kids' | 'normal' | 'hard',
  excluded: Set<PokemonId>
): PokemonId | null {
  const chain: Array<'kids' | 'normal' | 'hard'> =
    primary === 'kids' ? ['kids', 'normal', 'hard'] :
    primary === 'normal' ? ['normal', 'hard'] :
    ['hard'];
  for (const name of chain) {
    const id = pickRandomId(pools[name], excluded);
    if (id !== null) return id;
  }
  return null;
}
