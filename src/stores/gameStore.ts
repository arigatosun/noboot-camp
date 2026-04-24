import { create } from 'zustand';
import type {
  GamePhase,
  SessionConfig,
  Question,
  Player,
  BuzzEvent,
  PokemonMaster,
  PokemonId,
  PlayerSlot,
  DifficultyLevel,
  PoolData,
  BBox,
  Rect,
} from '@/types';
import { resolveBuzz } from '@/lib/state-machine';
import { pickRandomId } from '@/lib/random-pool';
import { calcCorrectDelta, calcWrongDelta, nextCombo as nextComboFn } from '@/lib/scoring';
import { useCollectionStore } from '@/stores/collectionStore';

export interface DifficultyProfile {
  initialZoom: number;
  choiceCount: number;
  cryPlays: number;
}

export const DIFFICULTY_PROFILES: Record<DifficultyLevel, DifficultyProfile> = {
  kids: { initialZoom: 3.0, choiceCount: 6, cryPlays: 2 },
  normal: { initialZoom: 4.0, choiceCount: 6, cryPlays: 1 },
  hard: { initialZoom: 6.0, choiceCount: 6, cryPlays: 1 },
  gachi: { initialZoom: 8.0, choiceCount: 6, cryPlays: 1 },
};

const DEFAULT_BBOX: BBox = { x: 0, y: 0, w: 475, h: 475 };

export interface GameState {
  phase: GamePhase;
  config: SessionConfig | null;
  master: PokemonMaster[];
  pools: Partial<Record<DifficultyLevel, PoolData>>;
  currentQuestion: Question | null;
  questionIndex: number;
  timerStartedAt: number | null;
  pausedAt: number | null;
  elapsedBeforePause: number;
  buzzEvents: BuzzEvent[];
  currentBuzzer: PlayerSlot | null;
  usedPokemonIds: Set<PokemonId>;
  lockedOutSlot: PlayerSlot | null;

  // actions
  startSession: (config: SessionConfig, master: PokemonMaster[], pools?: Partial<Record<DifficultyLevel, PoolData>>) => void;
  setPools: (pools: Partial<Record<DifficultyLevel, PoolData>>) => void;
  loadNextQuestion: () => void;
  updateQuestionGeometry: (bbox: BBox, cropRect: Rect) => void;
  updateQuestionChoices: (choices: string[], correctIndex: number) => void;
  startPlaying: () => void;
  buzz: (slot: PlayerSlot) => void;
  hostPause: () => void;
  hostResume: () => void;
  judge: (slot: PlayerSlot, correct: boolean) => void;
  answer: (index: number) => void;
  timeout: () => void;
  nextOrFinish: () => void;
  decrementCryPlays: () => void;
  resetAll: () => void;
}

const initialState = {
  phase: 'IDLE' as GamePhase,
  config: null,
  master: [],
  pools: {},
  currentQuestion: null,
  questionIndex: 0,
  timerStartedAt: null,
  pausedAt: null,
  elapsedBeforePause: 0,
  buzzEvents: [],
  currentBuzzer: null,
  usedPokemonIds: new Set<PokemonId>(),
  lockedOutSlot: null,
};

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function fallbackDistractors(pm: PokemonMaster, count: number, master: PokemonMaster[]): string[] {
  const need = Math.max(0, count - 1);
  const sameType = master.filter((m) =>
    m.id !== pm.id && m.types.some((t) => pm.types.includes(t))
  );
  const pool = sameType.length >= need ? sameType : master.filter((m) => m.id !== pm.id);
  const names = shuffle(pool.map((m) => m.nameJa));
  return names.slice(0, need);
}

function buildQuestionSync(
  pm: PokemonMaster,
  difficulty: DifficultyLevel,
  targetSlot: PlayerSlot,
  questionIndex: number,
  master: PokemonMaster[]
): Question {
  const profile = DIFFICULTY_PROFILES[difficulty];
  const bbox: BBox = DEFAULT_BBOX;
  const cropW = bbox.w / profile.initialZoom;
  const cropH = bbox.h / profile.initialZoom;
  const initialCropRect: Rect = {
    x: bbox.x + (bbox.w - cropW) / 2,
    y: bbox.y + (bbox.h - cropH) / 2,
    w: cropW,
    h: cropH,
  };
  const distractors = fallbackDistractors(pm, profile.choiceCount, master);
  const choices = shuffle([pm.nameJa, ...distractors]);
  const correctIndex = choices.indexOf(pm.nameJa);
  return {
    index: questionIndex,
    pokemonId: pm.id,
    targetPlayer: targetSlot,
    difficulty,
    choices,
    correctIndex,
    spriteBBox: bbox,
    initialCropRect,
    initialZoom: profile.initialZoom,
    cryPlays: profile.cryPlays,
  };
}

