import type { DifficultyLevel, Player } from '@/types';

const BASE_POINTS: Record<DifficultyLevel, number> = {
  kids: 100,
  normal: 200,
  hard: 300,
  gachi: 500,
};

export function zoomMultiplier(zoom: number): number {
  const clamped = Math.max(1.0, Math.min(4.0, zoom));
  return 1.0 + ((clamped - 1.0) / 3.0) * 2.0;
}

export function comboBonus(combo: number): number {
  if (combo >= 5) return 150;
  if (combo >= 3) return 50;
  return 0;
}

export function calcCorrectDelta(
  difficulty: DifficultyLevel,
  zoomAtBuzz: number,
  remainingSec: number,
  combo: number,
  hintUsed: boolean
): number {
  const base = BASE_POINTS[difficulty];
  const zMult = zoomMultiplier(zoomAtBuzz);
  const buzzBonus = Math.floor(remainingSec * 10);
  const cb = comboBonus(combo);
  let total = base * zMult + buzzBonus + cb;
  if (hintUsed) total = Math.floor(total * 0.7);
  return Math.floor(total);
}

export function calcWrongDelta(): number {
  return -50;
}

export function calcTimeoutDelta(): number {
  return 0;
}

export function nextCombo(prev: number, correct: boolean): number {
  return correct ? prev + 1 : 0;
}

export function perfectBonus(player: Player, totalQuestions: number): number {
  const correctCount = player.caughtIds.length;
  return correctCount === totalQuestions ? Math.floor(player.score * 0.5) : 0;
}

export function basePointsFor(difficulty: DifficultyLevel): number {
  return BASE_POINTS[difficulty];
}
