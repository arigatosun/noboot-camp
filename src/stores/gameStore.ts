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
  RevealReason,
} from '@/types';
import { resolveBuzz } from '@/lib/state-machine';
import { pickRandomId } from '@/lib/random-pool';
import { calcCorrectDelta, calcCorrectBreakdown, calcWrongDelta, nextCombo as nextComboFn } from '@/lib/scoring';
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

// v8.1: JUDGING 中に回答を完了すべき制限時間（10秒）
export const ANSWER_TIME_LIMIT_MS = 10000;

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
  lockedOutP1: boolean;       // v6.1
  lockedOutP2: boolean;       // v6.1
  revealReason: RevealReason; // v6.1
  answerDeadline: number | null; // v8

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
  lockedOutP1: false,
  lockedOutP2: false,
  revealReason: null as RevealReason,
  answerDeadline: null as number | null,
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
 * ズームアニメーションの進捗から現在のズーム倍率を計算（v6.1）
 * - 0〜12秒：鳴き声と並列で ease-out で 1.0 まで補間
 */
export function computeCurrentZoom(elapsedMs: number, q: Question): number {
  const t = elapsedMs / 1000;
  if (t >= 12) return 1.0;
  const p = t / 12;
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
      lockedOutP1: false,
      lockedOutP2: false,
      revealReason: null,
      answerDeadline: null,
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
    if (slot === 'P1' && s.lockedOutP1) return;
    if (slot === 'P2' && s.lockedOutP2) return;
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
      // v6.1: buzz 時点の経過時間を保存し、JUDGING 中はタイマー停止
      elapsedBeforePause: elapsed,
      timerStartedAt: null,
      // v8: 5秒以内に回答する期限
      answerDeadline: now + ANSWER_TIME_LIMIT_MS,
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
      const breakdown = calcCorrectBreakdown(
        player.difficulty,
        ev.zoomAtBuzz,
        ev.remainingSec,
        newCombo,
        false
      );
      const delta = breakdown.total;
      const updatedConfig = updatePlayerInConfig(cfg, slot, {
        score: player.score + delta,
        combo: newCombo,
        maxCombo: Math.max(player.maxCombo, newCombo),
        caughtIds: [...player.caughtIds, q.pokemonId],
        attemptedCount: player.attemptedCount + 1,
        lastDelta: delta,
        lastBreakdown: breakdown,
      });
      try {
        useCollectionStore.getState().addCatch(q.pokemonId, slot);
      } catch { /* ignore persistence errors in test env */ }
      set({
        config: updatedConfig,
        phase: 'REVEAL',
        revealReason: 'correct',
        usedPokemonIds: new Set([...s.usedPokemonIds, q.pokemonId]),
        answerDeadline: null,
      });
    } else {
      const wrongDelta = calcWrongDelta();
      const updatedConfig = updatePlayerInConfig(cfg, slot, {
        score: player.score + wrongDelta,
        combo: 0,
        wrongCount: player.wrongCount + 1,
        attemptedCount: player.attemptedCount + 1,
        lastDelta: wrongDelta,
        lastBreakdown: null,
      });
      // v6.1: 両者ロックアウト判定はあるが即 REVEAL しない
      // → ズーム継続、タイムアウトで両者不正解として遷移する
      const nextLockedP1 = slot === 'P1' ? true : s.lockedOutP1;
      const nextLockedP2 = slot === 'P2' ? true : s.lockedOutP2;
      set({
        config: updatedConfig,
        phase: 'PLAYING',
        lockedOutP1: nextLockedP1,
        lockedOutP2: nextLockedP2,
        currentBuzzer: null,
        buzzEvents: [],
        timerStartedAt: performance.now(),
        answerDeadline: null,
        // elapsedBeforePause は保持（②の対応）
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
        lastBreakdown: null,
      })) as [Player, Player];
      nextConfig = { ...cfg, players };
    }
    // v6.1: 両者ロックアウト済みなら「両者不正解」、そうでなければ「時間切れ」
    const reason: RevealReason =
      s.lockedOutP1 && s.lockedOutP2 ? 'both_wrong' : 'timeout';
    set({
      config: nextConfig,
      phase: 'REVEAL',
      revealReason: reason,
      usedPokemonIds: new Set([...s.usedPokemonIds, s.currentQuestion.pokemonId]),
      answerDeadline: null,
    });
  },

  nextOrFinish: () => {
    const s = get();
    const nextIdx = s.questionIndex + 1;
    if (nextIdx >= (s.config?.questionCount ?? 10)) {
      set({ phase: 'GAME_OVER', revealReason: null, answerDeadline: null });
    } else {
      set({
        questionIndex: nextIdx,
        phase: 'IDLE',
        currentQuestion: null,
        buzzEvents: [],
        currentBuzzer: null,
        lockedOutP1: false,
        lockedOutP2: false,
        revealReason: null,
        answerDeadline: null,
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
