'use client';

import { useEffect, useState } from 'react';
import './tone-toggle.css';

export type Tone = 'dark' | 'light';
export const TONE_EVENT = 'v2-tone';
const KEY = 'ia-hero-tone';

/** Read the visitor's saved choice (falls back to the page's own tone). Storage can be unavailable: never throw. */
export function savedTone(fallback: Tone): Tone {
  try { const v = localStorage.getItem(KEY); return v === 'light' || v === 'dark' ? v : fallback; } catch { return fallback; }
}

/** Point the V2 hero (and the band under it) at a tone and tell the tree scene to switch. */
export function applyTone(tone: Tone) {
  document.querySelectorAll<HTMLElement>('.v2-hero, .v2-band').forEach((el) => { el.dataset.tone = tone; });
  window.dispatchEvent(new CustomEvent<Tone>(TONE_EVENT, { detail: tone }));
}

/** Header switch between the night forest (dark) and the morning forest with the purple tree (light). */
export function ToneToggle({ initial }: { initial: Tone }) {
  const [tone, setTone] = useState<Tone>(initial);
  useEffect(() => {
    const t = savedTone(initial);
    if (t !== initial) { setTone(t); applyTone(t); }
  }, [initial]);
  const flip = () => {
    const next: Tone = tone === 'dark' ? 'light' : 'dark';
    setTone(next); applyTone(next);
    try { localStorage.setItem(KEY, next); } catch { /* private mode: the switch still works for this visit */ }
  };
  const toLight = tone === 'dark';
  return (
    <button type="button" className="v2-tone" onClick={flip} aria-pressed={tone === 'light'}
      aria-label={toLight ? 'Switch to light mode' : 'Switch to dark mode'} title={toLight ? 'Light mode' : 'Dark mode'}>
      <span className="v2-tone-track" aria-hidden="true">
        <span className="v2-tone-thumb">
          {toLight ? (
            <svg viewBox="0 0 24 24" width="14" height="14"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z" fill="currentColor" /></svg>
          ) : (
            <svg viewBox="0 0 24 24" width="14" height="14"><circle cx="12" cy="12" r="4.2" fill="currentColor" /><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3l1.7 1.7M17 17l1.7 1.7M5.3 18.7 7 17M17 7l1.7-1.7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
          )}
        </span>
      </span>
    </button>
  );
}
