// PremiumLayeredEcosystem: the four-layer "anatomy of your Agentic Team" as a real 3D scene (three.js / R3F).
// Frosted lavender acrylic platforms, porcelain tiles, a violet glass hero tile, light beams between layers, soft
// occlusion shadows, studio lighting from light panels (no HDR download). Explode / assemble with a stagger, layer
// isolation, tile selection with traced connections (both ways), an optional launch sequence, keyboard access through
// the side panel, reduced-motion support, and rendering that stops when nothing moves or it's off-screen.
// All relationships and availability labels are ILLUSTRATIVE: confirm before publishing.
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, MeshTransmissionMaterial, PerformanceMonitor, useFBO } from '@react-three/drei'
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import * as THREE from 'three'
import { ALL_TILES, LAYERS, LINKS, related } from './ecosystem-data'
import type { EcoTile } from './ecosystem-data'
import { LIGHT, STUDIO, layerTexture, radialTexture, softRectTexture, tileTexture, whenFontsReady } from './ecosystem-textures'
import { EcoFocusCard } from './EcoFocusCard'
import type { ScreenRect } from './EcoFocusCard'
import './ecosystem.css'

/* ------------------------------------------------------------------ settings */
export interface EcosystemLook {
  /** Platform frost: 0 clear acrylic … 1 fully frosted. */
  glassRoughness: number
  /** Platform body tint. */
  glassTint: string
  /** Edge colour seen through the thickness of the acrylic. */
  edgeTint: string
  /** World units between layers at 100% separation. */
  maxGap: number
  /** Camera height angle in degrees (0 = front-on). */
  elevation: number
  /** Camera turn in degrees (negative = from the left). */
  azimuth: number
  fov: number
  /** Idle camera drift amplitude in degrees (0 = still). */
  drift: number
  beams: boolean
  sideLabels: boolean
  /** Play the launch sequence (front-on → tilt → staggered separation) when first on screen. */
  intro: boolean
  /** If set, size the stack to fill this share of the canvas width (e.g. 0.85); the host sets the canvas height. */
  fitWidth?: number
}

export const DEFAULT_LOOK: EcosystemLook = {
  glassRoughness: 0.38,
  glassTint: '#f3eeff',
  edgeTint: '#7f56e0',
  maxGap: 4.4,
  elevation: 31,
  azimuth: -30,
  fov: 22,
  drift: 2.5,
  beams: true,
  sideLabels: true,
  intro: true,
}

export interface PremiumLayeredEcosystemProps {
  look?: Partial<EcosystemLook>
  /** Start in the dark violet studio background (sales presentations). Default: light website mode. */
  studio?: boolean
  /** Called when the viewer switches Studio lighting with the component's own button (keeps an app's dark mode in step). */
  onStudioChange?: (studio: boolean) => void
  /** Force reduced motion (otherwise follows the OS setting). */
  reducedMotion?: boolean
  /** Bump to replay the launch sequence. */
  introKey?: number
  /**
   * Open and close with the page scroll: the layers spread apart as the section scrolls into the middle of the screen
   * and close again as it scrolls away (up or down). Explode, Assemble or the slider take over until the section
   * leaves the screen. Off with reduced motion (the stack stays open).
   */
  scrollLinked?: boolean
  /** Tiles only: no toolbar, frame, background, side labels or captions. The text panel stays available to keyboard
   *  and screen-reader users and appears when it receives focus. */
  bare?: boolean
  className?: string
  style?: CSSProperties
}

/* ------------------------------------------------------------------ geometry */
const SLAB = { w: 10.4, d: 4.9, h: 0.34, r: 0.55 }
const TILE_H = 0.2
const TILE_D = 1.18
const USABLE_W = SLAB.w - 1.0
const ROW_Z = (z: number) => z * 1.3 + 0.3 // tile rows sit forward of the printed layer name, 0.12 apart
const LAYER_LABEL_Z = -SLAB.d / 2 + 0.52
const SELECT_LIFT = 0.26 // ≈ 7 screen units at desktop size
const HOVER_LIFT = 0.07

/** A flat slab with wide rounded corners (seen from above) and a small polished bevel on every edge, like cut
 *  acrylic. Centred on the origin, `h` tall. (drei's RoundedBox can't do this: its corner radius is capped by height.) */
const geoCache = new Map<string, THREE.BufferGeometry>()
function slabGeometry(w: number, d: number, h: number, r: number, bevel: number) {
  const key = [w, d, h, r, bevel].map((n) => n.toFixed(3)).join('|')
  const hit = geoCache.get(key)
  if (hit) return hit
  const iw = w - bevel * 2
  const id = d - bevel * 2
  const ir = Math.max(0.01, r - bevel)
  const s = new THREE.Shape()
  s.moveTo(-iw / 2 + ir, -id / 2)
  s.lineTo(iw / 2 - ir, -id / 2)
  s.absarc(iw / 2 - ir, -id / 2 + ir, ir, -Math.PI / 2, 0, false)
  s.lineTo(iw / 2, id / 2 - ir)
  s.absarc(iw / 2 - ir, id / 2 - ir, ir, 0, Math.PI / 2, false)
  s.lineTo(-iw / 2 + ir, id / 2)
  s.absarc(-iw / 2 + ir, id / 2 - ir, ir, Math.PI / 2, Math.PI, false)
  s.lineTo(-iw / 2, -id / 2 + ir)
  s.absarc(-iw / 2 + ir, -id / 2 + ir, ir, Math.PI, Math.PI * 1.5, false)
  const g = new THREE.ExtrudeGeometry(s, {
    depth: Math.max(0.001, h - bevel * 2), bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: 5, curveSegments: 14,
  })
  g.translate(0, 0, -(h - bevel * 2) / 2)
  g.rotateX(-Math.PI / 2) // extrusion (z) becomes height (y); shape y becomes depth (−z)
  g.computeVertexNormals()
  geoCache.set(key, g)
  return g
}

/* ------------------------------------------------------------------ shared animated state */
interface Anim {
  sep: number[] // current separation 0..1 per layer
  dim: number[] // layer dimming 0..1
  away: number[] // isolation push-away per layer
  tileLift: Map<string, number>
  tileDim: Map<string, number>
  elev: number
  azim: number
  introT: number // 0 → 1 camera from front-on to tilted
  time: number
  moving: boolean
}

function layerY(a: Anim, i: number, gap: number) {
  // Layer 0 sits at y=0. Each separated layer adds `gap * sep`; compressed layers rest on each other.
  let y = 0
  // Closed, each platform rests just above the tiles of the one below (tiles never cut into glass).
  for (let k = 1; k <= i; k++) y += SLAB.h + TILE_H + 0.05 + gap * a.sep[k] + a.away[k]
  return y
}

/* ------------------------------------------------------------------ materials */
function useMaterials(studio: boolean, look: EcosystemLook) {
  const glass = useMemo(() => new THREE.MeshPhysicalMaterial({
    transmission: 1, thickness: 0.45, ior: 1.42, roughness: 0.38, metalness: 0,
    clearcoat: 1, clearcoatRoughness: 0.12, specularIntensity: 1, envMapIntensity: 1.25,
    attenuationDistance: 0.9,
  }), [])
  const porcelain = useMemo(() => new THREE.MeshPhysicalMaterial({
    roughness: 0.36, clearcoat: 0.9, clearcoatRoughness: 0.22, sheen: 0.4, sheenRoughness: 0.6, envMapIntensity: 1.1,
  }), [])
  const hero = useMemo(() => new THREE.MeshPhysicalMaterial({
    color: '#5a2fd6', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, metalness: 0.05,
    emissive: '#3c17a8', emissiveIntensity: 0.55, envMapIntensity: 1.4, iridescence: 0.25, iridescenceIOR: 1.3,
  }), [])
  // Sidewalls: saturated, slightly translucent violet acrylic (edges of tinted acrylic glow more than the faces).
  const glassSide = useMemo(() => new THREE.MeshPhysicalMaterial({
    transmission: 0.55, thickness: 0.3, ior: 1.45, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08,
    envMapIntensity: 1.3, attenuationDistance: 0.35,
  }), [])
  const tileSide = useMemo(() => new THREE.MeshPhysicalMaterial({ roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, envMapIntensity: 1.1 }), [])
  useEffect(() => {
    glassSide.color.set(studio ? '#6b47d6' : '#9673ee')
    glassSide.attenuationColor.set(studio ? '#3a1f9a' : look.edgeTint)
    tileSide.color.set(studio ? '#3a2d66' : '#e7dcff')
  }, [glassSide, tileSide, studio, look.edgeTint])
  useEffect(() => {
    glass.roughness = look.glassRoughness
    glass.color.set(studio ? '#9a88dc' : look.glassTint)
    glass.attenuationColor.set(studio ? '#3a1f7a' : look.edgeTint)
    glass.thickness = studio ? 0.6 : 0.45
    glass.envMapIntensity = studio ? 1.6 : 1.25
    porcelain.color.set(studio ? '#2b2149' : '#fbf9ff')
    porcelain.sheenColor.set(studio ? '#8f6ff0' : '#e6dcff')
    glass.needsUpdate = true
  }, [glass, porcelain, studio, look.glassRoughness, look.glassTint, look.edgeTint])
  return { glass, glassSide, porcelain, hero, tileSide }
}

