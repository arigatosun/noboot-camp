import type { SpeakOptions, TTSAdapter } from '@/types';

export class WebSpeechAdapter implements TTSAdapter {
  private voice: SpeechSynthesisVoice | null = null;
  private ready: Promise<boolean>;

  constructor() {
    this.ready = this.detectJapaneseVoice();
  }

  private detectJapaneseVoice(): Promise<boolean> {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || typeof window.speechSynthesis === 'undefined') {
        resolve(false);
        return;
      }
      const pick = (): boolean => {
        const voices = window.speechSynthesis.getVoices();
        this.voice =
          voices.find((v) => v.lang === 'ja-JP') ||
          voices.find((v) => v.lang.startsWith('ja')) ||
          null;
        return this.voice !== null;
      };
      if (pick()) {
        resolve(true);
        return;
      }
      window.speechSynthesis.onvoiceschanged = () => resolve(pick());
      setTimeout(() => resolve(pick()), 2000);
    });
  }

  async speak(text: string, options: SpeakOptions): Promise<void> {
    if (typeof window === 'undefined' || typeof window.speechSynthesis === 'undefined') return;
    const hasVoice = await this.ready;
    if (!hasVoice) {
      console.warn('[TTS] No Japanese voice available, skipping speech');
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    if (this.voice) utter.voice = this.voice;
    utter.lang = 'ja-JP';
    utter.rate = options.rate ?? 1.0;
    utter.pitch = options.voice === 'kids' ? 1.2 : 0.95;
    return new Promise((resolve) => {
      utter.onend = () => resolve();
      utter.onerror = () => resolve();
      window.speechSynthesis.speak(utter);
    });
  }

  pause() {
    if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.pause();
  }
  resume() {
    if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.resume();
  }
  cancel() {
    if (typeof window !== 'undefined' && window.speechSynthesis) window.speechSynthesis.cancel();
  }
}

export class NoopTTSAdapter implements TTSAdapter {
  async speak(): Promise<void> { /* no-op */ }
  pause() { /* no-op */ }
  resume() { /* no-op */ }
  cancel() { /* no-op */ }
}

let singleton: TTSAdapter | null = null;
export function getTTS(): TTSAdapter {
  if (singleton) return singleton;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    singleton = new WebSpeechAdapter();
  } else {
    singleton = new NoopTTSAdapter();
  }
  return singleton;
}
