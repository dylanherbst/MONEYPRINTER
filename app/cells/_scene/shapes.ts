// The cell formations the page morphs through as you scroll. Each returns local positions (x, y, z) for `n` cells;
// the scene then spins each formation around its local y axis and tilts it towards the camera.
// Sizes are authored for a phone screen: about 2 units wide and 5 tall is what fits.
import { logoMask } from './logo-mask';
import { treeMask } from './tree-mask';

export interface Formation {
  id: string;
  /** Spin around the local y axis, radians per second at speed 1. */
  spin: number;
  /** Tilt around x towards the camera, radians. */
  tilt: number;
  /** Vertical offset after tilting, so the formation sits where the copy leaves room. */
  lift: number;
  /** 0 hides the cells in this formation; they fade in as they travel to the next one. Default 1. */
  opacity?: number;
  /** Gentle side-to-side turn, radians, for flat shapes that should not spin all the way round. */
  sway?: number;
  /** Fixed random seed, so two formations can share exactly the same cell positions. */
  seed?: number;
  /** Arriving at this formation, cells travel straight without loosening first. */
  calm?: boolean;
  /** On wide screens, move this formation into the right-hand half so the copy can sit on the left. */
  side?: boolean;
  make: (n: number, rand: () => number) => Float32Array;
}

/** Small seeded generator, so a formation looks the same on every load. */
export function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TAU = Math.PI * 2;
function gauss(rand: () => number): number {
  return Math.sqrt(-2 * Math.log(rand() + 1e-9)) * Math.cos(TAU * rand());
}

/** The opening state: no cells on screen. They wait out of sight around the edges and only appear, fading in,
 * as they gather into the first column. */
const field: Formation = {
  id: 'field', spin: 0.03, tilt: 0, lift: 0, opacity: 0,
  make(n, rand) {
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const side = rand() < 0.5 ? -1 : 1;
      out[i * 3] = side * (1.8 + rand() * 1.8);
      out[i * 3 + 1] = (rand() * 2 - 1) * 3;
      out[i * 3 + 2] = -2.5 + rand() * 3.5;
    }
    return out;
  },
};

/** A tall column that pinches and swells, like a slow vortex. */
const vortex: Formation = {
  id: 'vortex', spin: 0.55, tilt: 0, lift: 0, side: true,
  make(n, rand) {
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const y = (rand() * 2 - 1) * 2.5;
      const u = y / 2.5;
      const r = (0.3 + 0.28 * u * u + 0.1 * Math.sin(y * 2.4)) * (0.72 + 0.28 * Math.sqrt(rand()));
      const a = rand() * TAU;
      out[i * 3] = Math.cos(a) * r;
      out[i * 3 + 1] = y;
      out[i * 3 + 2] = Math.sin(a) * r;
    }
    return out;
  },
};

/** A double helix: two strands and the rungs between them. */
const helix: Formation = {
  id: 'helix', spin: 0.45, tilt: 0, lift: 0, side: true,
  make(n, rand) {
    const out = new Float32Array(n * 3);
    const R = 0.5;
    const twist = 2.3;
    for (let i = 0; i < n; i++) {
      let x: number; let y: number; let z: number;
      if (rand() < 0.8) {
        y = (rand() * 2 - 1) * 2.5;
        const a = y * twist + (rand() < 0.5 ? 0 : Math.PI);
        const spread = 0.06 + 0.03 * rand();
        x = Math.cos(a) * R + gauss(rand) * spread;
        z = Math.sin(a) * R + gauss(rand) * spread;
        y += gauss(rand) * 0.03;
      } else {
        const k = Math.floor(rand() * 26);
        y = -2.5 + (k + 0.5) * (5 / 26);
        const a = y * twist;
        const s = rand() * 2 - 1;
        x = Math.cos(a) * R * s + gauss(rand) * 0.015;
        z = Math.sin(a) * R * s + gauss(rand) * 0.015;
        y += gauss(rand) * 0.015;
      }
      out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
    }
    return out;
  },
};

/** A horizon: a bright rolling ridge with a field of cells falling away in front of it. */
const horizon: Formation = {
  id: 'horizon', spin: 0, tilt: 0, lift: -0.55,
  make(n, rand) {
    const out = new Float32Array(n * 3);
    const ridge = (x: number) => 0.16 * Math.sin(x * 1.5 + 0.6) + 0.07 * Math.sin(x * 3.7);
    for (let i = 0; i < n; i++) {
      const x = (rand() * 2 - 1) * 2.4;
      let y: number; let z: number;
      if (rand() < 0.42) {
        z = -1.2 + gauss(rand) * 0.12;
        y = ridge(x) + gauss(rand) * 0.035;
      } else {
        const d = Math.pow(rand(), 1.6) * 3.6;
        z = -1.2 + d;
        y = ridge(x) * (1 - d / 3.6) - d * 0.42 + gauss(rand) * 0.04;
      }
      out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
    }
    return out;
  },
};

