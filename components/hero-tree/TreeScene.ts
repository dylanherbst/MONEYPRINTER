import * as THREE from 'three';
import { animationConfig as CFG } from './animationConfig';
import {
  MOTE_FRAG, MOTE_VERT, PARTICLE_FRAG, PARTICLE_VERT, PETAL_FRAG, PETAL_VERT, REFLECT_FRAG, SOLID_FRAG, SOLID_VERT,
} from './treeShaders';

/**
 * The hero tree as a 2.5D WebGL scene: the supplied image drawn exactly as-is, plus a particle system sampled from
 * its own visible pixels. Hovering (or tapping on phones) dissolves the tree into those particles from the pointer
 * outwards; leaving reverses it. No React state is touched per frame.
 */

// World layout (units): the tree is 2 high, centred a little above the middle; the rest of the frame holds the
// reflection below and room for drifting particles. The fallback <img> uses the same numbers (see FRAME in HeroTree).
export const FRAME = { treeH: 2, treeCY: 0.25, viewTop: 1.4, viewBottom: -1.45 };
const VIEW_H = FRAME.viewTop - FRAME.viewBottom;
const FOV = 30;

export type TreeSceneOptions = {
  canvas: HTMLCanvasElement;
  image: HTMLImageElement;
  mobile: boolean;
  lowEnd: boolean;
  /** Light tone: pink tree on a pale morning forest. Particles draw as dust instead of additive light. */
  light?: boolean;
  onReady: () => void;
  onFail: () => void;
};

export type TreeScene = { dispose: () => void; setParallax: (x: number, y: number) => void; setScroll: (p: number) => void };

let seed = 1337;
const rand = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
const between = ([a, b]: readonly [number, number]) => a + (b - a) * rand();

const PREMULT = {
  transparent: true, depthWrite: false, depthTest: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
} as const;
const ADDITIVE = {
  transparent: true, depthWrite: false, depthTest: false,
  blending: THREE.CustomBlending, blendEquation: THREE.AddEquation,
  blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
  blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
} as const;

/** Read the tree's pixels once: candidate pixels for particles, flower pixels for petals, and a hit mask. */
function sampleImage(image: HTMLImageElement, width: number) {
  const height = Math.round(width * image.naturalHeight / image.naturalWidth);
  const c = document.createElement('canvas');
  c.width = width; c.height = height;
  const g = c.getContext('2d', { willReadFrequently: true });
  if (!g) throw new Error('2D canvas unavailable');
  g.drawImage(image, 0, 0, width, height);
  const px = g.getImageData(0, 0, width, height).data;
  const minA = CFG.particles.minAlpha * 255;
  const solid: number[] = [];
  const flowers: number[] = [];
  const mask = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const a = px[i * 4 + 3];
    if (a < minA) continue;
    solid.push(i);
    const r = px[i * 4], gg = px[i * 4 + 1], b = px[i * 4 + 2];
    const y = Math.floor(i / width);
    // Blossoms: saturated with blue well above green, which covers the blue/purple and the pink tree.
    if (b > 110 && b > gg * 1.15 && Math.max(r, gg, b) - Math.min(r, gg, b) > 60 && Math.max(r, b) > 150 && y < height * 0.62) flowers.push(i);
    mask[i] = 1;
  }
  // Grow the hit mask by a few pixels so hover doesn't flicker along thin branches.
  const grown = new Uint8Array(mask);
  const R = Math.max(2, Math.round(width / 90));
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (!mask[y * width + x]) continue;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx >= 0 && yy >= 0 && xx < width && yy < height) grown[yy * width + xx] = 1;
    }
  }
  return { width, height, px, solid, flowers, mask: grown };
}

