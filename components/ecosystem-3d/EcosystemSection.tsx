'use client'
// Homepage wrapper for PremiumLayeredEcosystem (Next.js App Router).
// three.js only loads in the browser (ssr: false) and only when the section comes within 600 px of the screen, so it
// never slows the hero. The placeholder keeps the section's height, so nothing jumps when the 3D arrives.
import dynamic from 'next/dynamic'
import { useEffect, useRef, useState } from 'react'

// Measure the real section height at 390 px and 1440 px once it renders, and set --eco-slot-h to match.
const SLOT = { minHeight: 'var(--eco-slot-h, 780px)' }

const PremiumLayeredEcosystem = dynamic(() => import('./PremiumLayeredEcosystem'), {
  ssr: false,
  loading: () => <div style={SLOT} aria-hidden="true" />,
})

// Homepage: tiles only, no layer names beside the stack. Layers a little closer and seen more from above, so the
// camera zooms in further and the printed labels are easier to read.
const BARE_LOOK = { sideLabels: false, maxGap: 3.3, elevation: 40, azimuth: -22, fitWidth: 0.85 }

export function EcosystemSection({ dark = false }: { dark?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [near, setNear] = useState(false)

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
      {near ? <PremiumLayeredEcosystem studio={dark} scrollLinked bare look={BARE_LOOK} /> : <div style={SLOT} aria-hidden="true" />}
    </div>
  )
}

export default EcosystemSection