/* ------------------------------------------------------------------ studio lighting (GPU-built env, no download) */
function Lighting({ studio }: { studio: boolean }) {
  return (
    <>
      <Environment resolution={256} frames={1} key={studio ? 's' : 'l'}>
        <color attach="background" args={[studio ? '#0c0718' : '#f4f0ff']} />
        {/* key light: large soft panel top-left, the light every edge and bevel catches */}
        <Lightformer form="rect" intensity={studio ? 3.2 : 2.4} color="#ffffff" position={[-6, 9, 6]} rotation-x={-Math.PI / 3} scale={[14, 7, 1]} />
        {/* long strip for the crisp bright top edges */}
        <Lightformer form="rect" intensity={studio ? 4 : 2.2} color="#ffffff" position={[0, 7, -6]} rotation-x={Math.PI / 4} scale={[22, 1.2, 1]} />
        {/* violet fill from the right and below: tints the sidewalls */}
        <Lightformer form="rect" intensity={studio ? 3 : 1.6} color="#a27cff" position={[9, 1, 2]} rotation-y={-Math.PI / 2} scale={[10, 6, 1]} />
        <Lightformer form="rect" intensity={studio ? 2 : 0.9} color="#ffd6ea" position={[-9, -2, 3]} rotation-y={Math.PI / 2} scale={[10, 4, 1]} />
        <Lightformer form="ring" intensity={studio ? 2.5 : 1.2} color="#c9b4ff" position={[4, 6, 8]} scale={4} />
      </Environment>
      <ambientLight intensity={studio ? 0.15 : 0.35} color="#f3eeff" />
      <directionalLight position={[-6, 12, 8]} intensity={studio ? 0.6 : 0.9} color="#ffffff" />
    </>
  )
}

