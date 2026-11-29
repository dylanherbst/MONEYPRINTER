// The focus card: when a tile is chosen it lifts out of the stack and flies to the front as a large, readable card,
// while the 3D scene behind it blurs. Closing sends it back into its slot. Built as a real dialog: focus moves into
// it, Esc closes it, focus returns to where it came from. Reduced motion: it simply appears and disappears.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { LAYERS } from './ecosystem-data'
import type { EcoTile } from './ecosystem-data'
import { ICONS } from './ecosystem-textures'

export interface ScreenRect { x: number; y: number; w: number; h: number }
type FocusTile = EcoTile & { layer: number }

const EASE = 'cubic-bezier(.2,.8,.2,1)'

export function EcoFocusCard({ tile, related, getRect, reduced, studio, onClose, onSwitch, canTrace = true }: {
  tile: FocusTile
  related: FocusTile[]
  /** Where the tile currently is on screen, relative to the stage (from the 3D camera). */
  getRect: (id: string) => ScreenRect | null
  reduced: boolean
  studio: boolean
  /** Called after the closing animation; `trace` = keep the tile selected so its connections show. */
  onClose: (trace: boolean) => void
  onSwitch: (id: string) => void
  /** False inside an expanded layer, where the stack's connection lines aren't visible. */
  canTrace?: boolean
}) {
  const card = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const returnFocus = useRef<Element | null>(null)
  const [shown, setShown] = useState(tile)
  const [swap, setSwap] = useState(0)
  const closing = useRef(false)

  /** FLIP: the transform that makes the card sit exactly over the tile. */
  const fromTile = useCallback((id: string) => {
    const el = card.current
    const r = getRect(id)
    if (!el || !r) return null
    const stage = el.offsetParent as HTMLElement | null
    const s = stage?.getBoundingClientRect()
    const c = el.getBoundingClientRect()
    if (!s) return null
    const to = { x: c.left - s.left, y: c.top - s.top, w: c.width, h: c.height }
    const dx = r.x - to.x
    const dy = r.y - to.y
    const sx = Math.max(0.05, r.w / to.w)
    const sy = Math.max(0.05, r.h / to.h)
    return `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${sx.toFixed(3)}, ${sy.toFixed(3)})`
  }, [getRect])

  // Open: fly from the tile to the front.
  useLayoutEffect(() => {
    returnFocus.current = document.activeElement
    const el = card.current
    if (!el) return
    if (!reduced) {
      const from = fromTile(tile.id)
      if (from) {
        el.animate(
          [
            { transform: `${from} perspective(900px) rotateX(22deg)`, opacity: 0.55, filter: 'blur(2px)' },
            { transform: 'none', opacity: 1, filter: 'blur(0px)' },
          ],
          { duration: 680, easing: EASE },
        )
        el.querySelector('.eco-fc-body')?.animate([{ opacity: 0 }, { opacity: 0, offset: 0.35 }, { opacity: 1 }], { duration: 680, easing: 'ease-out' })
      }
    }
    closeBtn.current?.focus({ preventScroll: true })
  }, [])

  // Switching to a connected tile: the card stays, its content cross-fades.
  useEffect(() => {
    if (tile.id === shown.id) return
    if (reduced) { setShown(tile); return }
    const body = card.current?.querySelector('.eco-fc-body')
    const a = body?.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-6px)' }], { duration: 160, easing: 'ease-in' })
    const done = () => { setShown(tile); setSwap((n) => n + 1) }
    if (a) a.onfinish = done
    else done()
  }, [tile, shown.id, reduced])
  useEffect(() => {
    if (!swap || reduced) return
    card.current?.querySelector('.eco-fc-body')?.animate([{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: EASE })
  }, [swap, reduced])

  const close = useCallback((trace: boolean) => {
    if (closing.current) return
    closing.current = true
    const finish = () => {
      onClose(trace)
      const back = returnFocus.current as HTMLElement | null
      if (back && document.contains(back) && typeof back.focus === 'function') back.focus({ preventScroll: true })
    }
    const el = card.current
    const from = el && !reduced ? fromTile(shown.id) : null
    if (!el || !from) { finish(); return }
    el.querySelector('.eco-fc-body')?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 180, fill: 'forwards' })
    const a = el.animate(
      [{ transform: 'none', opacity: 1 }, { transform: `${from} perspective(900px) rotateX(22deg)`, opacity: 0.4 }],
      { duration: 520, easing: 'cubic-bezier(.6,0,.4,1)', fill: 'forwards' },
    )
    a.onfinish = finish
  }, [fromTile, onClose, reduced, shown.id])

  useEffect(() => {
    const on = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close(false) } }
    window.addEventListener('keydown', on)
    return () => window.removeEventListener('keydown', on)
  }, [close])

  const layer = LAYERS[shown.layer]
  const isAgent = shown.layer >= 2
  return (
    <div className="eco-fc-layer">
      <button type="button" className="eco-fc-scrim" aria-label="Close and return to the stack" tabIndex={-1} onClick={() => close(false)} />
      <div
        ref={card}
        className={`eco-fc ${shown.hero ? 'eco-fc-hero' : ''} ${studio ? 'eco-fc-studio' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="eco-fc-title"
      >
        <button ref={closeBtn} type="button" className="eco-fc-close" aria-label="Close" onClick={() => close(false)}>
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <div className="eco-fc-body">
          <div className="eco-fc-head">
            <span className="eco-fc-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="30" height="30"><path d={ICONS[shown.icon]} /></svg>
            </span>
            <div>
              <p className="eco-fc-kicker">{layer.num} · {layer.title}</p>
              <h3 className="eco-fc-title" id="eco-fc-title">{shown.label}</h3>
            </div>
          </div>
          {shown.availability !== 'none' && (
            <p className={`eco-fc-avail ${shown.availability}`}><span className="eco-dot" />{shown.availability === 'available' ? 'Available' : 'Coming soon'}</p>
          )}
          <p className="eco-fc-text">{shown.blurb}</p>
          {related.length > 0 && (
            <>
              <p className="eco-fc-sub">{shown.hero ? 'Coordinates' : isAgent ? 'May use' : 'Used by'}</p>
              <ul className="eco-fc-chips">
                {related.map((t) => (
                  <li key={t.id}>
                    <button type="button" onClick={() => onSwitch(t.id)}>
                      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d={ICONS[t.icon]} /></svg>
                      {t.label}
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <div className="eco-fc-actions">
            {canTrace && <button type="button" className="eco-fc-primary" onClick={() => close(true)}>Show connections</button>}
            <button type="button" className="eco-fc-ghost" onClick={() => close(false)}>Back to the stack</button>
          </div>
          <p className="eco-fc-fine">Illustrative. Confirm availability and integrations before publishing.</p>
        </div>
      </div>
    </div>
  )
}