/**
 * ズームアニメーションの進捗から現在のズーム倍率を計算
 * - 0〜3秒：初期ズームを維持
 * - 3〜12秒：ease-out で 1.0 まで補間
 */
export function computeCurrentZoom(elapsedMs: number, q: Question): number {
  const t = elapsedMs / 1000;
  if (t < 3) return q.initialZoom;
  if (t >= 12) return 1.0;
  const p = (t - 3) / 9;
  const easeOut = 1 - Math.pow(1 - p, 2);
  return q.initialZoom - (q.initialZoom - 1.0) * easeOut;
}

function updatePlayerInConfig(
  config: SessionConfig,
  slot: PlayerSlot,
  patch: Partial<Player>
): SessionConfig {
  const players = config.players.map((p) =>
    p.slot === slot ? { ...p, ...patch } : p
  ) as [Player, Player];
  return { ...config, players };
}

export const useGameStore = create<GameState>((set, get) => ({
  ...initialState,

  startSession: (config, master, pools) => set({
    ...initialState,
    config,
    master,
    pools: pools ?? {},
  }),

  setPools: (pools) => set({ pools: { ...get().pools, ...pools } }),

  loadNextQuestion: () => {
    const { config, master, pools, usedPokemonIds, questionIndex } = get();
    if (!config) return;
    set({ phase: 'QUESTION_LOADING' });
    const targetSlot: PlayerSlot = questionIndex % 2 === 0 ? 'P1' : 'P2';
    const player = config.players.find((p) => p.slot === targetSlot)!;
    const pool = pools[player.difficulty];
    if (!pool) {
      set({ phase: 'GAME_OVER' });
      return;
    }
    const id = pickRandomId(pool, usedPokemonIds);
    if (id === null) {
      set({ phase: 'GAME_OVER' });
      return;
    }
    const pm = master.find((m) => m.id === id);
    if (!pm) {
      set({ phase: 'GAME_OVER' });
      return;
    }
    const question = buildQuestionSync(pm, player.difficulty, targetSlot, questionIndex, master);
    set({
      currentQuestion: question,
      phase: 'PLAYING',
      timerStartedAt: performance.now(),
      pausedAt: null,
      elapsedBeforePause: 0,
      buzzEvents: [],
      currentBuzzer: null,
      lockedOutSlot: null,
    });
  },

  updateQuestionGeometry: (bbox, cropRect) => {
    const q = get().currentQuestion;
    if (!q) return;
    set({ currentQuestion: { ...q, spriteBBox: bbox, initialCropRect: cropRect } });
  },

  updateQuestionChoices: (choices, correctIndex) => {
    const q = get().currentQuestion;
    if (!q) return;
    set({ currentQuestion: { ...q, choices, correctIndex } });
  },

  startPlaying: () => set({
    phase: 'PLAYING',
    timerStartedAt: performance.now(),
    elapsedBeforePause: 0,
    pausedAt: null,
  }),

  buzz: (slot) => {
    const s = get();
    if (s.phase !== 'PLAYING') return;
    if (s.lockedOutSlot === slot) return;
    if (!s.currentQuestion) return;
    const now = performance.now();
    const elapsed = s.elapsedBeforePause + (now - (s.timerStartedAt ?? now));
    const timeLimit = s.config?.timeLimitPerQuestion ?? 12;
    const remainingSec = Math.max(0, timeLimit - elapsed / 1000);
    const zoomAtBuzz = computeCurrentZoom(elapsed, s.currentQuestion);
    const ev: BuzzEvent = { slot, timestamp: now, zoomAtBuzz, remainingSec };
    const events = [...s.buzzEvents, ev];
    const winner = resolveBuzz(events);
    set({
      buzzEvents: events,
      currentBuzzer: winner,
      phase: 'JUDGING',
      pausedAt: now,
    });
  },

  hostPause: () => {
    const s = get();
    if (s.phase !== 'PLAYING') return;
    const now = performance.now();
    const elapsed = now - (s.timerStartedAt ?? now);
    set({
      phase: 'PAUSED',
      pausedAt: now,
      elapsedBeforePause: s.elapsedBeforePause + elapsed,
      timerStartedAt: null,
    });
  },

  hostResume: () => {
    const s = get();
    if (s.phase !== 'PAUSED') return;
    set({
      phase: 'PLAYING',
      timerStartedAt: performance.now(),
      pausedAt: null,
    });
  },

  judge: (slot, correct) => {
    const s = get();
    if (s.phase !== 'JUDGING') return;
    if (s.currentBuzzer !== slot) return;
    const q = s.currentQuestion;
    const cfg = s.config;
    if (!q || !cfg) return;
    const player = cfg.players.find((p) => p.slot === slot);
    const ev = s.buzzEvents[s.buzzEvents.length - 1];
    if (!player || !ev) return;

    if (correct) {
      const newCombo = nextComboFn(player.combo, true);
      const delta = calcCorrectDelta(
        player.difficulty,
        ev.zoomAtBuzz,
        ev.remainingSec,
        newCombo,
        false
      );
      const updatedConfig = updatePlayerInConfig(cfg, slot, {
        score: player.score + delta,
        combo: newCombo,
        maxCombo: Math.max(player.maxCombo, newCombo),
        caughtIds: [...player.caughtIds, q.pokemonId],
        attemptedCount: player.attemptedCount + 1,
        lastDelta: delta,
      });
      try {
        useCollectionStore.getState().addCatch(q.pokemonId, slot);
      } catch { /* ignore persistence errors in test env */ }
      set({
        config: updatedConfig,
        phase: 'REVEAL',
        usedPokemonIds: new Set([...s.usedPokemonIds, q.pokemonId]),
      });
    } else {
      const wrongDelta = calcWrongDelta();
      const updatedConfig = updatePlayerInConfig(cfg, slot, {
        score: player.score + wrongDelta,
        combo: 0,
        wrongCount: player.wrongCount + 1,
        attemptedCount: player.attemptedCount + 1,
        lastDelta: wrongDelta,
      });
      set({
        config: updatedConfig,
        phase: 'PLAYING',
        lockedOutSlot: slot,
        currentBuzzer: null,
        buzzEvents: [],
        timerStartedAt: performance.now(),
      });
    }
  },

  answer: (index: number) => {
    const s = get();
    if (s.phase !== 'JUDGING') return;
    const q = s.currentQuestion;
    const buzzer = s.currentBuzzer;
    if (!q || !buzzer) return;
    if (index < 0 || index >= q.choices.length) return;
    const correct = index === q.correctIndex;
    get().judge(buzzer, correct);
  },

  timeout: () => {
    const s = get();
    if (s.phase !== 'PLAYING') return;
    if (!s.currentQuestion) return;
    const cfg = s.config;
    let nextConfig = cfg;
    if (cfg) {
      // 両プレイヤーの timeoutCount を加算（誰も答えられなかった問題）
      const players = cfg.players.map((p) => ({
        ...p,
        timeoutCount: p.timeoutCount + 1,
        combo: 0, // タイムアップでコンボリセット（公平性）
        lastDelta: 0,
      })) as [Player, Player];
      nextConfig = { ...cfg, players };
    }
    set({
      config: nextConfig,
      phase: 'REVEAL',
      usedPokemonIds: new Set([...s.usedPokemonIds, s.currentQuestion.pokemonId]),
    });
  },

  nextOrFinish: () => {
    const s = get();
    const nextIdx = s.questionIndex + 1;
    if (nextIdx >= (s.config?.questionCount ?? 10)) {
      set({ phase: 'GAME_OVER' });
    } else {
      set({
        questionIndex: nextIdx,
        phase: 'IDLE',
        currentQuestion: null,
        buzzEvents: [],
        currentBuzzer: null,
        lockedOutSlot: null,
      });
    }
  },

  decrementCryPlays: () => {
    const q = get().currentQuestion;
    if (!q || q.cryPlays <= 0) return;
    set({ currentQuestion: { ...q, cryPlays: q.cryPlays - 1 } });
  },

  resetAll: () => set({ ...initialState, usedPokemonIds: new Set() }),
}));
