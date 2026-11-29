# PremiumLayeredEcosystem

The four-layer "anatomy of your Agentic Team" as a real 3D scene, built from the Premium dimensional ecosystem (V2)
brief. It's a separate, reusable component: it doesn't replace or touch the existing circular homepage ecosystem.

## What makes it premium (vs the SVG mock-up)
- **Real 3D, not projected polygons.** A perspective camera, real depth and parallax: the stack turns slightly with the
  pointer and drifts slowly. A launch sequence goes from front-on to the tilted view, then separates the layers with a
  stagger.
- **Platforms are frosted lavender acrylic:** physical transmission and roughness, wide rounded corners, a polished
  bevel, saturated violet sidewalls (tinted acrylic edges glow more than its faces) and a crisp bright top rim.
- **Tiles are glossy porcelain** with a printed top face (icon badge and label, drawn sharp in the browser).
  **Growth Manager** is violet glass that glows and lights its own platform.
- **Light:** studio light panels generated in the browser give consistent top-left lighting (no HDR download). Soft
  occlusion shadows between layers get stronger as layers close, and there's a contact shadow under the stack.
- **Light beams** with travelling pulses join the layers. **Selecting a tile** lifts it and draws glowing connections,
  with pulses running to everything it uses (or, for a tool or record, everything that uses it). Unrelated tiles dim.
  The connections stay faintly visible through the glass.
- **Studio lighting:** a dark violet mode for sales presentations. Light website mode is the default.

## Use
```tsx
import { PremiumLayeredEcosystem } from './06-ecosystem'

<PremiumLayeredEcosystem />                         // light website mode
<PremiumLayeredEcosystem studio />                  // dark violet studio
<PremiumLayeredEcosystem look={{ maxGap: 3.6, elevation: 28 }} />
<PremiumLayeredEcosystem scrollLinked />           // opens as it scrolls into view, closes as it scrolls away

// follow the app's light/dark mode, and hear when the viewer flips it with the Studio lighting button
<PremiumLayeredEcosystem studio={theme === 'dark'} onStudioChange={(dark) => setTheme(dark ? 'dark' : 'light')} />
```
Needs `three`, `@react-three/fiber` and `@react-three/drei`, the same as `03-glass-3d`. The component and three.js
should be loaded lazily (`React.lazy`), as the lab does, so they're kept out of the main bundle.

### `look` settings (all optional)
| Setting | Default | What it does |
|---|---|---|
| `glassRoughness` | 0.38 | Platform frost (0 = clear acrylic) |
| `glassTint` / `edgeTint` | `#f3eeff` / `#7f56e0` | Platform body and edge colour |
| `maxGap` | 4.4 | Space between layers at 100% separation |
| `elevation` / `azimuth` / `fov` | 31° / −30° / 22° | Camera height, turn and lens |
| `drift` | 2.5° | Slow idle camera drift (0 = still) |
| `beams` / `sideLabels` / `intro` | true | Light beams, layer names beside the stack, launch sequence |

## Interactions (all from the brief)
- **Toolbar:** Exploded view, Assemble, Reset focus, Layer separation slider, Studio lighting, Pause motion.
- **Explode and assemble** stagger 70 ms per layer opening and 60 ms closing (Motion Bible A03 / A07). The launch
  sequence is the brief's optional production enhancement.
- **Open and close with scroll** (`scrollLinked`): the layers spread apart as the section scrolls into the middle of
  the screen (bottom layers first), and close again as it scrolls away, up or down (top layers first). Explode,
  Assemble or the slider take over until the section leaves the screen. It pauses while a layer is in front or a tile
  card is open. With reduced motion it's off and the stack stays open.
- **Expand a layer:** click a platform, or its button in the side panel.
  - That whole platform lifts out of the stack and quickly (0.7 s) glides to the front. It stands fully upright,
    facing you square-on, fills the view, and the rest of the stack blurs behind it.
  - In front it's made of the same real glass as the 3D tiles page (`03-glass-3d`, clear: IOR 1.52, clearcoat,
    slight chromatic aberration, the same soft light band), tinted to the brand lavender. You see the blurred stack
    through it, bent by the glass, and it follows the pointer a little so the light slides across it. Tint and
    settings are `EXPANDED_GLASS` in `PremiumLayeredEcosystem.tsx`.
  - Its tiles stay live: click one, or its chip along the bottom, to open the tile card over the expanded layer. Chips
    in the card only switch between tiles on the same layer. **Show connections** is hidden here, because the
    connection lines belong to the full stack.
  - **Back to the stack**, Esc (once the tile card is closed), a click on the blurred background, or the platform's
    side-panel button again sends it back to its slot (0.55 s).
  - It's a dialog: focus moves to Back to the stack. The stack's own canvas stops rendering while a layer is expanded.
  - The expanded view is a second, small canvas that only holds that one platform (`ExpandedPlatform`).
- **Tile focus:** click a tile, or use **All agents and tools** in the side panel.
  - The tile rises (about 7 screen units at desktop size), then flies forward out of the stack. It grows into a large
    glass card over about 0.7 s, starting exactly over the tile and tilted like its platform (`EcoFocusCard.tsx`).
  - The 3D scene behind it blurs and stops rendering until the card closes, so the blur costs nothing.
  - The card shows the tile's layer, availability, description and connections. The chips switch the card to a
    connected tile.
  - **Show connections** sends the card back into its slot and traces the tile's links in the stack.
  - **Back to the stack**, Esc, or a click on the blurred background also sends it back, but clears the selection.
  - It's a real dialog: focus moves into it and returns to where it came from.
- **Keyboard:** every action is a real button in the toolbar or side panel. The canvas is hidden from assistive
  technology because the panel carries the same information as text.
- **Phones:** the stack scales to fit, layer names beside the stack are hidden, and selection happens from the side
  panel.
- **Reduced motion** (OS setting or `reducedMotion` prop): no launch sequence, drift, pulses or parallax. Changes
  happen instantly, the focus card appears without flying, and Pause motion is disabled.

## Performance
- **On-demand rendering:** it draws continuously only while something moves (drift, pulses, a transition) and while
  it's on screen. Paused or off-screen, it stops.
- **One shared refraction pass** for all four platforms, at 75% resolution. `PerformanceMonitor` drops to 1×
  resolution on slow GPUs.
- **Sizes:** the component itself is about 37 KB (minified). three.js, fibre and drei make up the shared lazy chunk
  (about 270 KB gzipped).

## Truth and content
Every relationship and every **Available\* / Coming soon\*** label in `ecosystem-data.ts` is **illustrative**: it
follows the earlier website reference. Confirm current availability and supported integrations before publishing, and
swap in real product icons where they exist. No live data or real activity is shown.

## QA done (headless Chrome, software rendering)
- **Desktop:** light and studio modes, exploded and assembled.
- **Selection:** Sales, Job Manager and Receptionist, each showing its traced connections.
- **Tile focus:**
  - Clicking a tile in 3D opens its card: the first frame sits over the tile, and focus moves to Close.
  - The card's chips switch tiles, and Esc closes it.
  - Show connections traces the tile's links, and the studio-mode Growth Manager card renders correctly.
- **Expand a layer:** clicking the Agentic Team platform in 3D, and the Business foundation button in studio mode.
  Checked the frames while it travels and once it settles; a tile card opens over the expanded layer; Esc closes the card,
  then a second Esc returns the layer to the stack.
- **Widths:** 320, 390, 430 and 820 px with no sideways scrolling, plus reduced motion. No console errors.
- **Not yet done:** testing on a real GPU and device, and the comparison against the original video.
