// ========== ポケモンマスタ ==========
export type PokemonId = number; // 1..1025

export type PokemonType =
  | 'normal' | 'fire' | 'water' | 'electric' | 'grass' | 'ice'
  | 'fighting' | 'poison' | 'ground' | 'flying' | 'psychic' | 'bug'
  | 'rock' | 'ghost' | 'dragon' | 'dark' | 'steel' | 'fairy';

export interface PokemonMaster {
  id: PokemonId;
  nameJa: string;
  nameEn: string;
  types: PokemonType[];
  height: number;
  weight: number;
  spriteUrl: string;
  cryUrlOgg: string;
  cryUrlMp3: string;
  generation: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  genus: string;
  flavorText: string;
}

// ========== プレイヤー・セッション ==========
export type DifficultyLevel = 'kids' | 'normal' | 'hard' | 'gachi';
export type PlayerSlot = 'P1' | 'P2';

export interface ScoreBreakdown {
  base: number;
  zoomMult: number;
  buzzBonus: number;
  comboBonus: number;
  total: number;
}

export type RevealReason = 'correct' | 'both_wrong' | 'timeout' | null;

export interface Player {
  slot: PlayerSlot;
  name: string;
  color: 'blue' | 'red';
  difficulty: DifficultyLevel;
  buzzerKey: 'Q' | 'P';
  score: number;
  combo: number;
  caughtIds: PokemonId[];
  // 統計（v5で追加）
  wrongCount: number;
  timeoutCount: number;
  maxCombo: number;
  attemptedCount: number;
  lastDelta: number;   // スコアフラッシュ表示用（直近の得点変動）
  lastBreakdown: ScoreBreakdown | null;  // v6.1: REVEAL モーダルでの内訳表示用
}

export interface HostProfile {
  name: string;
}

export type GameMode = 'vs' | 'timeattack' | 'family' | 'handicap' | 'random10' | 'pokedex';

export interface SessionConfig {
  host: HostProfile;
  players: [Player, Player];
  questionCount: number;
  timeLimitPerQuestion: number;
  mode: GameMode;
  enableTts: boolean;
  ttsRate: 0.8 | 1.0 | 1.2;
  showFurigana: boolean;
}

// ========== ゲーム進行 ==========
export type GamePhase =
  | 'IDLE'
  | 'QUESTION_LOADING'
  | 'PLAYING'
  | 'PAUSED'
  | 'JUDGING'
  | 'REVEAL'
  | 'NEXT_PROMPT'
  | 'GAME_OVER';

export interface BBox { x: number; y: number; w: number; h: number; }
export interface Rect { x: number; y: number; w: number; h: number; }

export interface Question {
  index: number;
  pokemonId: PokemonId;
  targetPlayer: PlayerSlot;
  difficulty: DifficultyLevel;
  choices: string[];
  correctIndex: number;
  spriteBBox: BBox;
  initialCropRect: Rect;
  initialZoom: number;
  cryPlays: number;
}

export interface BuzzEvent {
  slot: PlayerSlot;
  timestamp: number;
  zoomAtBuzz: number;
  remainingSec: number;
}

export interface ScoreEvent {
  slot: PlayerSlot;
  pokemonId: PokemonId;
  correct: boolean;
  basePoints: number;
  zoomMultiplier: number;
  comboBonus: number;
  totalDelta: number;
}

// ========== TTS ==========
export interface SpeakOptions {
  rate: 0.8 | 1.0 | 1.2;
  voice: 'kids' | 'adult';
}

export interface TTSAdapter {
  speak(text: string, options: SpeakOptions): Promise<void>;
  pause(): void;
  resume(): void;
  cancel(): void;
}

// ========== ランタイム状態（Zustand用） ==========
export interface GameRuntimeState {
  phase: GamePhase;
  config: SessionConfig | null;
  currentQuestion: Question | null;
  questionIndex: number;
  timerStartedAt: number | null;
  pausedAt: number | null;
  elapsedBeforePause: number;
  buzzEvents: BuzzEvent[];
  currentBuzzer: PlayerSlot | null;
  usedPokemonIds: Set<PokemonId>;
  // v6.1: スロット別にロックアウト状態を独立管理
  lockedOutP1: boolean;
  lockedOutP2: boolean;
  // v6.1: REVEAL に遷移した理由
  revealReason: RevealReason;
  // v8: JUDGING フェーズでの回答期限（performance.now() ベース）
  answerDeadline: number | null;
}

// ========== 永続化 ==========
export interface DexEntry {
  pokemonId: PokemonId;
  firstCaughtBy: PlayerSlot | null;
  firstCaughtAt: string | null;
  totalCatches: number;
}

export interface PersistedProfile {
  playerName: string;
  totalGames: number;
  winCount: number;
  dexCollection: DexEntry[];
}

// ========== プール ==========
export type WeightedPoolEntry = { id: PokemonId; weight: number };
export type PoolData = PokemonId[] | WeightedPoolEntry[];
