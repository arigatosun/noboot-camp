'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useGameStore } from '@/stores/gameStore';
import { loadMasterAndPools } from '@/lib/placeholder-data';
import { getTTS } from '@/lib/tts';
import type { DifficultyLevel, SessionConfig } from '@/types';

const DIFFICULTIES: { value: DifficultyLevel; label: string; desc: string }[] = [
  { value: 'kids', label: '★ キッズ', desc: '有名ポケモン150体・シルエット控えめ・鳴き声2回' },
  { value: 'normal', label: '★★ ふつう', desc: '第1〜5世代649体・標準' },
  { value: 'hard', label: '★★★ むずかしい', desc: '全1025体・ズーム強め' },
  { value: 'gachi', label: '★★★★ ガチ', desc: '全1025体＋マイナー優先・鳴き声加工' },
];

export default function SetupPage() {
  const router = useRouter();
  const startSession = useGameStore((s) => s.startSession);

  const [hostName, setHostName] = useState('おかあさん');
  const [p1Name, setP1Name] = useState('プレイヤー1');
  const [p2Name, setP2Name] = useState('プレイヤー2');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('normal');
  const [questionCount, setQuestionCount] = useState(5);
  const [enableTts, setEnableTts] = useState(true);
  const [loading, setLoading] = useState(false);
  const [dataStatus, setDataStatus] = useState<string>('');
  const [ttsStatus, setTtsStatus] = useState<string>('');

  const handleTtsTest = async () => {
    setTtsStatus('再生中...');
    try {
      const tts = getTTS();
      await tts.speak('テスト音声です。きこえたら OK です。', { rate: 1.0, voice: 'kids' });
      setTtsStatus('✅ 読み上げ完了（聞こえなければ Windows の日本語音声が未インストールかも）');
    } catch {
      setTtsStatus('❌ 音声未検出。字幕表示のみでゲームは進行できます');
    }
  };

  const handleStart = async () => {
    setLoading(true);
    setDataStatus('データ読み込み中...');
    const { master, pools } = await loadMasterAndPools();
    setDataStatus(master.length < 50 ? `プレースホルダー ${master.length}体で起動` : `実データ ${master.length}体で起動`);
    const config: SessionConfig = {
      host: { name: hostName },
      players: [
        { slot: 'P1', name: p1Name, color: 'blue', difficulty, buzzerKey: 'Q', score: 0, combo: 0, caughtIds: [], wrongCount: 0, timeoutCount: 0, maxCombo: 0, attemptedCount: 0, lastDelta: 0, lastBreakdown: null },
        { slot: 'P2', name: p2Name, color: 'red', difficulty, buzzerKey: 'P', score: 0, combo: 0, caughtIds: [], wrongCount: 0, timeoutCount: 0, maxCombo: 0, attemptedCount: 0, lastDelta: 0, lastBreakdown: null },
      ],
      questionCount,
      timeLimitPerQuestion: 12,
      mode: 'vs',
      enableTts,
      ttsRate: 1.0,
      showFurigana: true,
    };
    startSession(config, master, pools);
    router.push('/game');
  };

  return (
    <main className="min-h-screen p-6 max-w-3xl mx-auto">
      <h1 className="text-3xl font-bold mb-6 text-sky-300">👥 プレイヤー設定</h1>

      <section className="bg-slate-800 rounded-lg p-5 mb-4">
        <h2 className="text-host text-lg mb-3">🎙 出題者</h2>
        <label className="block">
          <span className="text-xs opacity-75">ホスト名</span>
          <input
            type="text"
            value={hostName}
            onChange={(e) => setHostName(e.target.value)}
            className="w-full mt-1 bg-slate-900 rounded px-3 py-2 border border-slate-700"
          />
        </label>
      </section>

      <div className="grid md:grid-cols-2 gap-4 mb-4">
        <section className="bg-slate-800 rounded-lg p-5">
          <h2 className="text-p1 text-lg mb-3">🔵 P1 — Q キー</h2>
          <input
            type="text"
            value={p1Name}
            onChange={(e) => setP1Name(e.target.value)}
            className="w-full bg-slate-900 rounded px-3 py-2 border border-slate-700"
          />
        </section>
        <section className="bg-slate-800 rounded-lg p-5">
          <h2 className="text-p2 text-lg mb-3">🔴 P2 — P キー</h2>
          <input
            type="text"
            value={p2Name}
            onChange={(e) => setP2Name(e.target.value)}
            className="w-full bg-slate-900 rounded px-3 py-2 border border-slate-700"
          />
        </section>
      </div>

      <section className="bg-slate-800 rounded-lg p-5 mb-4">
        <h2 className="text-lg mb-3">🎯 難易度（両プレイヤー共通）</h2>
        <div className="grid sm:grid-cols-2 gap-2">
          {DIFFICULTIES.map((d) => {
            const selected = difficulty === d.value;
            return (
              <button
                key={d.value}
                type="button"
                onClick={() => setDifficulty(d.value)}
                className={`text-left rounded-lg p-3 border-2 transition ${
                  selected
                    ? 'bg-sky-600/30 border-sky-400 shadow-lg'
                    : 'bg-slate-900 border-slate-700 hover:border-slate-500'
                }`}
              >
                <div className="font-bold">{d.label}</div>
                <div className="text-xs opacity-75 mt-1">{d.desc}</div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="bg-slate-800 rounded-lg p-5 mb-6">
        <h2 className="text-lg mb-3">⚙️ ゲーム設定</h2>
        <label className="block mb-3">
          <span className="text-xs opacity-75">問題数</span>
          <select
            value={questionCount}
            onChange={(e) => setQuestionCount(Number(e.target.value))}
            className="w-full mt-1 bg-slate-900 rounded px-3 py-2 border border-slate-700"
          >
            {[3, 5, 10, 15, 20].map((n) => (
              <option key={n} value={n}>{n}問</option>
            ))}
          </select>
        </label>
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={enableTts} onChange={(e) => setEnableTts(e.target.checked)} />
            <span className="text-sm">🔊 図鑑説明の音声読み上げ（TTS）</span>
          </label>
          <button
            type="button"
            onClick={handleTtsTest}
            className="text-xs bg-slate-700 hover:bg-slate-600 rounded px-3 py-1"
          >
            🔊 テスト再生
          </button>
        </div>
        {ttsStatus && <p className="text-xs mt-2 opacity-80">{ttsStatus}</p>}
      </section>

      <div className="flex items-center gap-3">
        <button
          type="button"
          disabled={loading}
          onClick={handleStart}
          data-testid="start-game"
          className="bg-yellow-500 hover:bg-yellow-400 disabled:opacity-50 text-slate-900 font-bold rounded-lg px-8 py-3 text-lg"
        >
          {loading ? '準備中...' : '▶ ゲーム開始'}
        </button>
        {dataStatus && <span className="text-xs opacity-75">{dataStatus}</span>}
      </div>
    </main>
  );
}