/* ------------------------------------------------------------------ beams between layers */
const beamVert = /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`
const beamFrag = /* glsl */ `
uniform float uTime; uniform float uOpacity; uniform vec3 uColor; uniform float uPulse; varying vec2 vUv;
void main(){
  float edge = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
  float dash = smoothstep(0.35, 0.5, fract(vUv.y * 9.0 - uTime * 0.55)) * 0.55 + 0.45;
  float pulse = exp(-pow((fract(vUv.y - uTime * 0.35) - 0.5) * 9.0, 2.0)) * uPulse;
  gl_FragColor = vec4(uColor * (1.0 + pulse * 2.0), (0.55 * dash + pulse) * edge * uOpacity);
}`
function makeBeamMaterial(color: string) {
  return new THREE.ShaderMaterial({
    vertexShader: beamVert, fragmentShader: beamFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 1 }, uColor: { value: new THREE.Color(color) }, uPulse: { value: 1 } },
  })
}

/* ------------------------------------------------------------------ one tile */
function Tile({ tile, layerIndex, anim, studio, mats, selected, onSelect, onHover, hovered }: {
  tile: EcoTile; layerIndex: number; anim: React.MutableRefObject<Anim>; studio: boolean
  mats: ReturnType<typeof useMaterials>; selected: boolean; hovered: boolean
  onSelect: (id: string) => void; onHover: (id: string | null) => void
}) {
  const w = tile.w * USABLE_W
  const d = tile.hero ? 1.28 : (tile.d ?? TILE_D)
  const x = tile.x * (USABLE_W / 2) * (tile.hero ? 0 : 1) + (tile.hero ? 0.35 : 0)
  const z = ROW_Z(tile.z)
  const group = useRef<THREE.Group>(null!)
  const labelMat = useRef<THREE.MeshBasicMaterial>(null!)
  const glowMat = useRef<THREE.MeshBasicMaterial>(null!)
  const ownMat = useMemo(() => (tile.hero ? mats.hero : mats.porcelain.clone()), [tile.hero, mats])
  const tex = useMemo(() => ({
    light: tileTexture(tile.label, tile.icon, w / d, LIGHT, !!tile.hero, tile.availability),
    studio: tileTexture(tile.label, tile.icon, w / d, STUDIO, !!tile.hero, tile.availability),
  }), [tile, w, d])
  useEffect(() => { whenFontsReady().then(() => { tex.light.redraw(); tex.studio.redraw() }) }, [tex])
  useEffect(() => {
    if (!tile.hero) (ownMat as THREE.MeshPhysicalMaterial).sheenColor.set(studio ? '#8f6ff0' : '#e6dcff')
  }, [studio, ownMat, tile.hero])
  const glowTex = useMemo(() => radialTexture('rgba(150,100,255,0.9)', 'rgba(150,100,255,0)', [[0.45, 'rgba(150,100,255,0.35)']]), [])
  const base = useMemo(() => new THREE.Color(), [])
  const dimCol = useMemo(() => new THREE.Color(), [])

  useFrame(() => {
    const lift = anim.current.tileLift.get(tile.id) ?? 0
    const dim = anim.current.tileDim.get(tile.id) ?? 0
    group.current.position.y = SLAB.h / 2 + TILE_H / 2 + 0.005 + lift
    if (!tile.hero) {
      base.set(studio ? '#2b2149' : '#fbf9ff')
      dimCol.set(studio ? '#1a1430' : '#e7e2f2')
      ;(ownMat as THREE.MeshPhysicalMaterial).color.copy(base).lerp(dimCol, dim * 0.85)
    } else {
      mats.hero.emissiveIntensity = 0.55 * (1 - dim * 0.7) + (selected ? 0.35 : 0)
    }
    labelMat.current.opacity = 1 - dim * 0.7
    glowMat.current.opacity = selected ? 0.9 : hovered ? 0.35 : tile.hero ? 0.32 * (1 - dim) : 0
  })

  const led = tile.availability !== 'none'
  return (
    <group ref={group} position={[x, 0, z]}>
      {/* soft violet glow under the tile: selection, hover, and the hero's own light */}
      <mesh rotation-x={-Math.PI / 2} position={[0, -TILE_H / 2 - 0.004, 0]} scale={tile.hero ? [w * 1.25, d * 2.1, 1] : [w * 1.25, d * 1.9, 1]}>
        <planeGeometry />
        <meshBasicMaterial ref={glowMat} map={glowTex} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} opacity={0} />
      </mesh>
      <mesh
        geometry={slabGeometry(w, d, TILE_H, tile.hero ? 0.3 : 0.24, 0.045)}
        material={tile.hero ? ownMat : [ownMat, mats.tileSide]}
        onClick={(e) => { e.stopPropagation(); onSelect(tile.id) }}
        onPointerOver={(e) => { e.stopPropagation(); onHover(tile.id); document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { onHover(null); document.body.style.cursor = '' }}
        userData={{ tile: tile.id, layer: layerIndex }}
      />
      {/* printed top face */}
      <mesh rotation-x={-Math.PI / 2} position={[0, TILE_H / 2 + 0.002, 0]}>
        <planeGeometry args={[w * 0.96, d * 0.9]} />
        <meshBasicMaterial ref={labelMat} map={studio ? tex.studio.tex : tex.light.tex} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {led && (
        <mesh position={[w / 2 - 0.22, TILE_H / 2 + 0.03, -d / 2 + 0.22]}>
          <sphereGeometry args={[0.055, 16, 12]} />
          <meshStandardMaterial
            color={tile.availability === 'available' ? '#22c55e' : '#bfb3da'}
            emissive={tile.availability === 'available' ? '#16a34a' : '#7d6fa6'}
            emissiveIntensity={tile.availability === 'available' ? 2.2 : 0.3}
            toneMapped={false}
          />
        </mesh>
      )}
      {tile.hero && <pointLight position={[0, 0.9, 0]} intensity={studio ? 6 : 3.5} distance={6} color="#8a5cff" />}
    </group>
  )
}

/* ------------------------------------------------------------------ one platform */
function Layer({ index, anim, look, studio, mats, children, onIsolate, solo = false, hidden = false, slabMaterial }: {
  index: number; anim: React.MutableRefObject<Anim>; look: EcosystemLook; studio: boolean
  mats: ReturnType<typeof useMaterials>; children: React.ReactNode; onIsolate: (i: number) => void
  /** Rendered on its own (the expanded view): sits at the origin, no shadow from a layer below. */
  solo?: boolean
  /** Hidden in the stack while it is expanded in front. */
  hidden?: boolean
  /** Replaces the frosted acrylic (the expanded layer uses the real glass from 03-glass-3d). */
  slabMaterial?: React.ReactNode
}) {
  const layer = LAYERS[index]
  const group = useRef<THREE.Group>(null!)
  const aoMat = useRef<THREE.MeshBasicMaterial>(null!)
  const rimMat = useRef<THREE.MeshBasicMaterial>(null!)
  const nameMat = useRef<THREE.MeshBasicMaterial>(null!)
  const tex = useMemo(() => ({ light: layerTexture(layer.num, layer.title, LIGHT), studio: layerTexture(layer.num, layer.title, STUDIO) }), [layer])
  useEffect(() => { whenFontsReady().then(() => { tex.light.redraw(); tex.studio.redraw() }) }, [tex])
  const aoTex = useMemo(() => softRectTexture(SLAB.w / SLAB.d, 22), [])

  // Bright top rim: a thin rounded-rect outline sitting on the top surface.
  const rimGeo = useMemo(() => {
    const ring = (w: number, d: number, r: number) => {
      const s = new THREE.Shape()
      s.moveTo(-w / 2 + r, -d / 2)
      s.lineTo(w / 2 - r, -d / 2); s.quadraticCurveTo(w / 2, -d / 2, w / 2, -d / 2 + r)
      s.lineTo(w / 2, d / 2 - r); s.quadraticCurveTo(w / 2, d / 2, w / 2 - r, d / 2)
      s.lineTo(-w / 2 + r, d / 2); s.quadraticCurveTo(-w / 2, d / 2, -w / 2, d / 2 - r)
      s.lineTo(-w / 2, -d / 2 + r); s.quadraticCurveTo(-w / 2, -d / 2, -w / 2 + r, -d / 2)
      return s
    }
    const outer = ring(SLAB.w - 0.06, SLAB.d - 0.06, SLAB.r - 0.03)
    const inner = ring(SLAB.w - 0.2, SLAB.d - 0.2, SLAB.r - 0.1)
    outer.holes.push(new THREE.Path(inner.getPoints(48).reverse()))
    return new THREE.ShapeGeometry(outer, 48)
  }, [])

  useFrame(() => {
    const a = anim.current
    group.current.visible = !hidden
    group.current.position.y = solo ? 0 : layerY(a, index, look.maxGap)
    // Occlusion shadow this layer casts on the one below: stronger when they're close.
    if (index > 0 && !solo) {
      const gap = layerY(a, index, look.maxGap) - layerY(a, index - 1, look.maxGap) - SLAB.h
      aoMat.current.opacity = (studio ? 0.55 : 0.32) * Math.exp(-gap / 1.1) * (1 - a.dim[index] * 0.6)
    }
    rimMat.current.opacity = (studio ? 0.55 : 0.85) * (1 - a.dim[index] * 0.65)
    nameMat.current.opacity = 1 - a.dim[index] * 0.6
  })

  return (
    <group ref={group} name={solo ? undefined : `eco-layer-${index}`}>
      <mesh
        geometry={slabGeometry(SLAB.w, SLAB.d, SLAB.h, SLAB.r, 0.07)} material={slabMaterial ? undefined : [mats.glass, mats.glassSide]}
        onClick={(e) => { e.stopPropagation(); onIsolate(index) }}
        onPointerOver={() => { document.body.style.cursor = 'pointer' }}
        onPointerOut={() => { document.body.style.cursor = '' }}
      >{slabMaterial}</mesh>
      <mesh geometry={rimGeo} rotation-x={-Math.PI / 2} position={[0, SLAB.h / 2 + 0.003, 0]}>
        <meshBasicMaterial ref={rimMat} color={studio ? '#e3d6ff' : '#ffffff'} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[-SLAB.w / 2 + 0.55 + 2.4, SLAB.h / 2 + 0.004, LAYER_LABEL_Z]}>
        <planeGeometry args={[4.8, 0.6]} />
        <meshBasicMaterial ref={nameMat} map={studio ? tex.studio.tex : tex.light.tex} transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {index > 0 && !solo && (
        // sits on the top of the layer below, so it's positioned relative to this layer and corrected each frame
        <AoPlane index={index} anim={anim} look={look} matRef={aoMat} tex={aoTex} studio={studio} />
      )}
      {children}
    </group>
  )
}

function AoPlane({ index, anim, look, matRef, tex, studio }: {
  index: number; anim: React.MutableRefObject<Anim>; look: EcosystemLook
  matRef: React.MutableRefObject<THREE.MeshBasicMaterial>; tex: THREE.Texture; studio: boolean
}) {
  const ref = useRef<THREE.Mesh>(null!)
  useFrame(() => {
    const a = anim.current
    const below = layerY(a, index - 1, look.maxGap)
    const here = layerY(a, index, look.maxGap)
    ref.current.position.y = below - here + SLAB.h / 2 + 0.006
  })
  return (
    <mesh ref={ref} rotation-x={-Math.PI / 2} scale={[SLAB.w * 1.08, SLAB.d * 1.12, 1]}>
      <planeGeometry />
      <meshBasicMaterial ref={matRef} map={tex} color={studio ? '#000000' : '#2a1360'} transparent depthWrite={false} opacity={0} />
    </mesh>
  )
}

/* ------------------------------------------------------------------ beams + traces */
function Beams({ anim, look, studio }: { anim: React.MutableRefObject<Anim>; look: EcosystemLook; studio: boolean }) {
  const xs = [-SLAB.w / 2 + 1.4, 0.2, SLAB.w / 2 - 1.4]
  const zb = LAYER_LABEL_Z + 0.1
  const mats = useMemo(() => [0, 1, 2].map(() => makeBeamMaterial(studio ? '#b48cff' : '#8b5cf6')), [studio])
  const refs = useRef<THREE.Mesh[]>([])
  useFrame(() => {
    const a = anim.current
    mats.forEach((m) => { m.uniforms.uTime.value = a.time })
    for (let g = 0; g < 3; g++) {
      const lo = layerY(a, g, look.maxGap) + SLAB.h / 2
      const hi = layerY(a, g + 1, look.maxGap) - SLAB.h / 2
      const len = Math.max(0.001, hi - lo)
      const vis = THREE.MathUtils.smoothstep(len, 0.25, 0.8) * (1 - Math.max(a.dim[g], a.dim[g + 1]) * 0.8)
      for (let k = 0; k < 3; k++) {
        const m = refs.current[g * 3 + k]
        if (!m) continue
        m.position.y = lo + len / 2
        m.scale.y = len
        m.visible = vis > 0.01
        ;(m.material as THREE.ShaderMaterial).uniforms.uOpacity.value = vis * (studio ? 1 : 0.85)
      }
    }
  })
  return (
    <group>
      {[0, 1, 2].map((g) => xs.map((x, k) => (
        <mesh key={`${g}-${k}`} ref={(el) => { if (el) refs.current[g * 3 + k] = el }} position={[x, 0, zb]} material={mats[k]}>
          <cylinderGeometry args={[0.028, 0.028, 1, 10, 1, true]} />
        </mesh>
      )))}
    </group>
  )
}

const traceFrag = /* glsl */ `
uniform float uTime; uniform float uOpacity; uniform vec3 uColor; varying vec2 vUv;
void main(){
  float pulse = exp(-pow((fract(vUv.x * 1.0 - uTime * 0.6) - 0.5) * 10.0, 2.0));
  gl_FragColor = vec4(uColor * (1.2 + pulse * 2.5), (0.55 + pulse * 0.45) * uOpacity);
}`

/** Where a connection meets a tile: the middle of its front edge, half-way up, so labels stay clear. */
function tileWorld(a: Anim, look: EcosystemLook, id: string) {
  const t = ALL_TILES.find((x) => x.id === id)!
  const x = t.hero ? 0.35 : t.x * (USABLE_W / 2)
  const y = layerY(a, t.layer, look.maxGap) + SLAB.h / 2 + TILE_H * 0.5 + (a.tileLift.get(id) ?? 0)
  const d = t.hero ? 1.28 : (t.d ?? TILE_D)
  return new THREE.Vector3(x, y, ROW_Z(t.z) + d / 2 + 0.02)
}

function Traces({ anim, look, selected, studio }: { anim: React.MutableRefObject<Anim>; look: EcosystemLook; selected: string | null; studio: boolean }) {
  const links = useMemo(() => {
    if (!selected) return []
    const rel = related(selected)
    return LINKS.filter(([a, b]) => rel.has(a) && rel.has(b))
  }, [selected])
  const front = useMemo(() => new THREE.ShaderMaterial({
    vertexShader: beamVert, fragmentShader: traceFrag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uOpacity: { value: 1 }, uColor: { value: new THREE.Color('#8b5cf6') } },
  }), [])
  const xray = useMemo(() => {
    const m = front.clone()
    m.depthTest = false
    m.uniforms = THREE.UniformsUtils.clone(front.uniforms)
    m.uniforms.uOpacity.value = 0.28
    return m
  }, [front])
  useEffect(() => {
    front.uniforms.uColor.value.set(studio ? '#c3a6ff' : '#7c4dff')
    xray.uniforms.uColor.value.set(studio ? '#c3a6ff' : '#7c4dff')
  }, [studio, front, xray])
  const frontRefs = useRef<THREE.Mesh[]>([])
  const xrayRefs = useRef<THREE.Mesh[]>([])
  const lastKey = useRef('')
  const fade = useRef(0)

  useFrame((_, dt) => {
    const a = anim.current
    front.uniforms.uTime.value = a.time
    xray.uniforms.uTime.value = a.time
    fade.current = THREE.MathUtils.damp(fade.current, selected ? 1 : 0, 6, dt)
    front.uniforms.uOpacity.value = fade.current
    xray.uniforms.uOpacity.value = 0.28 * fade.current
    // Rebuild the curves only when the stack has moved.
    const key = `${selected}|${a.sep.map((s) => s.toFixed(3)).join(',')}|${a.away.map((s) => s.toFixed(3)).join(',')}|${[...a.tileLift.values()].map((s) => s.toFixed(3)).join(',')}`
    if (key === lastKey.current) return
    lastKey.current = key
    links.forEach(([p, q], i) => {
      const m1 = frontRefs.current[i]
      const m2 = xrayRefs.current[i]
      if (!m1 || !m2) return
      const A = tileWorld(a, look, p)
      const B = tileWorld(a, look, q)
      // A smooth vertical S: leave the upper tile forwards and down, arrive at the lower tile from above and in front.
      const drop = Math.max(0.6, A.y - B.y)
      const curve = new THREE.CubicBezierCurve3(
        A,
        A.clone().add(new THREE.Vector3(0, -drop * 0.45, 0.55)),
        B.clone().add(new THREE.Vector3(0, drop * 0.45, 0.55)),
        B,
      )
      const geo = new THREE.TubeGeometry(curve, 48, 0.03, 6, false)
      m1.geometry.dispose(); m1.geometry = geo
      m2.geometry = geo
    })
  })

  return (
    <group>
      {links.map(([p, q], i) => (
        <group key={`${p}-${q}`}>
          <mesh ref={(el) => { if (el) frontRefs.current[i] = el }} material={front}>
            <bufferGeometry />
          </mesh>
          <mesh ref={(el) => { if (el) xrayRefs.current[i] = el }} material={xray} renderOrder={10}>
            <bufferGeometry />
          </mesh>
        </group>
      ))}
    </group>
  )
}

/* ------------------------------------------------------------------ layer names beside the stack */
/** Projects a point beside each platform to the screen and moves plain DOM labels there (one transform per frame). */
function LabelProjector({ anim, look, labels }: { anim: React.MutableRefObject<Anim>; look: EcosystemLook; labels: React.MutableRefObject<(HTMLSpanElement | null)[]> }) {
  const { camera, size } = useThree()
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const a = anim.current
    for (let i = 0; i < 4; i++) {
      const el = labels.current[i]
      if (!el) continue
      v.set(-SLAB.w / 2 - 0.5, layerY(a, i, look.maxGap), -0.4).project(camera)
      const x = ((v.x + 1) / 2) * size.width
      const y = ((1 - v.y) / 2) * size.height
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-100%, -50%)`
      el.style.opacity = String(look.sideLabels ? 1 - a.dim[i] * 0.6 : 0)
    }
  })
  return null
}

