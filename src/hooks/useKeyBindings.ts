'use client';

import { useEffect } from 'react';

export interface KeyHandlers {
  onBuzzP1?: () => void;
  onBuzzP2?: () => void;
  onPause?: () => void;
  onNext?: () => void;
  /** JUDGING 中に選択肢番号キー (1〜6) で自動正誤判定 */
  onAnswerIndex?: (index: number) => void;
  onReplayCry?: () => void;
  onHint?: () => void;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return true;
  if (target.isContentEditable) return true;
  return false;
}

export function useKeyBindings(handlers: KeyHandlers, enabled = true): void {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (isEditableTarget(e.target)) return;
      const key = e.key;
      switch (key) {
        case 'q':
        case 'Q':
          handlers.onBuzzP1?.();
          break;
        case 'p':
        case 'P':
          handlers.onBuzzP2?.();
          break;
        case ' ':
          e.preventDefault();
          handlers.onPause?.();
          break;
        case 'Enter':
          handlers.onNext?.();
          break;
        case '1':
        case '2':
        case '3':
        case '4':
        case '5':
        case '6':
          e.preventDefault();
          handlers.onAnswerIndex?.(parseInt(key, 10) - 1);
          break;
        case 'r':
        case 'R':
          handlers.onReplayCry?.();
          break;
        case 'h':
        case 'H':
          handlers.onHint?.();
          break;
        default:
          break;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled, handlers]);
}
