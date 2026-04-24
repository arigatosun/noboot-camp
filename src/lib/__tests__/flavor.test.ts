import { describe, it, expect } from 'vitest';
import { resolveFlavor, typeToJa } from '../flavor';
import type { PokemonMaster } from '@/types';

function makePM(overrides: Partial<PokemonMaster> = {}): PokemonMaster {
  return {
    id: 25,
    nameJa: 'ピカチュウ',
    nameEn: 'pikachu',
    types: ['electric'],
    height: 4,
    weight: 60,
    spriteUrl: '/images/pokemon/25.png',
    cryUrlOgg: '/sounds/cries/25.ogg',
    cryUrlMp3: '/sounds/cries/25.mp3',
    generation: 1,
    genus: 'ねずみポケモン',
    flavorText: 'ほっぺたの りょうがわに ちいさい でんきぶくろを もつ。',
    ...overrides,
  };
}

describe('flavor.ts', () => {
  describe('typeToJa', () => {
    it('英語タイプ名を日本語に変換する', () => {
      expect(typeToJa('electric')).toBe('でんき');
      expect(typeToJa('fire')).toBe('ほのお');
      expect(typeToJa('grass')).toBe('くさ');
      expect(typeToJa('fairy')).toBe('フェアリー');
    });
  });

  describe('resolveFlavor', () => {
    it('既存の flavorText がある場合はそのまま返す', () => {
      const pm = makePM();
      expect(resolveFlavor(pm)).toBe('ほっぺたの りょうがわに ちいさい でんきぶくろを もつ。');
    });

    it('flavorText が空文字の場合はテンプレで生成する（単一タイプ）', () => {
      const pm = makePM({
        nameJa: 'ニャオハ',
        types: ['grass'],
        genus: 'くさねこポケモン',
        flavorText: '',
      });
      expect(resolveFlavor(pm)).toBe('ニャオハは、くさタイプの ポケモンです。くさねこポケモンです。');
    });

    it('flavorText が空白のみの場合も、タイプが複数なら「・」で連結してテンプレで生成', () => {
      const pm = makePM({
        nameJa: 'ラブトロス',
        types: ['fairy', 'flying'],
        genus: '',
        flavorText: '   ',
      });
      expect(resolveFlavor(pm)).toBe('ラブトロスは、フェアリー・ひこうタイプの ポケモンです。');
    });
  });
});
