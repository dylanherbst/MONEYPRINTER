/**
 * Every tunable number for the V2 hero tree in one place.
 * Times are in milliseconds unless the name says seconds; sizes are CSS pixels.
 */
export const animationConfig = {
  particles: {
    desktop: 36000,
    mobile: 10000,
    lowEnd: 7000,
    /** Pixels with less alpha than this are never sampled (0–1). */
    minAlpha: 0.55,
    /** Brief: 0.5–1.5 px and 2–3 px. Raised after testing: points under ~1 px barely draw, so the dissolved
     *  tree lost its silhouette. */
    fineSize: [1.1, 2.1] as [number, number],
    glowSize: [2.4, 3.4] as [number, number],
    /** Share of particles drawn as the larger glowing kind. */
    glowShare: 0.08,
    /** Movement groups: close / moderate / far (must add to 1). */
    groups: [0.65, 0.26, 0.09] as [number, number, number],
    /** How far each group drifts, in tree heights. */
    spread: [0.003, 0.018, 0.085] as [number, number, number],
    /** Artificial depth given to the flat image, in tree heights. */
    depth: 0.09,
  },
  dissolve: {
    /** Time for the dissolve to spread across the whole tree. */
    durationMs: 800,
    /** Time for every particle to travel home and the tree to reform. */
    reconstructMs: 1400,
    /** Brush (cursor) easing per second. */
    brushRate: 16,
    /** Cursor repulsion radius and push, in tree heights. */
    repelRadius: 0.13,
    repelStrength: 0.06,
    /** Phones: how long the dissolved tree holds before reforming by itself. */
    mobileHoldMs: 2600,
  },
  ambient: {
    swayCycleS: [7, 11] as [number, number],
    /** Canopy sway, as a share of the tree width. */
    swayAmount: 0.0032,
    flowerCycleS: [6, 12] as [number, number],
    flowerGlow: 0.34,
    lightingCycleS: [10, 15] as [number, number],
    lightingAmount: 0.07,
    motes: { desktop: 140, mobile: 60 },
  },
  petals: {
    desktop: 25,
    mobile: 12,
    sizePx: [7, 13] as [number, number],
    /** Seconds for one petal to fall and fade. */
    fallS: [9, 16] as [number, number],
  },
  environment: {
    fogCycleS: [20, 40] as [number, number],
    raysCycleS: 13,
    /** Mouse parallax, in px at the edge of the screen, per layer. */
    parallax: { background: 10, fog: 18, tree: 6, foreground: 26 },
    reflection: { opacity: 0.42, length: 0.3, ripple: 0.006 },
    /** How much of the stone sits below the water, as a share of the tree's height. */
    waterline: 0.045,
  },
  quality: {
    maxDprDesktop: 2,
    maxDprMobile: 1.5,
    /** If frames take longer than this on average, the resolution drops. */
    slowFrameMs: 24,
  },
} as const;

export type AnimationConfig = typeof animationConfig;
