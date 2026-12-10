'use client';

import { useEffect } from 'react';
import { TONE_EVENT, savedTone, type Tone } from '@/components/hero-tree/ToneToggle';

/**
 * Inner pages (no particle scene): keeps the page's light/dark tone in step with the header switch and the
 * visitor's saved choice. The colours themselves come from `.cells-plain[data-tone=…]` in cells.css.
 */
export function ToneRoot({ initial = 'dark' }: { initial?: Tone }) {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>('.cells');
    const set = (t: Tone) => { if (root) root.dataset.tone = t; };
    set(savedTone(initial));
    const on = (e: Event) => set((e as CustomEvent<Tone>).detail);
    window.addEventListener(TONE_EVENT, on);
    return () => window.removeEventListener(TONE_EVENT, on);
  }, [initial]);
  return null;
}
