'use client';

import { useEffect, useRef, useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useGameStore, DIFFICULTY_PROFILES } from '@/stores/gameStore';
import { useKeyBindings } from '@/hooks/useKeyBindings';
import { useRemainingTime } from '@/hooks/useZoomAnimation';
import { useAnswerTimer } from '@/hooks/useAnswerTimer';
import { useDistractorEnrichment, useExplanation } from '@/hooks/useAIEnrichment';
import { ScoreBoard } from '@/components/ScoreBoard';
import { SilhouetteCanvas } from '@/components/SilhouetteCanvas';
import { Timer } from '@/components/Timer';
import { ChoiceButtons } from '@/components/ChoiceButtons';
import { GetCollectionDock } from '@/components/GetCollectionDock';
import { HostControlPanel } from '@/components/HostControlPanel';
import { DexRevealModal } from '@/components/DexRevealModal';
import { HowToPlayOverlay } from '@/components/HowToPlayOverlay';
import { playSfx } from '@/lib/sfx';
import { getTTS } from '@/lib/tts';
import type { PokemonMaster } from '@/types';

export default function GamePage() {
  const router = useRouter();
  const phase = useGameStore((s) => s.phase);
  const config = useGameStore((s) => s.config);
  const master = useGameStore((s) => s.master);
  const currentQuestion = useGameStore((s) => s.currentQuestion);
  const currentBuzzer = useGameStore((s) => s.currentBuzzer);
  const lockedOutP1 = useGameStore((s) => s.lockedOutP1);
  const lockedOutP2 = useGameStore((s) => s.lockedOutP2);
  const revealReason = useGameStore((s) => s.revealReason);

  const {
    loadNextQuestion, buzz, hostPause, hostResume,
    judge, timeout, nextOrFinish, decrementCryPlays,
  } = useGameStore.getState();

  const cryAudioRef = useRef<HTMLAudioElement | null>(null);
  const lastCryIdRef = useRef<number | null>(null);
  const [howToOpen, setHowToOpen] = useState(true);

  // 設定未完了ならタイトルへ戻す
  useEffect(() => {
    if (!config) {
      router.replace('/');
    }
  }, [config, router]);

  // IDLE 到達で次問を自動ロード
  useEffect(() => {
    if (phase === 'IDLE' && config && !howToOpen) {
      loadNextQuestion();
    }
  }, [phase, config, loadNextQuestion, howToOpen]);

  // GAME_OVER で /result へ遷移
  useEffect(() => {
    if (phase === 'GAME_OVER') {
      router.push('/result');
    }
  }, [phase, router]);

  // 新しいポケモンに切り替わった時だけ鳴き声を再生（.ogg / -3dB）
  // v6.1: 誤答で PLAYING 再突入してもすでに再生済みなら再再生しない
  // v7: 鳴き声再生前に前問の TTS を強制停止（次問の鳴き声に被らないように）
  useEffect(() => {
    if (phase !== 'PLAYING' || !currentQuestion) return;
    if (lastCryIdRef.current === currentQuestion.pokemonId) return;
    lastCryIdRef.current = currentQuestion.pokemonId;
    // 前問の TTS が残っていれば強制停止（v7 3重防御の1つ）
    getTTS().cancel();
    // 前問の Audio が残っていれば止める
    if (cryAudioRef.current) {
      cryAudioRef.current.pause();
    }
    const a = new Audio(`/sounds/cries/${currentQuestion.pokemonId}.ogg`);
    a.volume = 0.707;
    cryAudioRef.current = a;
    a.play().catch(() => { /* placeholder / user gesture issue */ });
  }, [phase, currentQuestion]);

  // タイムアウト監視
  const remaining = useRemainingTime();
  useEffect(() => {
    if (phase === 'PLAYING' && remaining <= 0) {
      timeout();
    }
  }, [phase, remaining, timeout]);

  // v8: JUDGING の 5秒回答制限 — 時間切れで自動誤答
  const handleAnswerTimeout = useCallback(() => {
    const s = useGameStore.getState();
    if (s.phase !== 'JUDGING' || !s.currentBuzzer) return;
    playSfx('wrong');
    judge(s.currentBuzzer, false);
  }, [judge]);
  const answerRemainingMs = useAnswerTimer(handleAnswerTimeout);

  // キーバインド
  const handlers = {
    onBuzzP1: useCallback(() => {
      const s = useGameStore.getState();
      if (s.phase === 'PLAYING' && !s.lockedOutP1) {
        playSfx('buzz_p1');
        buzz('P1');
      }
    }, [buzz]),
    onBuzzP2: useCallback(() => {
      const s = useGameStore.getState();
      if (s.phase === 'PLAYING' && !s.lockedOutP2) {
        playSfx('buzz_p2');
        buzz('P2');
      }
    }, [buzz]),
    onPause: useCallback(() => {
      const s = useGameStore.getState();
      if (s.phase === 'PLAYING') {
        playSfx('pause');
        hostPause();
      } else if (s.phase === 'PAUSED') {
        playSfx('resume');
        hostResume();
      }
    }, [hostPause, hostResume]),
    onNext: useCallback(() => {
      const s = useGameStore.getState();
      if (s.phase === 'REVEAL' || s.phase === 'NEXT_PROMPT') {
        // v7: 前問の読み上げを即座に停止してから次へ（鳴き声との被り防止）
        getTTS().cancel();
        nextOrFinish();
      }
    }, [nextOrFinish]),
    onAnswerIndex: useCallback((idx: number) => {
      const s = useGameStore.getState();
      if (s.phase !== 'JUDGING') return;
      const q = s.currentQuestion;
      if (!q || idx >= q.choices.length) return;
      const correct = idx === q.correctIndex;
      if (correct) {
        playSfx('correct');
        playSfx('dex_light');
      } else {
        playSfx('wrong');
      }
      useGameStore.getState().answer(idx);
    }, []),
    onReplayCry: useCallback(() => {
      const s = useGameStore.getState();
      if (!s.currentQuestion || s.currentQuestion.cryPlays <= 0) return;
      if (cryAudioRef.current) {
        cryAudioRef.current.currentTime = 0;
        cryAudioRef.current.play().catch(() => { /* ignore */ });
      }
      decrementCryPlays();
    }, [decrementCryPlays]),
    onHint: undefined,
  };

  useKeyBindings(handlers, Boolean(config) && !howToOpen);

  const masterById = new Map<number, PokemonMaster>(master.map((m) => [m.id, m]));
  const currentPokemon = currentQuestion ? masterById.get(currentQuestion.pokemonId) : undefined;
  const choiceCount = currentQuestion
    ? DIFFICULTY_PROFILES[currentQuestion.difficulty].choiceCount
    : 6;
  useDistractorEnrichment(
    phase === 'PLAYING' ? currentPokemon : undefined,
    choiceCount
  );
  const aiExplanation = useExplanation(
    currentPokemon,
    phase === 'REVEAL' || phase === 'NEXT_PROMPT',
    'kids'
  );

  if (!config) {
    return <main className="min-h-screen flex items-center justify-center">Loading...</main>;
  }

  return (
    <main className="h-screen overflow-hidden flex flex-col">
      <ScoreBoard players={config.players} />

      <div className="flex-1 min-h-0 flex flex-col px-3 py-2 gap-2">
        <div className="flex items-center justify-between gap-3 flex-shrink-0">
          <div className="text-sm opacity-75">
            問題 {((currentQuestion?.index ?? 0) + 1)} / {config.questionCount}
          </div>
          <Timer />
          <div className="text-xs opacity-60">
            🎤 残 {currentQuestion?.cryPlays ?? 0}（R）
          </div>
        </div>

        <div className="flex-1 min-h-0 flex items-center justify-center">
          {currentQuestion && currentPokemon ? (
            <div className="h-full aspect-square max-h-full" style={{ maxWidth: '100%' }}>
              <SilhouetteCanvas
                question={currentQuestion}
                phase={phase}
                spriteUrl={currentPokemon.spriteUrl}
                pokemonIdFallbackLabel={currentPokemon.nameJa.slice(0, 3)}
              />
            </div>
          ) : (
            <div className="rounded-xl border-4 border-slate-700 bg-slate-950 flex items-center justify-center text-slate-500 h-full aspect-square">
              準備中...
            </div>
          )}
        </div>

        {/* v8.1: JUDGING 中の 10秒カウントダウン（3秒以下で赤パルス） */}
        {phase === 'JUDGING' && (
          <div
            className={
              answerRemainingMs <= 3000
                ? 'flex-shrink-0 text-center text-lg font-bold text-red-400 animate-pulse'
                : 'flex-shrink-0 text-center text-lg font-bold text-yellow-300'
            }
          >
            ⏱ 残り {(answerRemainingMs / 1000).toFixed(1)} 秒で 答えてね！
          </div>
        )}

        {currentQuestion && (
          <div className="flex-shrink-0">
            <ChoiceButtons
              choices={currentQuestion.choices}
              phase={phase}
              currentBuzzer={currentBuzzer}
              onPick={(idx) => handlers.onAnswerIndex?.(idx)}
            />
          </div>
        )}

        {phase === 'PLAYING' && (lockedOutP1 || lockedOutP2) && (
          <div className="flex-shrink-0 text-center text-xs animate-pulse">
            {lockedOutP1 && lockedOutP2 ? (
              <span className="text-orange-300">
                🔒 両者ロックアウト — 時間切れまで答えは出ません（全体像を待て！）
              </span>
            ) : (
              <span className="text-red-300">
                🔒 {lockedOutP1 ? 'P1' : 'P2'} はロックアウト — もう一方が早押しできます
              </span>
            )}
          </div>
        )}
      </div>

      <GetCollectionDock
        players={config.players}
        totalQuestions={config.questionCount}
        masterById={masterById}
      />

      <HostControlPanel
        hostName={config.host.name}
        phase={phase}
        currentBuzzer={currentBuzzer}
        onPauseResume={handlers.onPause}
        onNext={handlers.onNext}
        onManualJudge={(slot, correct) => {
          const s = useGameStore.getState();
          if (s.phase !== 'JUDGING' || s.currentBuzzer !== slot) return;
          if (correct) {
            playSfx('correct');
            playSfx('dex_light');
          } else {
            playSfx('wrong');
          }
          judge(slot, correct);
        }}
        onReplayCry={handlers.onReplayCry}
      />

      {(phase === 'REVEAL' || phase === 'NEXT_PROMPT') && currentPokemon && (
        <DexRevealModal
          pokemon={currentPokemon}
          ttsEnabled={config.enableTts}
          ttsRate={config.ttsRate}
          explanation={aiExplanation}
          revealReason={revealReason}
          winningPlayer={
            revealReason === 'correct' && currentBuzzer
              ? config.players.find((p) => p.slot === currentBuzzer) ?? null
              : null
          }
          onNext={handlers.onNext}
        />
      )}

      <HowToPlayOverlay open={howToOpen} onClose={() => setHowToOpen(false)} />
    </main>
  );
}
