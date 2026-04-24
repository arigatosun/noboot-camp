import type { PokemonMaster, PokemonId } from '@/types';

type MasterCache = Map<PokemonId, PokemonMaster>;
let cache: MasterCache | null = null;
let loadingPromise: Promise<MasterCache> | null = null;

/**
 * `public/data/pokemon-master.json` を1度だけfetchしてメモリキャッシュ
 * データ未生成（Phase 4前）の場合は空キャッシュを返す
 */
export async function loadMaster(): Promise<MasterCache> {
  if (cache) return cache;
  if (loadingPromise) return loadingPromise;

  loadingPromise = (async () => {
    try {
      const res = await fetch('/data/pokemon-master.json', { cache: 'force-cache' });
      if (!res.ok) {
        cache = new Map();
        return cache;
      }
      const list: PokemonMaster[] = await res.json();
      cache = new Map(list.map((p) => [p.id, p]));
      return cache;
    } catch {
      cache = new Map();
      return cache;
    }
  })();

  return loadingPromise;
}

export function getFromCache(id: PokemonId): PokemonMaster | undefined {
  return cache?.get(id);
}

export function clearCache(): void {
  cache = null;
  loadingPromise = null;
}
