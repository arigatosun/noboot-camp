import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useGameStore, computeCurrentZoom } from '../gameStore';
import { useCollectionStore } from '../collectionStore';
import type { PokemonMaster, SessionConfig, PlayerSlot } from '@/types';

function makeMaster(): PokemonMaster[] {
  return [
    {
      id: 25, nameJa: 'ピカチュウ', nameEn: 'pikachu',
      types: ['electric'], height: 4, weight: 60,
      spriteUrl: '/images/pokemon/25.png',
      cryUrlOgg: '/sounds/cries/25.ogg',
      cryUrlMp3: '/sounds/cries/25.mp3',
      generation: 1, genus: 'ねずみポケモン',
      flavorText: 'ほっぺたの電気袋から放電する。',
    },
    {
      id: 1, nameJa: 'フシギダネ', nameEn: 'bulbasaur',
      types: ['grass', 'poison'], height: 7, weight: 69,
      spriteUrl: '/images/pokemon/1.png',
      cryUrlOgg: '/sounds/cries/1.ogg',
      cryUrlMp3: '/sounds/cries/1.mp3',
      generation: 1, genus: 'たねポケモン',
      flavorText: 'うまれたときから せなかに しょくぶつのタネがあって すこしずつ おおきくそだつ。',
    },
    {
      id: 4, nameJa: 'ヒトカゲ', nameEn: 'charmander',
      types: ['fire'], height: 6, weight: 85,
      spriteUrl: '/images/pokemon/4.png',
      cryUrlOgg: '/sounds/cries/4.ogg',
      cryUrlMp3: '/sounds/cries/4.mp3',
      generation: 1, genus: 'とかげポケモン',
      flavorText: 'うまれたときから しっぽに ほのおが ともっている。',
    },
    {
      id: 7, nameJa: 'ゼニガメ', nameEn: 'squirtle',
      types: ['water'], height: 5, weight: 90,
      spriteUrl: '/images/pokemon/7.png',
      cryUrlOgg: '/sounds/cries/7.ogg',
      cryUrlMp3: '/sounds/cries/7.mp3',
      generation: 1, genus: 'かめのこポケモン',
      flavorText: 'こうらに みを まもる。',
    },
  ];
}

function makeConfig(questionCount = 10): SessionConfig {
  return {
    host: { name: 'おかあさん' },
    players: [
      { slot: 'P1', name: 'P1', color: 'blue', difficulty: 'kids', buzzerKey: 'Q', score: 0, combo: 0, caughtIds: [], wrongCount: 0, timeoutCount: 0, maxCombo: 0, attemptedCount: 0, lastDelta: 0 },
      { slot: 'P2', name: 'P2', color: 'red', difficulty: 'kids', buzzerKey: 'P', score: 0, combo: 0, caughtIds: [], wrongCount: 0, timeoutCount: 0, maxCombo: 0, attemptedCount: 0, lastDelta: 0 },
    ],
    questionCount,
    timeLimitPerQuestion: 12,
    mode: 'vs',
    enableTts: false,
    ttsRate: 1.0,
    showFurigana: true,
  };
}

