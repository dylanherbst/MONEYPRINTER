'use client';

import { useEffect, useRef, useState } from 'react';
import { animationConfig as CFG } from './animationConfig';
import { TONE_EVENT, savedTone, type Tone } from './ToneToggle';
import './hero-tree.css';

/**
 * The V2 hero's scenery: the forest background, light rays, fog, mist and the interactive tree (WebGL, loaded lazily).
 * Everything here is decorative (aria-hidden) and sits behind the hero's own text and buttons, which stay in the DOM.
 * The original tree image shows immediately and stays if WebGL is unavailable or reduced motion is on.
 */
export function HeroTree({ tone: initialTone = 'dark' }: { tone?: Tone }) {
  // The header switch can change the tone at any time; the saved choice wins over the page default.
  const [tone, setTone] = useState<Tone>(initialTone);
  useEffect(() => {
    setTone(savedTone(initialTone));
    const on = (e: Event) => setTone((e as CustomEvent<Tone>).detail);
    window.addEventListener(TONE_EVENT, on);
    return () => window.removeEventListener(TONE_EVENT, on);
  }, [initialTone]);
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const img = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const el = root.current, cv = canvas.current, im = img.current;
    if (!el || !cv || !im) return;
    const hero = el.parentElement as HTMLElement;
    // Parallax and scroll values go on the page root, so the fixed forest backdrop can use them too.
    const page = (hero.closest('.cells') as HTMLElement | null) ?? hero;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = matchMedia('(pointer: coarse)').matches;
    const mobile = coarse || window.innerWidth < 900;
    const nav = navigator as Navigator & { deviceMemory?: number };
    const lowEnd = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 3;
    let disposed = false;
    let scene: { dispose: () => void; setParallax: (x: number, y: number) => void; setScroll: (p: number) => void } | null = null;

    // The menu turns light while it sits over the dark hero.
    const header = document.querySelector<HTMLElement>('.cells-top');
    // Scrolling past the hero dissolves the tree; the page's cells take over below it.
    const onScroll = () => {
      const r = hero.getBoundingClientRect();
      scene?.setScroll(-r.top / (r.height * 0.55));
      // 0..1 over the first 70% of a screen: the forest backdrop blurs as you scroll.
      page.style.setProperty('--bgp', Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.7))).toFixed(3));
      setTone();
    };
    const setTone = () => {
      if (!header || tone === 'light') return;
      const over = hero.getBoundingClientRect().bottom > 72;
      if (over && header.dataset.onDark !== '1') header.dataset.onDark = '1';
      else if (!over && header.dataset.onDark) delete header.dataset.onDark;
    };
    setTone();
    window.addEventListener('scroll', onScroll, { passive: true });

    // Mouse parallax: eased, written as CSS variables (no React state) and passed to the 3D camera.
    let raf = 0; const want = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
    const step = () => {
      raf = 0;
      cur.x += (want.x - cur.x) * 0.06; cur.y += (want.y - cur.y) * 0.06;
      page.style.setProperty('--px', cur.x.toFixed(4)); page.style.setProperty('--py', cur.y.toFixed(4));
      scene?.setParallax(cur.x, cur.y);
      if (Math.abs(want.x - cur.x) + Math.abs(want.y - cur.y) > 0.001) raf = requestAnimationFrame(step);
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      want.x = (e.clientX / window.innerWidth) * 2 - 1; want.y = (e.clientY / window.innerHeight) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(step);
    };
    if (!reduced && !coarse) hero.addEventListener('pointermove', onPointer);

    // Load three.js and the scene only once the tree image is ready, in the browser, after first paint.
    const start = async () => {
      if (reduced || disposed) return;
      try {
        const probe = document.createElement('canvas');
        if (!(probe.getContext('webgl2') || probe.getContext('webgl'))) return;
        if (!im.complete) await new Promise((r) => im.addEventListener('load', r, { once: true }));
        await im.decode().catch(() => {});
        const { createTreeScene } = await import('./TreeScene');
        if (disposed) return;
        scene = createTreeScene({
          canvas: cv, image: im, mobile, lowEnd, light: tone === 'light',
          onReady: () => { el.setAttribute('data-live', ''); onScroll(); },
          onFail: () => el.removeAttribute('data-live'),
        });
      } catch (err) {
        el.removeAttribute('data-live');
        console.warn('Hero tree animation unavailable; showing the still image.', err);
      }
    };
    // Start when the browser is idle, but never later than 1.2 s (the page's other animation keeps it busy).
    const idle = (window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (idle) idle(() => void start(), { timeout: 1200 }); else window.setTimeout(() => void start(), 200);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      hero.removeEventListener('pointermove', onPointer);
      if (header) delete header.dataset.onDark;
      el.removeAttribute('data-live'); // the still image covers the swap until the new scene's first frame
      scene?.dispose();
    };
  }, [tone]);

  const fog = CFG.environment.fogCycleS;
  return (
    <div className="v2-scenery" data-tone={tone} ref={root} aria-hidden="true">
      <div className="v2-bg" />
      <div className="v2-rays" style={{ ['--rays-s' as string]: `${CFG.environment.raysCycleS}s` }} />
      <div className="v2-fog v2-fog-back" style={{ ['--fog-s' as string]: `${fog[1]}s` }} />
      <div className="v2-shade" />
      <div className="v2-stage">
        <div className="v2-moon" />
        <div className="v2-glow" />
        <div className="v2-water" />
        {/* The exact supplied tree, shown until WebGL takes over (and kept if it cannot). */}
        <img ref={img} className="v2-tree-still" src={tone === 'light' ? '/v2/tree-light.webp' : '/v2/tree.webp'} alt="" width={1083} height={1442} fetchPriority="high" decoding="async" />
        <canvas ref={canvas} className="v2-tree-canvas" />
        <div className="v2-mist" />
      </div>
      <div className="v2-fog v2-fog-mid" style={{ ['--fog-s' as string]: `${(fog[0] + fog[1]) / 2}s` }} />
      <div className="v2-fog v2-fog-front" style={{ ['--fog-s' as string]: `${fog[0]}s` }} />
      <div className="v2-fade" />
    </div>
  );
}

export default HeroTree;