export function createTreeScene(opts: TreeSceneOptions): TreeScene {
  const { canvas, image, mobile, lowEnd, light = false } = opts;
  seed = 1337;
  const aspect = image.naturalWidth / image.naturalHeight;
  const H = FRAME.treeH, W = H * aspect, CY = FRAME.treeCY;
  const treeVec = new THREE.Vector3(W, H, CY);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: !mobile, premultipliedAlpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; // shaders write the image's own sRGB values untouched
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);
  const target = new THREE.Vector3(0, (FRAME.viewTop + FRAME.viewBottom) / 2, 0);

  const texture = new THREE.Texture(image);
  texture.colorSpace = THREE.NoColorSpace;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  texture.needsUpdate = true;

  const shared = {
    uMap: { value: texture }, uTree: { value: treeVec }, uTime: { value: 0 },
    uBrush: { value: new THREE.Vector2(0, CY) }, uAmount: { value: 0 },
    uAmbient: { value: reduced ? 0 : 1 }, uDpr: { value: 1 }, uLightTheme: { value: light ? 1 : 0 },
    uWater: { value: CFG.environment.waterline }, uScroll: { value: 0 },
  };

  // 1. The solid tree.
  const solidMat = new THREE.ShaderMaterial({
    ...PREMULT, vertexShader: SOLID_VERT, fragmentShader: SOLID_FRAG,
    uniforms: { ...shared, uSway: { value: reduced ? 0 : CFG.ambient.swayAmount }, uFlower: { value: reduced ? 0 : CFG.ambient.flowerGlow }, uLight: { value: reduced ? 0 : CFG.ambient.lightingAmount } },
  });
  const solid = new THREE.Mesh(new THREE.PlaneGeometry(W, H), solidMat);
  solid.position.y = CY; solid.renderOrder = 1;
  scene.add(solid);

  // 2. Its reflection in the water, mirrored at the bottom of the stone.
  const rc = CFG.environment.reflection;
  const reflectMat = new THREE.ShaderMaterial({
    ...PREMULT, vertexShader: SOLID_VERT, fragmentShader: REFLECT_FRAG,
    uniforms: { ...shared, uOpacity: { value: light ? rc.opacity * 0.8 : rc.opacity }, uLength: { value: rc.length }, uRipple: { value: reduced ? 0 : rc.ripple } },
  });
  const reflect = new THREE.Mesh(new THREE.PlaneGeometry(W, H * rc.length), reflectMat);
  // The mirror hangs from the waterline, a little way up the stone.
  reflect.position.y = CY - H / 2 + H * CFG.environment.waterline - (H * rc.length) / 2;
  reflect.renderOrder = 0;
  scene.add(reflect);

  // 3. Particles, one per sampled visible pixel.
  const sample = sampleImage(image, mobile ? 300 : 440);
  const count = Math.min(lowEnd ? CFG.particles.lowEnd : mobile ? CFG.particles.mobile : CFG.particles.desktop, sample.solid.length * 4);
  const homes = new Float32Array(count * 3), colors = new Float32Array(count * 3), seeds = new Float32Array(count * 4);
  const [g1, g2] = CFG.particles.groups;
  const sw = sample.width, sh = sample.height;
  const toWorld = (ix: number, iy: number) => [((ix + 0.5) / sw - 0.5) * W, CY + (0.5 - (iy + 0.5) / sh) * H] as const;
  for (let i = 0; i < count; i++) {
    const p = sample.solid[Math.floor(rand() * sample.solid.length)];
    const ix = (p % sw) + rand() - 0.5, iy = Math.floor(p / sw) + rand() - 0.5;
    const [x, y] = toWorld(ix, iy);
    const canopy = Math.min(1, Math.max(0, (y - (CY - H * 0.1)) / (H * 0.6)));
    homes[i * 3] = x; homes[i * 3 + 1] = y;
    homes[i * 3 + 2] = (rand() - 0.5) * 2 * CFG.particles.depth * H * (0.35 + 0.65 * canopy);
    colors[i * 3] = sample.px[p * 4] / 255; colors[i * 3 + 1] = sample.px[p * 4 + 1] / 255; colors[i * 3 + 2] = sample.px[p * 4 + 2] / 255;
    const s = rand();
    const spread = s < g1 ? CFG.particles.spread[0] : s < g1 + g2 ? CFG.particles.spread[1] : CFG.particles.spread[2];
    const glow = rand() < CFG.particles.glowShare;
    seeds[i * 4] = s; seeds[i * 4 + 1] = spread * (0.6 + 0.8 * rand());
    seeds[i * 4 + 2] = between(glow ? CFG.particles.glowSize : CFG.particles.fineSize);
    seeds[i * 4 + 3] = 0.55 + 0.45 * rand();
  }
  const cloud = new THREE.BufferGeometry();
  cloud.setAttribute('position', new THREE.BufferAttribute(homes, 3));
  cloud.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));
  cloud.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 4));
  const pointer = new THREE.Vector2(0, CY);
  const hover = { value: 0 };
  const particleMat = new THREE.ShaderMaterial({
    ...(light ? PREMULT : ADDITIVE), vertexShader: PARTICLE_VERT, fragmentShader: PARTICLE_FRAG,
    uniforms: { ...shared, uPointer: { value: pointer }, uHover: hover, uRepelR: { value: CFG.dissolve.repelRadius }, uRepelS: { value: CFG.dissolve.repelStrength } },
  });
  const particles = new THREE.Points(cloud, particleMat);
  particles.frustumCulled = false; particles.renderOrder = 2; particles.visible = false;
  scene.add(particles);

  // 4. Petals that detach from the flowers, and 5. motes floating round the canopy.
  const petalCount = reduced ? 0 : mobile ? CFG.petals.mobile : CFG.petals.desktop;
  const pHome = new Float32Array(petalCount * 3), pCol = new Float32Array(petalCount * 3), pSeed = new Float32Array(petalCount * 4);
  const flowerSrc = sample.flowers.length ? sample.flowers : sample.solid;
  for (let i = 0; i < petalCount; i++) {
    const p = flowerSrc[Math.floor(rand() * flowerSrc.length)];
    const [x, y] = toWorld(p % sw, Math.floor(p / sw));
    pHome.set([x, y, (rand() - 0.5) * 0.2], i * 3);
    pCol.set([sample.px[p * 4] / 255, sample.px[p * 4 + 1] / 255, sample.px[p * 4 + 2] / 255], i * 3);
    const fall = between(CFG.petals.fallS);
    pSeed.set([rand(), fall, between(CFG.petals.sizePx), rand() * fall], i * 4);
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute('position', new THREE.BufferAttribute(pHome, 3));
  petalGeo.setAttribute('aColor', new THREE.BufferAttribute(pCol, 3));
  petalGeo.setAttribute('aSeed', new THREE.BufferAttribute(pSeed, 4));
  const petalMat = new THREE.ShaderMaterial({ ...PREMULT, vertexShader: PETAL_VERT, fragmentShader: PETAL_FRAG, uniforms: { ...shared } });
  const petals = new THREE.Points(petalGeo, petalMat);
  petals.frustumCulled = false; petals.renderOrder = 4;
  scene.add(petals);

  const moteCount = reduced ? 0 : mobile ? CFG.ambient.motes.mobile : CFG.ambient.motes.desktop;
  const mHome = new Float32Array(moteCount * 3), mSeed = new Float32Array(moteCount * 4);
  for (let i = 0; i < moteCount; i++) {
    const p = sample.solid[Math.floor(rand() * sample.solid.length)];
    const [x, y] = toWorld(p % sw, Math.floor(p / sw));
    const up = y > CY - H * 0.05;
    mHome.set([x + (rand() - 0.5) * 0.35, (up ? y : CY + H * 0.2) + (rand() - 0.3) * 0.25, (rand() - 0.5) * 0.4], i * 3);
    const period = 6 + rand() * 8;
    mSeed.set([rand(), period, 1.4 + rand() * 1.8, rand() * period], i * 4);
  }
  const moteGeo = new THREE.BufferGeometry();
  moteGeo.setAttribute('position', new THREE.BufferAttribute(mHome, 3));
  moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(mSeed, 4));
  const moteMat = new THREE.ShaderMaterial({ ...(light ? PREMULT : ADDITIVE), vertexShader: MOTE_VERT, fragmentShader: MOTE_FRAG, uniforms: { ...shared } });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.frustumCulled = false; motes.renderOrder = 3;
  scene.add(motes);

  // ---- sizing --------------------------------------------------------------------------------------------------
  let maxDpr = Math.min(window.devicePixelRatio || 1, mobile ? CFG.quality.maxDprMobile : CFG.quality.maxDprDesktop);
  const parallax = new THREE.Vector2();
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setPixelRatio(maxDpr);
    renderer.setSize(w, h, false);
    shared.uDpr.value = maxDpr;
    camera.aspect = w / h;
    camera.position.z = (VIEW_H / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.updateProjectionMatrix();
    wake();
  }
  function placeCamera() {
    camera.position.x = parallax.x * 0.05;
    camera.position.y = target.y + parallax.y * 0.035;
    camera.lookAt(target.x + parallax.x * 0.012, target.y, 0);
    camera.updateMatrixWorld();
  }
  placeCamera();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  // ---- interaction -------------------------------------------------------------------------------------------------
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3();
  const aim = new THREE.Vector2(0, CY);
  let active = false, holdTimer = 0, scrollP = 0, hoverAmt = 0;
  const FULL = 1.85; // amount that carries the erosion front past the far edge of the tree
  function worldAt(clientX: number, clientY: number) {
    const r = canvas.getBoundingClientRect();
    ndc.set((clientX - r.left) / r.width * 2 - 1, 1 - (clientY - r.top) / r.height * 2);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, hit) ? hit : null;
  }
  function overTree(x: number, y: number) {
    const u = x / W + 0.5, v = (y - CY) / H + 0.5;
    if (u < 0 || u >= 1 || v < 0 || v >= 1) return false;
    return sample.mask[Math.floor((1 - v) * sh) * sw + Math.floor(u * sw)] === 1;
  }
  function engage(x: number, y: number) {
    aim.set(x, y); pointer.set(x, y);
    if (!active && shared.uAmount.value < 0.01) shared.uBrush.value.set(x, y);
    active = true; wake();
  }
  function release() { active = false; window.clearTimeout(holdTimer); wake(); }
  function onMove(e: PointerEvent) {
    if (reduced || e.pointerType === 'touch') return;
    const p = worldAt(e.clientX, e.clientY);
    if (!p) return;
    if (overTree(p.x, p.y)) engage(p.x, p.y);
    else if (active) { pointer.set(p.x, p.y); release(); }
  }
  let down: { x: number; y: number; t: number } | null = null;
  function onDown(e: PointerEvent) { if (e.pointerType === 'touch') down = { x: e.clientX, y: e.clientY, t: performance.now() }; }
  function onUp(e: PointerEvent) {
    if (reduced || e.pointerType !== 'touch' || !down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y), quick = performance.now() - down.t < 450;
    down = null;
    if (moved > 12 || !quick) return; // a scroll, not a tap: leave it to the page
    const p = worldAt(e.clientX, e.clientY);
    if (!p || !overTree(p.x, p.y)) return;
    if (active) { release(); return; } // second tap reverses
    engage(p.x, p.y);
    holdTimer = window.setTimeout(release, CFG.dissolve.mobileHoldMs + CFG.dissolve.durationMs);
  }
  canvas.addEventListener('pointermove', onMove);
  // Touch screens fire pointerleave right after every tap: only a mouse leaving the tree should reform it.
  const onLeave = (e: PointerEvent) => { if (e.pointerType !== 'touch') release(); };
  canvas.addEventListener('pointerleave', onLeave);
  canvas.addEventListener('pointercancel', () => { down = null; });
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointerup', onUp);
  window.addEventListener('blur', release);

  // ---- frame loop -----------------------------------------------------------------------------------------------
  let raf = 0, prev = 0, visible = true, alive = true, ready = false;
  let slow = 0, frames = 0;
  const upRate = 3 / (CFG.dissolve.durationMs / 1000), downRate = 3 / (CFG.dissolve.reconstructMs / 1000);
  function wake() { if (!raf && alive && visible && !document.hidden) raf = requestAnimationFrame(frame); }
  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - prev) / 1000 || 0.016); prev = now;
    shared.uTime.value += dt;
    // The erosion front sweeps at a steady pace: across the whole tree in 0.8 s, back home in 1.4 s.
    const goal = active ? FULL : 0;
    const a = hoverAmt;
    const speed = FULL * (goal > a ? upRate : downRate) / 3;
    hoverAmt = goal > a ? Math.min(goal, a + speed * dt) : Math.max(goal, a - speed * dt);
    // Scrolling away from the hero dissolves the tree too (from the trunk outwards); hover adds to it.
    shared.uAmount.value = Math.max(hoverAmt, scrollP * FULL);
    if (scrollP > 0 && !active) aim.set(0, CY - H * 0.05);
    shared.uScroll.value = scrollP;
    shared.uBrush.value.lerp(aim, 1 - Math.exp(-CFG.dissolve.brushRate * dt));
    hover.value += ((active ? 1 : 0) - hover.value) * (1 - Math.exp(-6 * dt));
    particles.visible = shared.uAmount.value > 0;
    placeCamera();
    renderer.render(scene, camera);
    if (!ready) { ready = true; opts.onReady(); }
    // Adaptive quality: if frames run slow for a couple of seconds, drop the resolution once.
    frames++; slow += dt * 1000 > CFG.quality.slowFrameMs ? 1 : 0;
    if (frames >= 120) { if (slow > 70 && maxDpr > 1) { maxDpr = 1; resize(); } frames = 0; slow = 0; }
    // Idle animation runs continuously while on screen; with reduced motion it renders only on change.
    if (!reduced || active || hoverAmt > 0) wake();
  }
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) { prev = performance.now(); wake(); } }, { threshold: 0 });
  io.observe(canvas);
  const onVis = () => { if (document.hidden) release(); else { prev = performance.now(); wake(); } };
  document.addEventListener('visibilitychange', onVis);
  const onLost = (e: Event) => { e.preventDefault(); alive = false; cancelAnimationFrame(raf); raf = 0; opts.onFail(); };
  canvas.addEventListener('webglcontextlost', onLost);
  resize();

  return {
    setParallax(x: number, y: number) { parallax.set(x, y); wake(); },
    setScroll(p: number) { const v = reduced ? 0 : Math.min(1, Math.max(0, p)); if (v !== scrollP) { scrollP = v; wake(); } },
    dispose() {
      alive = false; cancelAnimationFrame(raf); window.clearTimeout(holdTimer);
      ro.disconnect(); io.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      window.removeEventListener('blur', release);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('webglcontextlost', onLost);
      for (const o of [solid, reflect, particles, petals, motes]) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); }
      texture.dispose(); renderer.dispose();
    },
  };
}
