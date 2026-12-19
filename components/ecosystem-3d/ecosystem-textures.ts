// Crisp label, icon and glow textures drawn on canvas (no font or image downloads). Redrawn once web fonts load.
import * as THREE from 'three'
import type { Availability, IconName } from './ecosystem-data'

export const ICONS: Record<IconName, string> = {
  spark: 'M12 2.8l2.1 6.6 6.6 2.1-6.6 2.1-2.1 6.6-2.1-6.6-6.6-2.1 6.6-2.1z',
  chat: 'M4 5.5h16v10.5H10l-5 4v-4H4z',
  clipboard: 'M9 3.5h6v3H9z M7 5H5.5v15.5h13V5H17 M8.5 11.5h7 M8.5 15.5h5',
  chart: 'M4 20.5h16 M6.5 17V11 M11 17V6 M15.5 17v-4.5 M19 17V8.5',
  plug: 'M9 3v4.5 M15 3v4.5 M6.5 7.5h11v3a5.5 5.5 0 0 1-11 0z M12 16v5',
  phone: 'M6 3.5h3.5l1.8 4.6-2.3 1.4a10.5 10.5 0 0 0 5.5 5.5l1.4-2.3 4.6 1.8V18a2.5 2.5 0 0 1-2.5 2.5A15 15 0 0 1 3.5 6 2.5 2.5 0 0 1 6 3.5z',
  megaphone: 'M3.5 10v4h3.5l7.5 5V5L7 10z M18 8.5a5 5 0 0 1 0 7',
  share: 'M15 6a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M3 12a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M15 18a3 3 0 1 0 6 0a3 3 0 1 0 -6 0 M8.6 10.7l6.8-3.4 M8.6 13.3l6.8 3.4',
  target: 'M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0 M7 12a5 5 0 1 0 10 0a5 5 0 1 0 -10 0 M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0',
  mail: 'M3.5 5.5h17v13h-17z M4 6.5l8 6.5 8-6.5',
  calendar: 'M4 6h16v14.5H4z M4 10.5h16 M8.5 3.5V8 M15.5 3.5V8',
  card: 'M3 6h18v12.5H3z M3 10.5h18 M6.5 15h4.5',
  grid: 'M4 4h7v7H4z M13 4h7v7h-7z M4 13h7v7H4z M13 13h7v7h-7z',
  person: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4.5 20.5a7.5 7.5 0 0 1 15 0',
  tag: 'M3.5 11.5v-8h8l9 9-8 8z M8 8h.01',
  folder: 'M3.5 6h6l2 2h9v11.5h-17z',
  rules: 'M5.5 3.5h13v17h-13z M8.5 8.5h7 M8.5 12.5h7 M8.5 16.5h4.5',
  code: 'M8 7l-5 5 5 5 M16 7l5 5-5 5 M13.5 4.5l-3 15',
  team: 'M8.5 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z M2.5 20a6 6 0 0 1 12 0 M15.5 4.5a3.2 3.2 0 1 1 0 6.4 M17 14a5.5 5.5 0 0 1 4.5 6',
}

export interface Palette { ink: string; muted: string; badge: string; badgeInk: string; layerLabel: string }
export const LIGHT: Palette = { ink: '#241340', muted: '#5d5373', badge: '#efe7ff', badgeInk: '#6a3fd0', layerLabel: '#7a52d6' }
export const STUDIO: Palette = { ink: '#f6f2ff', muted: '#cbbfe6', badge: 'rgba(255,255,255,0.12)', badgeInk: '#e6dbff', layerLabel: '#cdb6ff' }

const DISPLAY = '"Outfit Variable", "Outfit", "Hanken Grotesk Variable", "Hanken Grotesk", system-ui, sans-serif'

function rr(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
}

function wrap(g: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let cur = ''
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w
    if (g.measureText(next).width > maxW && cur) { lines.push(cur); cur = w } else cur = next
  }
  if (cur) lines.push(cur)
  return lines.slice(0, 2)
}

function makeTexture(canvas: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  t.generateMipmaps = true
  t.minFilter = THREE.LinearMipmapLinearFilter
  return t
}