describe('gameStore', () => {
  beforeEach(() => {
    useGameStore.getState().resetAll();
    useCollectionStore.getState().reset();
    localStorage.clear();
  });

  it('TC-Z-01: 正解フロー', () => {
    const master = makeMaster();
    useGameStore.getState().startSession(makeConfig(), master, { kids: [25] });
    useGameStore.getState().loadNextQuestion();
    useGameStore.getState().startPlaying();
    useGameStore.getState().buzz('P1');
    useGameStore.getState().judge('P1', true);

    const s = useGameStore.getState();
    expect(s.phase).toBe('REVEAL');
    const p1 = s.config!.players[0];
    expect(p1.score).toBeGreaterThan(0);
    expect(p1.caughtIds).toContain(25);
    expect(s.usedPokemonIds.has(25)).toBe(true);
  });

  it('TC-Z-02: 誤答フロー → PLAYINGへ戻り lockedOut、-50', () => {
    const master = makeMaster();
    useGameStore.getState().startSession(makeConfig(), master, { kids: [25] });
    useGameStore.getState().loadNextQuestion();
    useGameStore.getState().startPlaying();
    useGameStore.getState().buzz('P1');
    useGameStore.getState().judge('P1', false);

    const s = useGameStore.getState();
    expect(s.phase).toBe('PLAYING');
    expect(s.lockedOutSlot).toBe('P1');
    expect(s.currentBuzzer).toBeNull();
    expect(s.buzzEvents).toEqual([]);
    const p1 = s.config!.players[0];
    expect(p1.score).toBe(-50);
    expect(p1.combo).toBe(0);
  });

  it('TC-Z-03: ロックアウト中の buzz(P1) は無視', () => {
    const master = makeMaster();
    useGameStore.getState().startSession(makeConfig(), master, { kids: [25] });
    useGameStore.getState().loadNextQuestion();
    useGameStore.getState().startPlaying();
    useGameStore.getState().buzz('P1');
    useGameStore.getState().judge('P1', false);
    const phaseBefore = useGameStore.getState().phase;
    useGameStore.getState().buzz('P1');
    expect(useGameStore.getState().phase).toBe(phaseBefore);
  });

  it('TC-Z-04: PAUSED 中の buzz は無視（phase変化なし）', () => {
    const master = makeMaster();
    useGameStore.getState().startSession(makeConfig(), master, { kids: [25] });
    useGameStore.getState().loadNextQuestion();
    useGameStore.getState().startPlaying();
    useGameStore.getState().hostPause();
    expect(useGameStore.getState().phase).toBe('PAUSED');
    useGameStore.getState().buzz('P1');
    expect(useGameStore.getState().phase).toBe('PAUSED');
  });

  it('TC-Z-05: timeout → REVEAL、スコア変動なし、used加算', () => {
    const master = makeMaster();
    useGameStore.getState().startSession(makeConfig(), master, { kids: [25] });
    useGameStore.getState().loadNextQuestion();
    useGameStore.getState().startPlaying();
    const scoreBefore = useGameStore.getState().config!.players[0].score;
    useGameStore.getState().timeout();
    const s = useGameStore.getState();
    expect(s.phase).toBe('REVEAL');
    expect(s.config!.players[0].score).toBe(scoreBefore);
    expect(s.usedPokemonIds.has(25)).toBe(true);
  });

  it('TC-Z-06: questionCount=3 で nextOrFinish を 3回呼ぶと GAME_OVER', () => {
    useGameStore.getState().startSession(makeConfig(3), makeMaster(), { kids: [25] });
    useGameStore.getState().nextOrFinish(); // 0→1
    useGameStore.getState().nextOrFinish(); // 1→2
    useGameStore.getState().nextOrFinish(); // 2→3 → GAME_OVER
    expect(useGameStore.getState().phase).toBe('GAME_OVER');
  });

  it('TC-Z-07: pause → resume で elapsedBeforePause が正しく加算される', () => {
    const base = 10_000;
    let now = base;
    const spy = vi.spyOn(performance, 'now').mockImplementation(() => now);

    useGameStore.getState().startSession(makeConfig(), makeMaster(), { kids: [25] });
    useGameStore.getState().loadNextQuestion();
    // loadNextQuestion set timerStartedAt = performance.now() (=10000)
    now = base + 1000; // 1秒経過
    useGameStore.getState().hostPause();
    // elapsedBeforePause should be ~1000
    expect(useGameStore.getState().elapsedBeforePause).toBeGreaterThanOrEqual(950);
    expect(useGameStore.getState().elapsedBeforePause).toBeLessThanOrEqual(1050);
    now = base + 3000; // +2秒（一時停止中）
    useGameStore.getState().hostResume();
    expect(useGameStore.getState().timerStartedAt).toBe(base + 3000);
    expect(useGameStore.getState().phase).toBe('PLAYING');
    spy.mockRestore();
  });

  describe('answer(index) 自動正誤判定', () => {
    it('正解 index を渡すと judge(buzzer, true) が動く（スコア加算＋REVEAL）', () => {
      const master = makeMaster();
      useGameStore.getState().startSession(makeConfig(), master, { kids: [25] });
      useGameStore.getState().loadNextQuestion();
      useGameStore.getState().startPlaying();
      useGameStore.getState().buzz('P1');
      const q = useGameStore.getState().currentQuestion!;
      useGameStore.getState().answer(q.correctIndex);
      const s = useGameStore.getState();
      expect(s.phase).toBe('REVEAL');
      expect(s.config!.players[0].score).toBeGreaterThan(0);
      expect(s.config!.players[0].attemptedCount).toBe(1);
    });

    it('不正解 index を渡すと judge(buzzer, false) が動く（-50+ロックアウト）', () => {
      const master = makeMaster();
      useGameStore.getState().startSession(makeConfig(), master, { kids: [25] });
      useGameStore.getState().loadNextQuestion();
      useGameStore.getState().startPlaying();
      useGameStore.getState().buzz('P1');
      const q = useGameStore.getState().currentQuestion!;
      const wrongIdx = q.correctIndex === 0 ? 1 : 0;
      useGameStore.getState().answer(wrongIdx);
      const s = useGameStore.getState();
      expect(s.phase).toBe('PLAYING');
      expect(s.lockedOutSlot).toBe('P1');
      expect(s.config!.players[0].score).toBe(-50);
      expect(s.config!.players[0].wrongCount).toBe(1);
      expect(s.config!.players[0].attemptedCount).toBe(1);
    });

    it('JUDGING 以外の phase では answer が無視される', () => {
      const master = makeMaster();
      useGameStore.getState().startSession(makeConfig(), master, { kids: [25] });
      useGameStore.getState().loadNextQuestion();
      useGameStore.getState().startPlaying();
      const phaseBefore = useGameStore.getState().phase;
      useGameStore.getState().answer(0);
      expect(useGameStore.getState().phase).toBe(phaseBefore);
    });
  });

  describe('統計カウント', () => {
    it('正解時は maxCombo が更新される', () => {
      const master = makeMaster();
      useGameStore.getState().startSession(makeConfig(), master, { kids: [25] });
      useGameStore.getState().loadNextQuestion();
      useGameStore.getState().startPlaying();
      useGameStore.getState().buzz('P1');
      useGameStore.getState().judge('P1', true);
      expect(useGameStore.getState().config!.players[0].maxCombo).toBe(1);
      expect(useGameStore.getState().config!.players[0].combo).toBe(1);
    });

    it('timeout 時は両プレイヤーの timeoutCount が +1 される', () => {
      const master = makeMaster();
      useGameStore.getState().startSession(makeConfig(), master, { kids: [25] });
      useGameStore.getState().loadNextQuestion();
      useGameStore.getState().startPlaying();
      useGameStore.getState().timeout();
      const [p1, p2] = useGameStore.getState().config!.players;
      expect(p1.timeoutCount).toBe(1);
      expect(p2.timeoutCount).toBe(1);
    });
  });

  it('computeCurrentZoom: 初期3秒は initialZoom 維持、12秒後は 1.0', () => {
    const q = {
      index: 0, pokemonId: 25, targetPlayer: 'P1' as PlayerSlot, difficulty: 'kids' as const,
      choices: ['a'], correctIndex: 0,
      spriteBBox: { x: 0, y: 0, w: 100, h: 100 },
      initialCropRect: { x: 0, y: 0, w: 33, h: 33 },
      initialZoom: 3.0, cryPlays: 2,
    };
    expect(computeCurrentZoom(0, q)).toBe(3.0);
    expect(computeCurrentZoom(2000, q)).toBe(3.0);
    expect(computeCurrentZoom(12_000, q)).toBe(1.0);
    expect(computeCurrentZoom(100_000, q)).toBe(1.0);
    // 中間: t=7.5s → p=(4.5/9)=0.5, easeOut=1-0.25=0.75
    expect(computeCurrentZoom(7500, q)).toBeCloseTo(3.0 - 2.0 * 0.75, 3);
  });
});
