import type { PokemonMaster, PokemonType } from '@/types';

const TYPE_JA: Record<PokemonType, string> = {
  normal: 'ノーマル',
  fire: 'ほのお',
  water: 'みず',
  electric: 'でんき',
  grass: 'くさ',
  ice: 'こおり',
  fighting: 'かくとう',
  poison: 'どく',
  ground: 'じめん',
  flying: 'ひこう',
  psychic: 'エスパー',
  bug: 'むし',
  rock: 'いわ',
  ghost: 'ゴースト',
  dragon: 'ドラゴン',
  dark: 'あく',
  steel: 'はがね',
  fairy: 'フェアリー',
};

export function typeToJa(t: PokemonType): string {
  return TYPE_JA[t] ?? t;
}

/**
 * ポケモン図鑑説明文を解決する。
 * - flavorText が空の場合（PokeAPIにja未登録の127体）はテンプレ生成：
 *   「{名前}は、{タイプ}タイプの ポケモンです。{分類}です。」
 */
export function resolveFlavor(pokemon: PokemonMaster): string {
  if (pokemon.flavorText && pokemon.flavorText.trim()) {
    return pokemon.flavorText;
  }
  const typeJa = pokemon.types.map(typeToJa).join('・');
  const genusPart = pokemon.genus && pokemon.genus.trim() ? `${pokemon.genus}です。` : '';
  return `${pokemon.nameJa}は、${typeJa}タイプの ポケモンです。${genusPart}`;
}
