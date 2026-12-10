'use client'
// Homepage wrapper for PremiumLayeredEcosystem (Next.js App Router).
// three.js only loads in the browser (ssr: false) and only when the section comes within 600 px of the screen, so it
// never slows the hero. The placeholder keeps the section's height, so nothing jumps when the 3D arrives.
import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'
import { TONE_EVENT, savedTone, type Tone } from '../hero-tree/ToneToggle'

// Measure the real section height at 390 px and 1440 px once it renders, and set --eco-slot-h to match.
const SLOT = { minHeight: 'var(--eco-slot-h, 780px)' }

const PremiumLayeredEcosystem = dynamic(() => import('./PremiumLayeredEcosystem'), {
  ssr: false,
  loading: () => <div style={SLOT} aria-hidden="true" />,
})

// Homepage: tiles only, no layer names beside the stack.
const BARE_LOOK = { sideLabels: false }

/** `tone` follows the V2 hero's light/dark switch (dark uses the component's studio lighting); `dark` is the old flag. */
export function EcosystemSection({ dark = false, tone }: { dark?: boolean; tone?: Tone }) {
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)
  const [isDark, setIsDark] = useState(tone ? tone === 'dark' : dark)
  useEffect(() => {
    if (!tone) return
    setIsDark(savedTone(tone) === 'dark')
    const on = (e: Event) => setIsDark((e as CustomEvent<Tone>).detail === 'dark')
    window.addEventListener(TONE_EVENT, on)
    return () => window.removeEventListener(TONE_EVENT, on)
  }, [tone])

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setNear(true); io.disconnect() }
    }, { rootMargin: '600px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <div ref={ref}>
      {near ? <PremiumLayeredEcosystem studio={isDark} scrollLinked bare look={BARE_LOOK} /> : <div style={SLOT} aria-hidden="true" />}
    </div>
  )
}

export default EcosystemSection