/** Lets the DOM ask where a tile is on screen right now (its top face, projected through the live camera). */
function TileProjector({ anim, look, project }: { anim: React.MutableRefObject<Anim>; look: EcosystemLook; project: React.MutableRefObject<(id: string) => ScreenRect | null> }) {
  const { camera, size } = useThree()
  useEffect(() => {
    const v = new THREE.Vector3()
    project.current = (id: string) => {
      const t = ALL_TILES.find((x) => x.id === id)
      if (!t) return null
      const w = t.w * USABLE_W
      const d = t.hero ? 1.28 : (t.d ?? TILE_D)
      const cx = t.hero ? 0.35 : t.x * (USABLE_W / 2)
      const cz = ROW_Z(t.z)
      const y = layerY(anim.current, t.layer, look.maxGap) + SLAB.h / 2 + TILE_H + (anim.current.tileLift.get(id) ?? 0)
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.set(cx + (dx * w) / 2, y, cz + (dz * d) / 2).project(camera)
        const px = ((v.x + 1) / 2) * size.width
        const py = ((1 - v.y) / 2) * size.height
        x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py)
      }
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
    }
  }, [camera, size, anim, look.maxGap, project])
  return null
}

/* ------------------------------------------------------------------ camera rig */
const az0 = (deg: number) => THREE.MathUtils.degToRad(deg)
function Rig({ anim, look, reduced, motionOn }: { anim: React.MutableRefObject<Anim>; look: EcosystemLook; reduced: boolean; motionOn: boolean }) {
  const { camera, size, invalidate } = useThree()
  const target = useMemo(() => new THREE.Vector3(), [])
  const pointer = useRef({ x: 0, y: 0 })
  useEffect(() => {
    if (reduced) return
    const on = (e: PointerEvent) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1
      invalidate()
    }
    window.addEventListener('pointermove', on, { passive: true })
    return () => window.removeEventListener('pointermove', on)
  }, [reduced, invalidate])
  const par = useRef({ x: 0, y: 0 })

  useFrame((_, dt) => {
    const a = anim.current
    const k = reduced ? 1000 : 1
    par.current.x = THREE.MathUtils.damp(par.current.x, motionOn && !reduced ? pointer.current.x : 0, 2.5 * k, dt)
    par.current.y = THREE.MathUtils.damp(par.current.y, motionOn && !reduced ? pointer.current.y : 0, 2.5 * k, dt)
    const drift = motionOn && !reduced ? look.drift : 0
    const t = a.time
    // Launch sequence: from front-on (elev 4°, az 0°) to the tilted view.
    const it = a.introT
    const ease = it < 0.5 ? 4 * it * it * it : 1 - Math.pow(-2 * it + 2, 3) / 2
    const elev = THREE.MathUtils.lerp(4, look.elevation, ease) + Math.sin(t * 0.11) * drift * 0.5 - par.current.y * 2
    const azim = THREE.MathUtils.lerp(0, look.azimuth, ease) + Math.sin(t * 0.15) * drift + par.current.x * 3
    a.elev = elev
    a.azim = azim
    // Fit the whole stack (at its current height) into the view.
    const top = layerY(a, 3, look.maxGap) + SLAB.h / 2 + TILE_H + 0.4
    const realH = top + 0.6
    const h = Math.max(6.5, realH) // never zoom in further than a compact stack needs
    target.set(0.1, realH / 2 - 0.55, 0.3)
    const aspect = size.width / Math.max(1, size.height)
    const vFov = THREE.MathUtils.degToRad(look.fov)
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect)
    const e = THREE.MathUtils.degToRad(elev)
    const projH = h * Math.cos(e) + SLAB.d * Math.sin(e) // visible height of the stack from this angle
    const projW = SLAB.w * Math.cos(az0(azim)) + SLAB.d * Math.abs(Math.sin(az0(azim))) + (look.sideLabels && size.width > 760 ? 4.2 : 0.4)
    const distV = (projH * 0.585) / Math.tan(vFov / 2)
    const distH = (projW * 0.52) / Math.tan(hFov / 2)
    const dist = look.fitWidth ? 1.062 * ((projW - 0.4) / (2 * look.fitWidth)) / Math.tan(hFov / 2) /* 1.062: perspective makes the near corners spread wider */ : Math.max(distV, distH)
    const az = THREE.MathUtils.degToRad(azim)
    const cam = camera as THREE.PerspectiveCamera
    if (cam.fov !== look.fov) { cam.fov = look.fov; cam.updateProjectionMatrix() }
    cam.position.set(target.x + dist * Math.cos(e) * Math.sin(az), target.y + dist * Math.sin(e), target.z + dist * Math.cos(e) * Math.cos(az))
    cam.lookAt(target)
  })
  return null
}

