'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { HowToPlayOverlay } from '@/components/HowToPlayOverlay';

export default function HomePage() {
  const router = useRouter();
  const [howToOpen, setHowToOpen] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (howToOpen) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        router.push('/setup');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [router, howToOpen]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8 text-center">
      <h1 className="text-5xl md:text-7xl font-black tracking-widest bg-gradient-to-b from-yellow-300 to-yellow-600 text-transparent bg-clip-text drop-shadow-lg">
        POKEMON
      </h1>
      <h2 className="text-3xl md:text-5xl font-bold mt-2 text-sky-300">QUIZ BATTLE</h2>
      <p className="mt-8 text-slate-400">
        部分拡大シルエット × 鳴き声の AIクイズ
      </p>
      <Link
        href="/setup"
        data-testid="press-start"
        className="mt-12 bg-yellow-500 hover:bg-yellow-400 text-slate-900 font-bold rounded-lg px-10 py-4 text-xl animate-pulse"
      >
        PRESS START ▶
      </Link>
      <button
        type="button"
        onClick={() => setHowToOpen(true)}
        className="mt-3 bg-slate-700 hover:bg-slate-600 text-white rounded-lg px-6 py-2 text-base"
      >
        📖 あそびかた
      </button>
      <p className="mt-4 text-xs text-slate-500">Enter / Space でも開始</p>

      <HowToPlayOverlay open={howToOpen} onClose={() => setHowToOpen(false)} />
    </main>
  );
}
