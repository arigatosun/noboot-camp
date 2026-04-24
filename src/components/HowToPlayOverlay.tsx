'use client';

import { useEffect } from 'react';

/**
 * 操作説明モーダル。タイトル画面（手動表示）とゲーム画面（自動表示）の両方で使用。
 * - Enter / Space / クリックで閉じる
 */
export function HowToPlayOverlay({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[60] bg-black/85 backdrop-blur flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="max-w-4xl w-full bg-slate-900 border-2 border-yellow-400 rounded-xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-3xl font-black text-yellow-300 mb-4 text-center">
          🎮 あそびかた
        </h2>

        <div className="grid md:grid-cols-2 gap-4 mb-5">
          <section className="bg-p1/20 border-2 border-p1 rounded-lg p-4">
            <h3 className="text-p1 text-xl font-bold mb-2">🔵 プレイヤー1</h3>
            <p className="text-base mb-1">
              わかったら <kbd className="bg-slate-700 px-2 py-0.5 rounded">Q</kbd> を おす！
            </p>
            <p className="text-sm opacity-80">
              早押しできたら、<kbd className="bg-slate-700 px-1.5 py-0.5 rounded">1</kbd> 〜 <kbd className="bg-slate-700 px-1.5 py-0.5 rounded">6</kbd> で 答えを えらぶ！
            </p>
          </section>
          <section className="bg-p2/20 border-2 border-p2 rounded-lg p-4">
            <h3 className="text-p2 text-xl font-bold mb-2">🔴 プレイヤー2</h3>
            <p className="text-base mb-1">
              わかったら <kbd className="bg-slate-700 px-2 py-0.5 rounded">P</kbd> を おす！
            </p>
            <p className="text-sm opacity-80">
              早押しできたら、<kbd className="bg-slate-700 px-1.5 py-0.5 rounded">1</kbd> 〜 <kbd className="bg-slate-700 px-1.5 py-0.5 rounded">6</kbd> で 答えを えらぶ！
            </p>
          </section>
        </div>

        <section className="bg-host/10 border border-host rounded-lg p-4 mb-5">
          <h3 className="text-host text-lg font-bold mb-2">🎙 出題者さん</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-x-4 gap-y-1 text-sm">
            <div><kbd className="bg-slate-700 px-2 py-0.5 rounded">Space</kbd> ⏸ 停止 / ▶ 再開</div>
            <div><kbd className="bg-slate-700 px-2 py-0.5 rounded">Enter</kbd> ⏭ 次の問題へ</div>
            <div><kbd className="bg-slate-700 px-2 py-0.5 rounded">R</kbd> 🎤 鳴き声もう一度</div>
            <div>⭕❌ ボタンは 画面クリック</div>
          </div>
        </section>

        <section className="bg-slate-800 rounded-lg p-4 mb-5 text-sm">
          <h3 className="text-lg font-bold mb-2">🎯 ルール</h3>
          <ul className="space-y-1 ml-4 list-disc">
            <li>シルエットが だんだん おおきくなるので、わかったら はやく おす！</li>
            <li>はやく こたえるほど 高得点！（早押しボーナス + ズーム倍率）</li>
            <li>
              ⏱ 早押ししたら <strong className="text-yellow-300">10秒いない</strong> に
              <kbd className="bg-slate-700 px-1.5 rounded mx-0.5">1</kbd>〜
              <kbd className="bg-slate-700 px-1.5 rounded mx-0.5">6</kbd>
              で こたえてね！じかんぎれは <strong className="text-red-400">まちがい</strong> あつかいだよ
            </li>
            <li>まちがえると <strong className="text-red-400">-50ポイント</strong>、その問題は答えられない</li>
            <li>3連続正解で <strong className="text-yellow-300">+50</strong>、5連続で <strong className="text-yellow-300">+150</strong> ボーナス</li>
            <li>全問正解すれば <strong className="text-yellow-300">パーフェクトボーナス ×1.5</strong>！🎉</li>
          </ul>
        </section>

        <div className="text-center">
          <button
            type="button"
            onClick={onClose}
            data-testid="howtoplay-close"
            className="bg-yellow-500 hover:bg-yellow-400 text-slate-900 font-bold rounded-lg px-10 py-3 text-lg"
          >
            OK！ スタート （Enter）
          </button>
        </div>
      </div>
    </div>
  );
}