/* ------------------------------------------------------------------ animation driver */
function Driver({ anim, targets, reduced, motionOn, onMoving }: {
  anim: React.MutableRefObject<Anim>
  targets: React.MutableRefObject<{ sep: number[]; sepDelay: number[]; dim: number[]; away: number[]; lift: Map<string, number>; tdim: Map<string, number>; intro: number }>
  reduced: boolean; motionOn: boolean; onMoving: (m: boolean) => void
}) {
  const { invalidate } = useThree()
  const wasMoving = useRef(false)
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30)
    const a = anim.current
    const T = targets.current
    const snap = reduced
    if (motionOn && !reduced) a.time += dt
    let moving = false
    const step = (cur: number, to: number, lambda: number) => {
      if (snap) return to
      const n = THREE.MathUtils.damp(cur, to, lambda, dt)
      if (Math.abs(n - to) > 0.0008) moving = true
      return Math.abs(n - to) < 0.0005 ? to : n
    }
    for (let i = 0; i < 4; i++) {
      if (T.sepDelay[i] > 0) { T.sepDelay[i] -= dt; moving = true; continue }
      a.sep[i] = step(a.sep[i], T.sep[i], 3.2)
      a.dim[i] = step(a.dim[i], T.dim[i], 5)
      a.away[i] = step(a.away[i], T.away[i], 3.5)
    }
    for (const t of ALL_TILES) {
      a.tileLift.set(t.id, step(a.tileLift.get(t.id) ?? 0, T.lift.get(t.id) ?? 0, 7))
      a.tileDim.set(t.id, step(a.tileDim.get(t.id) ?? 0, T.tdim.get(t.id) ?? 0, 6))
    }
    a.introT = snap ? T.intro : step(a.introT, T.intro, 1.6)
    a.moving = moving
    if (moving !== wasMoving.current) { wasMoving.current = moving; onMoving(moving) }
    if (moving) invalidate()
  })
  return null
}

/* ------------------------------------------------------------------ expanded layer (a platform brought to the front) */
/** Hands the live main camera to the expanded view, so the platform can start exactly where it sits in the stack. */
function CameraTap({ cam, snap }: {
  cam: React.MutableRefObject<THREE.PerspectiveCamera | null>
  snap: React.MutableRefObject<(hide: number, studio: boolean) => HTMLCanvasElement | null>
}) {
  const { camera, gl, scene } = useThree()
  useEffect(() => { cam.current = camera as THREE.PerspectiveCamera }, [camera, cam])
  useEffect(() => {
    // A blurred picture of the stack without the chosen layer: what the glass sees (and bends) behind it.
    snap.current = (hide, studio) => {
      const layer = scene.getObjectByName(`eco-layer-${hide}`)
      const was = layer?.visible ?? true
      if (layer) layer.visible = false
      gl.render(scene, camera)
      if (layer) layer.visible = was
      const src = gl.domElement
      const c = document.createElement('canvas')
      c.width = Math.max(2, Math.round(src.width / 2)); c.height = Math.max(2, Math.round(src.height / 2))
      const g = c.getContext('2d')
      if (!g) return null
      const bg = g.createLinearGradient(0, 0, c.width, c.height)
      bg.addColorStop(0, studio ? '#1a1036' : '#fbf9ff'); bg.addColorStop(1, studio ? '#0c0718' : '#ece4ff')
      g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height)
      g.filter = 'blur(4px)' // half size, so this matches the 8px CSS blur on the stage
      g.drawImage(src, 0, 0, c.width, c.height)
      return c
    }
  }, [camera, gl, scene, snap])
  return null
}

/** Studio light for the expanded glass: the 03-glass-3d set-up (soft diagonal band that slides across the face,
 *  top strip, side panels) blended with the ecosystem's lavender fills. */
function GlassLighting({ studio }: { studio: boolean }) {
  const band = useMemo(() => {
    const c = document.createElement('canvas'); c.width = 4; c.height = 256
    const g = c.getContext('2d')!
    const gr = g.createLinearGradient(0, 0, 0, 256)
    gr.addColorStop(0, '#000'); gr.addColorStop(0.5, '#fff'); gr.addColorStop(1, '#000')
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256)
    return new THREE.CanvasTexture(c)
  }, [])
  return (
    <>
      <Environment resolution={512} frames={1} key={studio ? 's' : 'l'}>
        <color attach="background" args={[studio ? '#0c0718' : '#efe9ff']} />
        <Lightformer form="rect" intensity={4} position={[0, 4, 3]} scale={[8, 1.2, 1]} />
        <Lightformer form="rect" map={band} intensity={2} position={[-1.5, 1, 6]} rotation-z={Math.PI / 4} scale={[16, 3, 1]} />
        <Lightformer form="rect" intensity={2.5} position={[-5, 1, 1]} rotation-y={Math.PI / 2} scale={[6, 1.5, 1]} />
        <Lightformer form="rect" intensity={2.5} position={[5, -1, 1]} rotation-y={-Math.PI / 2} scale={[6, 1.5, 1]} />
        <Lightformer form="ring" intensity={1.5} color="#c9b4ff" position={[3, 3, -4]} scale={3} />
        <Lightformer form="rect" intensity={studio ? 2.4 : 1.2} color="#a27cff" position={[8, 0, -2]} rotation-y={-Math.PI / 2} scale={[8, 5, 1]} />
      </Environment>
      <ambientLight intensity={studio ? 0.15 : 0.35} color="#f3eeff" />
      <directionalLight position={[-6, 12, 8]} intensity={studio ? 0.6 : 0.9} color="#ffffff" />
    </>
  )
}

/** The same physical glass as the 3D tiles page (03-glass-3d, "clear"), tinted to the brand lavender. */
const EXPANDED_GLASS = {
  transmission: 1, ior: 1.52, thickness: 0.8, roughness: 0.03, chromaticAberration: 0.04, anisotropicBlur: 0.08,
  distortion: 0, backside: false, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1, envMapIntensity: 1.6,
  attenuationDistance: 1.5,
} as const

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const OPEN_S = 0.7
const CLOSE_S = 0.55