/** Top-face artwork for a tile: icon badge + label. Aspect = tile width / depth. */
export function tileTexture(label: string, icon: IconName, aspect: number, p: Palette, hero = false, availability: Availability = 'none') {
  const W = 1024
  const H = Math.round(W / aspect)
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const draw = () => {
    const g = c.getContext('2d')!
    g.clearRect(0, 0, W, H)
    const pad = H * 0.2
    const b = H * 0.52 // badge size
    const bx = pad
    const by = (H - b) / 2
    rr(g, bx, by, b, b, b * 0.28)
    g.fillStyle = hero ? 'rgba(255,255,255,0.18)' : p.badge
    g.fill()
    if (hero) { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 2; g.stroke() }
    g.save()
    g.translate(bx + b * 0.2, by + b * 0.2)
    g.scale((b * 0.6) / 24, (b * 0.6) / 24)
    g.strokeStyle = hero ? '#ffffff' : p.badgeInk
    g.lineWidth = 1.9
    g.lineCap = 'round'
    g.lineJoin = 'round'
    g.stroke(new Path2D(ICONS[icon]))
    g.restore()
    const tx = bx + b + pad * 0.75
    const maxW = W - tx - pad * (availability === 'none' ? 1 : 2.2)
    let size = Math.min(H * 0.27, 96)
    g.font = `600 ${size}px ${DISPLAY}`
    let lines = wrap(g, label, maxW)
    while (lines.length > 1 && size > H * 0.2) {
      size -= 2
      g.font = `600 ${size}px ${DISPLAY}`
      lines = wrap(g, label, maxW)
      if (lines.length === 1 || g.measureText(label).width <= maxW) break
    }
    g.fillStyle = hero ? '#ffffff' : p.ink
    g.textBaseline = 'middle'
    const lh = size * 1.1
    const y0 = H / 2 - ((lines.length - 1) * lh) / 2
    lines.forEach((ln, i) => g.fillText(ln, tx, y0 + i * lh))
  }
  draw()
  const tex = makeTexture(c)
  return { tex, redraw: () => { draw(); tex.needsUpdate = true } }
}

/** "03 / AGENTIC TEAM" printed on the platform surface. */
export function layerTexture(num: string, title: string, p: Palette) {
  const W = 1024
  const H = 128
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const draw = () => {
    const g = c.getContext('2d')!
    g.clearRect(0, 0, W, H)
    g.font = `700 54px ${DISPLAY}`
    ;(g as CanvasRenderingContext2D & { letterSpacing: string }).letterSpacing = '9px'
    g.fillStyle = p.layerLabel
    g.textBaseline = 'middle'
    g.fillText(`${num} / ${title.toUpperCase()}`, 6, H / 2)
  }
  draw()
  const tex = makeTexture(c)
  return { tex, redraw: () => { draw(); tex.needsUpdate = true } }
}

/** Soft radial blob: used for contact shadows, ambient occlusion between layers and glows. */
export function radialTexture(inner = 'rgba(255,255,255,1)', outer = 'rgba(255,255,255,0)', stops: [number, string][] = []) {
  const s = 256
  const c = document.createElement('canvas')
  c.width = s
  c.height = s
  const g = c.getContext('2d')!
  const gr = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2)
  gr.addColorStop(0, inner)
  for (const [o, col] of stops) gr.addColorStop(o, col)
  gr.addColorStop(1, outer)
  g.fillStyle = gr
  g.fillRect(0, 0, s, s)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

/** Rounded-rect soft shadow (for slabs): a blurred rounded rectangle, white on transparent. */
export function softRectTexture(aspect: number, blurPx = 26) {
  const W = 512
  const H = Math.round(W / aspect)
  const c = document.createElement('canvas')
  c.width = W
  c.height = H
  const g = c.getContext('2d')!
  g.filter = `blur(${blurPx}px)`
  g.fillStyle = '#fff'
  rr(g, blurPx * 2, blurPx * 2, W - blurPx * 4, H - blurPx * 4, H * 0.18)
  g.fill()
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export async function whenFontsReady() {
  try {
    await Promise.all([
      document.fonts.load(`600 48px ${DISPLAY}`),
      document.fonts.load(`700 48px ${DISPLAY}`),
    ])
    await document.fonts.ready
  } catch {
    /* fall back to system fonts */
  }
}
