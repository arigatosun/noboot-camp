import type { PokemonMaster, PoolData, DifficultyLevel } from '@/types';

/**
 * Phase 4 で PokeAPI の実データに差し替わるまでのスタブ。
 * ゲームループを動かすために必要最低限の 10 体を定義。
 * 画像・鳴き声はダミーパス（404でも SilhouetteCanvas がプレースホルダー表示する）。
 */
export const PLACEHOLDER_MASTER: PokemonMaster[] = [
  {
    id: 25, nameJa: 'ピカチュウ', nameEn: 'pikachu',
    types: ['electric'], height: 4, weight: 60,
    spriteUrl: '/images/pokemon/25.png',
    cryUrlOgg: '/sounds/cries/25.ogg', cryUrlMp3: '/sounds/cries/25.mp3',
    generation: 1, genus: 'ねずみポケモン',
    flavorText: 'ほっぺたの りょうがわに ちいさい でんきぶくろを もつ。ピンチに なると ほうでん する。',
  },
  {
    id: 1, nameJa: 'フシギダネ', nameEn: 'bulbasaur',
    types: ['grass', 'poison'], height: 7, weight: 69,
    spriteUrl: '/images/pokemon/1.png',
    cryUrlOgg: '/sounds/cries/1.ogg', cryUrlMp3: '/sounds/cries/1.mp3',
    generation: 1, genus: 'たねポケモン',
    flavorText: 'うまれたときから せなかに しょくぶつの タネが あって すこしずつ おおきく そだつ。',
  },
  {
    id: 4, nameJa: 'ヒトカゲ', nameEn: 'charmander',
    types: ['fire'], height: 6, weight: 85,
    spriteUrl: '/images/pokemon/4.png',
    cryUrlOgg: '/sounds/cries/4.ogg', cryUrlMp3: '/sounds/cries/4.mp3',
    generation: 1, genus: 'とかげポケモン',
    flavorText: 'うまれたときから しっぽの さきに ほのおが ともっている。',
  },
  {
    id: 7, nameJa: 'ゼニガメ', nameEn: 'squirtle',
    types: ['water'], height: 5, weight: 90,
    spriteUrl: '/images/pokemon/7.png',
    cryUrlOgg: '/sounds/cries/7.ogg', cryUrlMp3: '/sounds/cries/7.mp3',
    generation: 1, genus: 'かめのこポケモン',
    flavorText: 'こうらに みを まもって ほうすいで あいてを こうげき する。',
  },
  {
    id: 133, nameJa: 'イーブイ', nameEn: 'eevee',
    types: ['normal'], height: 3, weight: 65,
    spriteUrl: '/images/pokemon/133.png',
    cryUrlOgg: '/sounds/cries/133.ogg', cryUrlMp3: '/sounds/cries/133.mp3',
    generation: 1, genus: 'しんかポケモン',
    flavorText: 'ふあんていな いでんしを もち さまざまな しんかの かのうせいを ひめている。',
  },
  {
    id: 39, nameJa: 'プリン', nameEn: 'jigglypuff',
    types: ['normal', 'fairy'], height: 5, weight: 55,
    spriteUrl: '/images/pokemon/39.png',
    cryUrlOgg: '/sounds/cries/39.ogg', cryUrlMp3: '/sounds/cries/39.mp3',
    generation: 1, genus: 'ふうせんポケモン',
    flavorText: 'くりくりした おおきな ひとみで みつめて あいてを ねむらせる。',
  },
  {
    id: 143, nameJa: 'カビゴン', nameEn: 'snorlax',
    types: ['normal'], height: 21, weight: 4600,
    spriteUrl: '/images/pokemon/143.png',
    cryUrlOgg: '/sounds/cries/143.ogg', cryUrlMp3: '/sounds/cries/143.mp3',
    generation: 1, genus: 'いねむりポケモン',
    flavorText: '1にちに 400キロ たべないと きが すまない。たべおわると ねむってしまう。',
  },
  {
    id: 150, nameJa: 'ミュウツー', nameEn: 'mewtwo',
    types: ['psychic'], height: 20, weight: 1220,
    spriteUrl: '/images/pokemon/150.png',
    cryUrlOgg: '/sounds/cries/150.ogg', cryUrlMp3: '/sounds/cries/150.mp3',
    generation: 1, genus: 'いでんしポケモン',
    flavorText: 'いでんしそうさで うみだされた ポケモン。もっとも きょうぼうな こころを もつ。',
  },
  {
    id: 152, nameJa: 'チコリータ', nameEn: 'chikorita',
    types: ['grass'], height: 9, weight: 64,
    spriteUrl: '/images/pokemon/152.png',
    cryUrlOgg: '/sounds/cries/152.ogg', cryUrlMp3: '/sounds/cries/152.mp3',
    generation: 2, genus: 'はっぱポケモン',
    flavorText: 'あたまに まきついた はっぱから ほのかに あまい かおりが ただよう。',
  },
  {
    id: 155, nameJa: 'ヒノアラシ', nameEn: 'cyndaquil',
    types: ['fire'], height: 5, weight: 79,
    spriteUrl: '/images/pokemon/155.png',
    cryUrlOgg: '/sounds/cries/155.ogg', cryUrlMp3: '/sounds/cries/155.mp3',
    generation: 2, genus: 'ひねずみポケモン',
    flavorText: 'せなかの ほのおは おこると はげしく もえあがり こわがると ちいさくなる。',
  },
];

export const PLACEHOLDER_POOLS: Record<DifficultyLevel, PoolData> = {
  kids: PLACEHOLDER_MASTER.map((m) => m.id),
  normal: PLACEHOLDER_MASTER.map((m) => m.id),
  hard: PLACEHOLDER_MASTER.map((m) => m.id),
  gachi: PLACEHOLDER_MASTER.map((m) => ({ id: m.id, weight: 1 })),
};

export async function loadMasterAndPools(): Promise<{
  master: PokemonMaster[];
  pools: Record<DifficultyLevel, PoolData>;
}> {
  try {
    const res = await fetch('/data/pokemon-master.json', { cache: 'force-cache' });
    if (!res.ok) throw new Error('no master');
    const master = (await res.json()) as PokemonMaster[];
    const difficulties: DifficultyLevel[] = ['kids', 'normal', 'hard', 'gachi'];
    const poolEntries = await Promise.all(
      difficulties.map(async (d) => {
        const r = await fetch(`/data/pools/${d}.json`, { cache: 'force-cache' });
        if (!r.ok) throw new Error(`no pool ${d}`);
        return [d, (await r.json()) as PoolData] as const;
      })
    );
    const pools = Object.fromEntries(poolEntries) as Record<DifficultyLevel, PoolData>;
    return { master, pools };
  } catch {
    return { master: PLACEHOLDER_MASTER, pools: PLACEHOLDER_POOLS };
  }
}