/** Moves one platform from its place in the stack to the front of the view, facing the camera, and back. */
function ExpandedPlatform({ index, mainCam, startY, look, studio, mats, closing, reduced, onClosed, hovered, focusedTile, onTile, onHover, groupOut, backdrop }: {
  index: number; mainCam: THREE.PerspectiveCamera; startY: number; look: EcosystemLook; studio: boolean
  backdrop: HTMLCanvasElement | null
  mats: ReturnType<typeof useMaterials>; closing: boolean; reduced: boolean; onClosed: () => void
  hovered: string | null; focusedTile: string | null; onTile: (id: string) => void; onHover: (id: string | null) => void
  groupOut: React.MutableRefObject<THREE.Group | null>
}) {
  const { camera, size } = useThree()
  const group = useRef<THREE.Group>(null!)
  const p = useRef(reduced ? 1 : 0)
  const done = useRef(false)
  const solo = useRef<Anim>({
    sep: [0, 0, 0, 0], dim: [0, 0, 0, 0], away: [0, 0, 0, 0], tileLift: new Map(), tileDim: new Map(),
    elev: 0, azim: 0, introT: 1, time: 0, moving: false,
  })
  const pose = useMemo(() => {
    const cam = camera as THREE.PerspectiveCamera
    cam.position.copy(mainCam.position)
    cam.quaternion.copy(mainCam.quaternion)
    cam.fov = mainCam.fov
    cam.aspect = size.width / Math.max(1, size.height)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion)
    const u = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.quaternion)
    const r = new THREE.Vector3(1, 0, 0).applyQuaternion(cam.quaternion)
    // Stand fully upright, facing the viewer square-on (tilt 0). Raise this to lean it back.
    const tilt = 0
    const N = f.clone().negate().multiplyScalar(Math.cos(tilt)).add(u.clone().multiplyScalar(Math.sin(tilt))).normalize()
    const X = r.clone()
    const Z = X.clone().cross(N).normalize()
    const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, N, Z))
    const vFov = THREE.MathUtils.degToRad(cam.fov)
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * cam.aspect)
    const dW = (SLAB.w * 0.58) / Math.tan(hFov / 2)
    const dH = (SLAB.d * Math.cos(tilt) * 0.5 + 0.9) / Math.tan(vFov / 2)
    const D = Math.max(dW, dH)
    const to = cam.position.clone().add(f.clone().multiplyScalar(D)).add(u.clone().multiplyScalar(D * Math.tan(vFov / 2) * 0.08))
    // Backdrop plane well behind the platform, exactly filling the view, so the snapshot lines up with the page.
    const bd = D + 8
    const bh = 2 * Math.tan(vFov / 2) * bd
    const back = { pos: cam.position.clone().add(f.clone().multiplyScalar(bd)), q: cam.quaternion.clone(), w: bh * cam.aspect, h: bh }
    return { from: new THREE.Vector3(0, startY, 0), to, q, back }
  }, [])
  const ident = useMemo(() => new THREE.Quaternion(), [])
  useEffect(() => { groupOut.current = group.current; return () => { groupOut.current = null } }, [groupOut])

  // What the glass refracts: the blurred stack behind it, on layer 1 so only the glass's capture sees it.
  const backTex = useMemo(() => {
    if (!backdrop) return null
    const t = new THREE.CanvasTexture(backdrop); t.colorSpace = THREE.SRGBColorSpace; return t
  }, [backdrop])
  useEffect(() => () => backTex?.dispose(), [backTex])
  const backMesh = useRef<THREE.Mesh>(null!)
  useEffect(() => { backMesh.current?.layers.set(1) }, [])
  const fbo = useFBO({ type: THREE.HalfFloatType, samples: 4 })
  useFrame((state) => {
    const { gl, scene, camera: c } = state
    group.current.visible = false
    c.layers.enable(1)
    gl.setRenderTarget(fbo)
    gl.setClearColor(studio ? '#0c0718' : '#f4f0ff', 1)
    gl.clear()
    gl.render(scene, c)
    gl.setRenderTarget(null)
    gl.setClearColor('#000000', 0)
    c.layers.disable(1)
    group.current.visible = true
  }, -1)
  const tiltQ = useMemo(() => new THREE.Quaternion(), [])
  const tiltE = useMemo(() => new THREE.Euler(), [])
  const tilt = useRef({ x: 0, y: 0 })

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30)
    if (reduced) p.current = closing ? 0 : 1
    else p.current = THREE.MathUtils.clamp(p.current + (closing ? -dt / CLOSE_S : dt / OPEN_S), 0, 1)
    const e = easeInOut(p.current)
    group.current.position.lerpVectors(pose.from, pose.to, e)
    group.current.quaternion.slerpQuaternions(ident, pose.q, e)
    // Once it's in front, it follows the pointer a touch (like the 3D tiles) so the light slides across the glass.
    const tx = reduced ? 0 : state.pointer.y * 0.09, ty = reduced ? 0 : state.pointer.x * 0.14
    tilt.current.x = THREE.MathUtils.damp(tilt.current.x, tx, 4, dt)
    tilt.current.y = THREE.MathUtils.damp(tilt.current.y, ty, 4, dt)
    tiltQ.setFromEuler(tiltE.set(-tilt.current.x * e, tilt.current.y * e, 0))
    group.current.quaternion.premultiply(tiltQ)
    // A little extra lift mid-flight, so it visibly rises out of the stack before travelling.
    group.current.position.y += Math.sin(Math.PI * e) * 0.6
    const S = solo.current
    for (const t of LAYERS[index].tiles) {
      const target = t.id === focusedTile ? SELECT_LIFT : t.id === hovered ? HOVER_LIFT * 1.4 : 0
      const cur = S.tileLift.get(t.id) ?? 0
      S.tileLift.set(t.id, reduced ? target : THREE.MathUtils.damp(cur, target, 8, dt))
    }
    if (closing && p.current <= 0 && !done.current) { done.current = true; onClosed() }
  })

  const layer = LAYERS[index]
  return (
    <>
    {backTex && (
      <mesh ref={backMesh} position={pose.back.pos} quaternion={pose.back.q}>
        <planeGeometry args={[pose.back.w, pose.back.h]} />
        <meshBasicMaterial map={backTex} toneMapped={false} />
      </mesh>
    )}
    <group ref={group}>
      <Layer index={index} anim={solo} look={look} studio={studio} mats={mats} onIsolate={() => {}} solo
        slabMaterial={
          <MeshTransmissionMaterial buffer={fbo.texture} {...EXPANDED_GLASS}
            color={studio ? '#cbbcff' : '#f7f3ff'} attenuationColor={studio ? '#7a5cf0' : '#cdbbff'} />
        }>
        {layer.tiles.map((t) => (
          <Tile key={t.id} tile={t} layerIndex={index} anim={solo} studio={studio} mats={mats}
            selected={focusedTile === t.id} hovered={hovered === t.id} onSelect={onTile} onHover={onHover} />
        ))}
      </Layer>
    </group>
    </>
  )
}

/** Projects a tile on the expanded platform to the screen (for the tile card's fly-out). */
function ExpandedProjector({ group, project }: { group: React.MutableRefObject<THREE.Group | null>; project: React.MutableRefObject<(id: string) => ScreenRect | null> }) {
  const { camera, size } = useThree()
  useEffect(() => {
    const v = new THREE.Vector3()
    project.current = (id: string) => {
      const g = group.current
      const t = ALL_TILES.find((x) => x.id === id)
      if (!g || !t) return null
      const w = t.w * USABLE_W
      const d = t.hero ? 1.28 : (t.d ?? TILE_D)
      const cx = t.hero ? 0.35 : t.x * (USABLE_W / 2)
      const cz = ROW_Z(t.z)
      const y = SLAB.h / 2 + TILE_H
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
      for (const [dx, dz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.set(cx + (dx * w) / 2, y, cz + (dz * d) / 2)
        g.localToWorld(v)
        v.project(camera)
        const px = ((v.x + 1) / 2) * size.width
        const py = ((1 - v.y) / 2) * size.height
        x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py)
      }
      return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
    }
  }, [camera, size, group, project])
  return null
}