/** A disc around an empty centre, dense at the inner rim. */
const ring: Formation = {
  id: 'ring', spin: 0.3, tilt: 1.12, lift: 0.1,
  make(n, rand) {
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = 0.5 + 1.7 * Math.pow(rand(), 2.2);
      const a = rand() * TAU;
      const h = gauss(rand) * (0.015 + 0.03 * r);
      out[i * 3] = Math.cos(a) * r;
      out[i * 3 + 1] = h;
      out[i * 3 + 2] = Math.sin(a) * r;
    }
    return out;
  },
};

/** A spiral galaxy with a dense core: the closing state. */
const galaxy: Formation = {
  id: 'galaxy', spin: 0.22, tilt: 1.18, lift: -0.15,
  make(n, rand) {
    const out = new Float32Array(n * 3);
    const arms = 3;
    for (let i = 0; i < n; i++) {
      let x: number; let y: number; let z: number;
      if (rand() < 0.14) {
        x = gauss(rand) * 0.16; y = gauss(rand) * 0.09; z = gauss(rand) * 0.16;
      } else {
        const r = 0.12 + 1.75 * Math.pow(rand(), 1.4);
        const arm = Math.floor(rand() * arms);
        const a = arm * (TAU / arms) + r * 2.7 + gauss(rand) * (0.22 / (0.4 + r));
        x = Math.cos(a) * r + gauss(rand) * 0.04;
        z = Math.sin(a) * r + gauss(rand) * 0.04;
        y = gauss(rand) * 0.03 * (1.6 - Math.min(r, 1.5));
      }
      out[i * 3] = x; out[i * 3 + 1] = y; out[i * 3 + 2] = z;
    }
    return out;
  },
};

/** Cells of the logo mask, plus which of them lie on its outline (for a crisp silhouette). */
let logoCells: { inside: number[]; edge: number[] } | null = null;
function readLogo() {
  if (logoCells) return logoCells;
  const { width: w, height: h, bits } = logoMask;
  const bin = atob(bits);
  const at = (x: number, y: number) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return false;
    const i = y * w + x;
    return ((bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1) === 1;
  };
  const inside: number[] = [];
  const edge: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!at(x, y)) continue;
      inside.push(y * w + x);
      if (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1)) edge.push(y * w + x);
    }
  }
  logoCells = { inside, edge };
  return logoCells;
}

/** Positions on the logo, about 1.95 units tall, with a little depth so it reads as a solid ribbon. */
function logoPoints(n: number, rand: () => number, loose: number): Float32Array {
  const { inside, edge } = readLogo();
  const { width: w, height: h } = logoMask;
  const unit = 1.95 / h;
  const out = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const pool = rand() < 0.28 ? edge : inside;
    const c = pool[Math.floor(rand() * pool.length)];
    const px = (c % w) + rand();
    const py = Math.floor(c / w) + rand();
    out[i * 3] = (px - w / 2) * unit + gauss(rand) * loose;
    out[i * 3 + 1] = (h / 2 - py) * unit + gauss(rand) * loose;
    out[i * 3 + 2] = gauss(rand) * (0.05 + loose * 1.6);
  }
  return out;
}

/** The logo in cells. Formed by the time you reach the Getting paid chapter. */
const logo: Formation = {
  id: 'logo', spin: 0, sway: 0.3, tilt: 0, lift: 0.1, seed: 4242, side: true,
  make: (n, rand) => logoPoints(n, rand, 0.012),
};

/** The same cells, held still while they fuse into the solid logo (purple first, then the brand colours). */
const logoSolid: Formation = { ...logo, id: 'logo-solid', calm: true };

/** The hero tree in cells (V2 home): its silhouette, about 2.7 units tall, with a little depth. The cells are
 * revealed beneath the hero as it scrolls away, already twisting from the tree into the helix. */
const tree: Formation = {
  id: 'tree', spin: 0, sway: 0.25, tilt: 0, lift: 0.15, side: true,
  make(n, rand) {
    const { width: w, height: h, bits } = treeMask;
    const bin = atob(bits);
    const cells: number[] = [];
    for (let i = 0; i < w * h; i++) if ((bin.charCodeAt(i >> 3) >> (7 - (i & 7))) & 1) cells.push(i);
    const unit = 2.7 / h;
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const c = cells[Math.floor(rand() * cells.length)];
      const px = (c % w) + rand(), py = Math.floor(c / w) + rand();
      const canopy = py < h * 0.62 ? 1 : 0.35;
      out[i * 3] = (px - w / 2) * unit;
      out[i * 3 + 1] = (h / 2 - py) * unit;
      out[i * 3 + 2] = gauss(rand) * 0.12 * canopy;
    }
    return out;
  },
};

/** Formations not in the sequence right now, kept so they can come back: ring, galaxy. */
export const spareFormations: Formation[] = [ring, galaxy, tree];

// The cells form the logo by the end of step 3, then fuse into the solid logo through the Getting paid chapter.
export const formations: Formation[] = [field, vortex, helix, horizon, logo, logoSolid];
