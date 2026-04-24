export type SfxName =
  | 'dex_light' | 'pause' | 'resume' | 'correct' | 'wrong'
  | 'complete' | 'buzz_p1' | 'buzz_p2' | 'countdown' | 'result';

const SFX_PATH: Record<SfxName, string> = {
  dex_light: '/sounds/sfx/dex_light.mp3',
  pause: '/sounds/sfx/pause.mp3',
  resume: '/sounds/sfx/resume.mp3',
  correct: '/sounds/sfx/correct.mp3',
  wrong: '/sounds/sfx/wrong.mp3',
  complete: '/sounds/sfx/complete.mp3',
  buzz_p1: '/sounds/sfx/buzz_p1.mp3',
  buzz_p2: '/sounds/sfx/buzz_p2.mp3',
  countdown: '/sounds/sfx/countdown.mp3',
  result: '/sounds/sfx/result.mp3',
};

const BEEP_FREQ: Record<SfxName, number> = {
  dex_light: 1320,
  pause: 660,
  resume: 990,
  correct: 880,
  wrong: 220,
  complete: 1760,
  buzz_p1: 440,
  buzz_p2: 660,
  countdown: 1000,
  result: 880,
};

export function playBeep(freq = 880, duration = 150) {
  try {
    if (typeof window === 'undefined') return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = freq;
    osc.connect(gain);
    gain.connect(ctx.destination);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration / 1000);
    osc.start();
    osc.stop(ctx.currentTime + duration / 1000);
  } catch {
    // no-op
  }
}

export function playSfx(name: SfxName): void {
  if (typeof window === 'undefined') return;
  const url = SFX_PATH[name];
  const audio = new Audio(url);
  audio.volume = 0.6;
  const onError = () => {
    playBeep(BEEP_FREQ[name], 180);
  };
  audio.addEventListener('error', onError, { once: true });
  const playPromise = audio.play();
  if (playPromise && typeof playPromise.then === 'function') {
    playPromise.catch(() => {
      playBeep(BEEP_FREQ[name], 180);
    });
  }
}