/* ------------------------------------------------------------------ the component */
export function PremiumLayeredEcosystem({ look: lookIn, studio: studioIn = false, onStudioChange, reducedMotion, introKey = 0, scrollLinked = false, bare = false, className = '', style }: PremiumLayeredEcosystemProps) {
  const look = useMemo(() => ({ ...DEFAULT_LOOK, ...lookIn }), [lookIn])
  const uid = useId().replace(/[^a-z0-9]/gi, '')
  const wrap = useRef<HTMLDivElement>(null)
  const [osReduced, setOsReduced] = useState(() => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  const reduced = reducedMotion ?? osReduced
  const [studio, setStudio] = useState(studioIn)
  useEffect(() => setStudio(studioIn), [studioIn])
  const [paused, setPaused] = useState(false)
  const [separation, setSeparation] = useState(1)
  const [isolated, setIsolated] = useState<number | null>(null)
  const [selected, setSelected] = useState<string | null>(null)
  const [hovered, setHovered] = useState<string | null>(null)
  const [inView, setInView] = useState(false)
  const [moving, setMoving] = useState(false)
  const [narrow, setNarrow] = useState(false)
  const [dpr, setDpr] = useState(1.5)
  const started = useRef(false)

  const anim = useRef<Anim>({
    sep: [0, 0, 0, 0], dim: [0, 0, 0, 0], away: [0, 0, 0, 0],
    tileLift: new Map(), tileDim: new Map(), elev: 0, azim: 0, introT: 0, time: 0, moving: false,
  })
  const targets = useRef({
    sep: [0, 0, 0, 0], sepDelay: [0, 0, 0, 0], dim: [0, 0, 0, 0], away: [0, 0, 0, 0],
    lift: new Map<string, number>(), tdim: new Map<string, number>(), intro: 0,
  })
  const invalidateRef = useRef<() => void>(() => {})
  const labelRefs = useRef<(HTMLSpanElement | null)[]>([])
  const projectTile = useRef<(id: string) => ScreenRect | null>(() => null)
  const projectExpanded = useRef<(id: string) => ScreenRect | null>(() => null)
  const [focused, setFocused] = useState<string | null>(null)
  // Expanded layer: one platform brought to the front, the stack blurred behind it.
  const [expanded, setExpanded] = useState<number | null>(null)
  const [expandClosing, setExpandClosing] = useState(false)
  const mainCam = useRef<THREE.PerspectiveCamera | null>(null)
  const snapStack = useRef<(hide: number, studio: boolean) => HTMLCanvasElement | null>(() => null)
  const [expandBackdrop, setExpandBackdrop] = useState<HTMLCanvasElement | null>(null)
  const expandGroup = useRef<THREE.Group | null>(null)
  const expandBack = useRef<HTMLButtonElement>(null)
  const expandReturn = useRef<Element | null>(null)
  const focusedRef = useRef<string | null>(null)

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    if (!mq) return
    const on = () => setOsReduced(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), { rootMargin: '100px' })
    io.observe(el)
    const ro = new ResizeObserver(([e]) => setNarrow(e.contentRect.width < 760))
    ro.observe(el)
    return () => { io.disconnect(); ro.disconnect() }
  }, [])

  // ---- Scroll-linked open/close ----
  const scrollDriven = useRef(false) // true while the page scroll is in charge of the separation
  const manualHold = useRef(false) // a toolbar choice holds until the section leaves the screen
  const blockScroll = useRef(false) // a layer is in front or a tile card is open: leave the stack alone
  const scrollTick = useRef<() => void>(() => {})
  scrollDriven.current = scrollLinked && !reduced && !manualHold.current
  blockScroll.current = focused !== null || expanded !== null
  // When the layer or tile card closes, catch up with wherever the page has scrolled to.
  useEffect(() => { if (focused === null && expanded === null) scrollTick.current() }, [focused, expanded])

  /** Separate (or compress) with a 70 ms stagger bottom-up when opening, 60 ms top-down when closing (Motion Bible A03 / A07). */
  const setSep = useCallback((v: number, stagger = true) => {
    const T = targets.current
    const opening = v > T.sep[1]
    for (let i = 0; i < 4; i++) {
      T.sep[i] = i === 0 ? 0 : v
      T.sepDelay[i] = stagger && !reduced ? (opening ? (i - 1) * 0.07 : (3 - i) * 0.06) : 0
    }
    invalidateRef.current()
  }, [reduced])

  useEffect(() => {
    if (!scrollLinked || reduced) return
    let raf = 0
    let shown = -1
    const apply = () => {
      raf = 0
      const el = wrap.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const vh = window.innerHeight || 1
      // -1 … 1: where the section's centre sits, from just below the screen to just above it.
      const d = (r.top + r.height / 2 - vh / 2) / (vh / 2 + r.height / 2)
      if (Math.abs(d) >= 1) manualHold.current = false // off screen: hand control back to the scroll
      if (manualHold.current || blockScroll.current) return
      const open = 1 - THREE.MathUtils.smoothstep(Math.abs(d), 0.3, 0.85)
      const T = targets.current
      // Bottom layers lead on the way open, top layers lead on the way closed: a scroll-driven stagger.
      for (let i = 1; i < 4; i++) {
        T.sep[i] = THREE.MathUtils.clamp(open * 1.35 - (i - 1) * 0.12, 0, 1)
        T.sepDelay[i] = 0
      }
      invalidateRef.current()
      const q = Math.round(open * 20) / 20
      if (q !== shown) { shown = q; setSeparation(q) }
    }
    const on = () => { if (!raf) raf = requestAnimationFrame(apply) }
    scrollTick.current = on
    window.addEventListener('scroll', on, { passive: true })
    window.addEventListener('resize', on)
    on()
    return () => { window.removeEventListener('scroll', on); window.removeEventListener('resize', on); cancelAnimationFrame(raf); scrollTick.current = () => {} }
  }, [scrollLinked, reduced])

  // Launch sequence when first on screen: front-on → tilted, then staggered separation and hold.
  const runIntro = useCallback(() => {
    const T = targets.current
    const a = anim.current
    if (reduced || !look.intro) {
      T.intro = 1
      a.introT = 1
      setSep(separation, false)
      return
    }
    a.introT = 0
    T.intro = 1
    for (let i = 0; i < 4; i++) { a.sep[i] = 0; T.sep[i] = 0 }
    if (!scrollDriven.current) window.setTimeout(() => setSep(separation), 900)
    else scrollTick.current()
    invalidateRef.current()
  }, [reduced, look.intro, separation, setSep])

  useEffect(() => {
    if (inView && !started.current) { started.current = true; runIntro() }
  }, [inView, runIntro])
  useEffect(() => {
    if (introKey > 0) runIntro()
  }, [introKey])

  // Selection / isolation → per-tile and per-layer targets.
  useEffect(() => {
    const T = targets.current
    const rel = selected ? related(selected) : null
    for (const t of ALL_TILES) {
      T.lift.set(t.id, t.id === selected ? SELECT_LIFT : t.id === hovered ? HOVER_LIFT : 0)
      const layerDim = isolated !== null && t.layer !== isolated
      T.tdim.set(t.id, (rel && !rel.has(t.id)) || layerDim ? 1 : 0)
    }
    for (let i = 0; i < 4; i++) {
      T.dim[i] = isolated !== null && i !== isolated ? 1 : 0
      // isolated layer gets room: layers above it are pushed up, it is lifted a little
      T.away[i] = isolated !== null && i === isolated + 1 ? 0.9 : isolated !== null && i === isolated && i > 0 ? 0.35 : 0
    }
    invalidateRef.current()
  }, [selected, hovered, isolated])

  useEffect(() => { focusedRef.current = focused }, [focused])
  useEffect(() => { if (expanded !== null && !expandClosing) expandBack.current?.focus({ preventScroll: true }) }, [expanded, expandClosing])
  useEffect(() => {
    if (expanded === null) return
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape' && !focusedRef.current) { e.preventDefault(); setExpandClosing(true) } }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [expanded])

  const mats = useMaterialsHost(studio, look)
  const motionOn = !paused && !reduced
  // While a tile is in front the 3D scene behind it is blurred, so it stops rendering until the card closes.
  const live = inView && !focused && expanded === null && (motionOn || moving)
  const sel = selected ? ALL_TILES.find((t) => t.id === selected)! : null
  const relList = selected ? [...related(selected)].filter((id) => id !== selected).map((id) => ALL_TILES.find((t) => t.id === id)!) : []

  /** Clicking a platform (or its side-panel button) brings that whole layer to the front. */
  const isolate = (i: number) => {
    if (expanded === i) { closeExpand(); return }
    if (expanded !== null || !mainCam.current) return
    expandReturn.current = document.activeElement
    setFocused(null); setSelected(null); setHovered(null); setIsolated(null)
    setExpandClosing(false)
    let shot: HTMLCanvasElement | null
    try { shot = snapStack.current(i, studio) } catch { shot = null }
    setExpandBackdrop(shot)
    setExpanded(i)
  }
  const closeExpand = () => { if (expanded !== null) { setFocused(null); setExpandClosing(true) } }
  const expandClosed = () => {
    setExpanded(null); setExpandClosing(false); setHovered(null)
    const back = expandReturn.current as HTMLElement | null
    if (back && document.contains(back) && typeof back.focus === 'function') back.focus({ preventScroll: true })
  }
  /** Choosing a tile brings it to the front (and selects it, so its connections are traced when the card closes). */
  const select = (id: string) => { setSelected(id); setFocused(id); setHovered(null) }
  const reset = () => { setSelected(null); setIsolated(null); setHovered(null); setFocused(null); if (expanded !== null) setExpandClosing(true) }
  const focusTile = focused ? ALL_TILES.find((t) => t.id === focused)! : null
  const focusRelated = focused ? [...related(focused)].filter((id) => id !== focused).map((id) => ALL_TILES.find((t) => t.id === id)!) : []

  return (
    <section ref={wrap} className={`eco ${studio ? 'eco-studio' : ''} ${narrow ? 'eco-narrow' : ''} ${bare ? 'eco-bare' : ''} ${className}`} style={style} aria-labelledby={`${uid}-h`}>
      {!bare && <div className="eco-toolbar" role="toolbar" aria-label="Ecosystem view">
        <div className="eco-group">
          <button type="button" className="eco-btn" aria-pressed={separation > 0.5} onClick={() => { manualHold.current = true; setSeparation(1); setSep(1) }}>Exploded view</button>
          <button type="button" className="eco-btn" aria-pressed={separation <= 0.5} onClick={() => { manualHold.current = true; setSeparation(0); setSep(0) }}>Assemble</button>
          <button type="button" className="eco-btn" onClick={reset} disabled={!selected && isolated === null && expanded === null}>Reset focus</button>
        </div>
        <div className="eco-group">
          <label className="eco-range">
            <span>Layer separation</span>
            <input type="range" min={0} max={100} value={Math.round(separation * 100)}
              onChange={(e) => { manualHold.current = true; const v = +e.target.value / 100; setSeparation(v); setSep(v, false) }} />
            <output>{Math.round(separation * 100)}%</output>
          </label>
          <button type="button" className="eco-btn" aria-pressed={studio} onClick={() => { const next = !studio; setStudio(next); onStudioChange?.(next) }}>Studio lighting</button>
          <button type="button" className="eco-btn" aria-pressed={paused} onClick={() => setPaused((p) => !p)} disabled={reduced}>{paused ? 'Play motion' : 'Pause motion'}</button>
        </div>
      </div>}

      <div className="eco-body">
        <div className={`eco-stage ${focused || expanded !== null ? 'is-focus' : ''}`}>
          <div className="eco-scene" aria-hidden="true">
          <Canvas
            frameloop={live ? 'always' : 'demand'}
            dpr={dpr}
            camera={{ fov: look.fov, near: 0.5, far: 200, position: [0, 4, 30] }}
            gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
            onCreated={({ gl, invalidate }) => {
              gl.toneMapping = THREE.NeutralToneMapping
              gl.toneMappingExposure = 1.05
              if ('transmissionResolutionScale' in gl) (gl as THREE.WebGLRenderer & { transmissionResolutionScale: number }).transmissionResolutionScale = 0.75
              invalidateRef.current = invalidate
            }}
            onPointerMissed={() => { if (!focused) setSelected(null) }}
          >
            <PerformanceMonitor onDecline={() => setDpr(1)} onIncline={() => setDpr(Math.min(2, window.devicePixelRatio))} />
            <Lighting studio={studio} />
            <Rig anim={anim} look={look} reduced={reduced} motionOn={motionOn} />
            <Driver anim={anim} targets={targets} reduced={reduced} motionOn={motionOn} onMoving={setMoving} />
            <GroundShadow studio={studio} />
            {LAYERS.map((layer, i) => (
              <Layer key={layer.id} index={i} anim={anim} look={look} studio={studio} mats={mats} onIsolate={isolate} hidden={expanded === i}>
                {layer.tiles.map((t) => (
                  <Tile key={t.id} tile={t} layerIndex={i} anim={anim} studio={studio} mats={mats}
                    selected={selected === t.id} hovered={hovered === t.id} onSelect={select} onHover={setHovered} />
                ))}
              </Layer>
            ))}
            {look.beams && <Beams anim={anim} look={look} studio={studio} />}
            <Traces anim={anim} look={look} selected={selected} studio={studio} />
            <LabelProjector anim={anim} look={{ ...look, sideLabels: look.sideLabels && !narrow && separation > 0.4 }} labels={labelRefs} />
            <TileProjector anim={anim} look={look} project={projectTile} />
            <CameraTap cam={mainCam} snap={snapStack} />
          </Canvas>
          <div className="eco-side-labels">
            {LAYERS.map((l, i) => (
              <span key={l.id} className="eco-side-label" ref={(el) => { labelRefs.current[i] = el }}>
                <span className="eco-side-num">{l.num}</span>
                <span className="eco-side-title">{l.title}</span>
              </span>
            ))}
          </div>
          </div>
          {expanded !== null && mainCam.current && (
            <div className={`eco-expand ${focused ? 'is-focus' : ''} ${expandClosing ? 'is-closing' : ''}`} role="dialog" aria-modal="true" aria-labelledby={`${uid}-xh`}>
              <div className="eco-expand-scene" aria-hidden="true">
                <Canvas
                  frameloop={focused ? 'demand' : 'always'}
                  dpr={dpr}
                  camera={{ fov: look.fov, near: 0.5, far: 200 }}
                  gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
                  onCreated={({ gl }) => { gl.toneMapping = THREE.NeutralToneMapping; gl.toneMappingExposure = 1.05 }}
                  onPointerMissed={() => { if (!focusedRef.current) closeExpand() }}
                >
                  <GlassLighting studio={studio} />
                  <ExpandedPlatform backdrop={expandBackdrop}
                    index={expanded} mainCam={mainCam.current} startY={layerY(anim.current, expanded, look.maxGap)}
                    look={look} studio={studio} mats={mats} closing={expandClosing} reduced={reduced} onClosed={expandClosed}
                    hovered={hovered} focusedTile={focused} onTile={(id) => setFocused(id)} onHover={setHovered} groupOut={expandGroup}
                  />
                  <ExpandedProjector group={expandGroup} project={projectExpanded} />
                </Canvas>
              </div>
              <div className="eco-expand-ui">
                <div className="eco-expand-head">
                  <span className="eco-num">{LAYERS[expanded].num}</span>
                  <span><strong id={`${uid}-xh`}>{LAYERS[expanded].title}</strong><small>{LAYERS[expanded].subtitle}</small></span>
                </div>
                <button ref={expandBack} type="button" className="eco-btn eco-expand-back" onClick={closeExpand}>Back to the stack</button>
                <ul className="eco-expand-tiles" aria-label={`${LAYERS[expanded].title}: choose one`}>
                  {LAYERS[expanded].tiles.map((t) => (
                    <li key={t.id}>
                      <button type="button" aria-pressed={focused === t.id} onClick={() => setFocused(t.id)}
                        onMouseEnter={() => setHovered(t.id)} onMouseLeave={() => setHovered(null)}>
                        {t.availability !== 'none' && <span className={`eco-dot ${t.availability}`} />}{t.label}
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
          {focusTile && (
            <EcoFocusCard
              tile={focusTile}
              related={expanded !== null ? focusRelated.filter((t) => t.layer === expanded) : focusRelated}
              canTrace={expanded === null}
              getRect={(id) => (expanded !== null ? projectExpanded.current(id) : projectTile.current(id))}
              reduced={reduced}
              studio={studio}
              onSwitch={(id) => { setSelected(id); setFocused(id) }}
              onClose={(trace) => { setFocused(null); if (!trace || expanded !== null) setSelected(null) }}
            />
          )}
        </div>

        <aside className="eco-panel">
          <h3 className="eco-kicker" id={`${uid}-h`}>Explore the stack</h3>
          <ul className="eco-layers">
            {[...LAYERS].map((l, i) => ({ l, i })).reverse().map(({ l, i }) => (
              <li key={l.id}>
                <button type="button" className="eco-layer-btn" aria-pressed={expanded === i} onClick={() => isolate(i)}>
                  <span className="eco-num">{l.num}</span>
                  <span><strong>{l.title}</strong><small>{l.subtitle}</small></span>
                </button>
              </li>
            ))}
          </ul>

          <div className="eco-detail" aria-live="polite">
            {sel ? (
              <>
                <h4 className="eco-kicker">{LAYERS[sel.layer].title}</h4>
                <p className="eco-detail-title">{sel.label}</p>
                {sel.availability !== 'none' && (
                  <p className={`eco-avail ${sel.availability}`}><span className="eco-dot" />{sel.availability === 'available' ? 'Available' : 'Coming soon'}</p>
                )}
                <p className="eco-detail-text">{sel.blurb}</p>
                {relList.length > 0 && (
                  <>
                    <p className="eco-detail-sub">{sel.layer >= 2 ? 'May use' : 'Used by'}</p>
                    <ul className="eco-chips">
                      {relList.map((t) => <li key={t.id}><button type="button" onClick={() => select(t.id)}>{t.label}</button></li>)}
                    </ul>
                  </>
                )}
              </>
            ) : (
              <>
                <h4 className="eco-kicker">System overview</h4>
                <p className="eco-detail-title">Your connected business</p>
                <p className="eco-detail-text">Select a layer to isolate it, or choose an agent to trace the information and tools it may use.</p>
              </>
            )}
          </div>

          <details className="eco-all">
            <summary>All agents and tools</summary>
            {[...LAYERS].reverse().map((l) => (
              <div key={l.id} className="eco-all-group">
                <p className="eco-all-title">{l.num} · {l.title}</p>
                <ul className="eco-chips">
                  {l.tiles.map((t) => (
                    <li key={t.id}><button type="button" aria-pressed={selected === t.id} onClick={() => select(t.id)}>{t.label}</button></li>
                  ))}
                </ul>
              </div>
            ))}
          </details>

          <div className="eco-legend">
            <span><span className="eco-dot available" />Available now</span>
          </div>
          <p className="eco-fine">Illustrative architecture and connections. No live account data or real activity is shown. Customer-facing actions stay subject to your approval controls.</p>
        </aside>
      </div>
      {!bare && <p className="eco-foot">Select a layer again to restore the full stack.</p>}
    </section>
  )
}

// Materials are created once per component instance (outside the Canvas tree is fine: they're plain three objects).
function useMaterialsHost(studio: boolean, look: EcosystemLook) {
  return useMaterials(studio, look)
}

function GroundShadow({ studio }: { studio: boolean }) {
  const tex = useMemo(() => softRectTexture(SLAB.w / SLAB.d, 34), [])
  return (
    <mesh rotation-x={-Math.PI / 2} position={[0.6, -SLAB.h / 2 - 0.02, 0.7]} scale={[SLAB.w * 1.25, SLAB.d * 1.5, 1]}>
      <planeGeometry />
      <meshBasicMaterial map={tex} color={studio ? '#000000' : '#3b2170'} transparent opacity={studio ? 0.6 : 0.28} depthWrite={false} />
    </mesh>
  )
}

export default PremiumLayeredEcosystem
