// Content for PremiumLayeredEcosystem. Every relationship and availability label here is ILLUSTRATIVE (from the
// website reference); confirm current availability and supported integrations before publishing.

export type IconName =
  | 'spark' | 'chat' | 'clipboard' | 'chart' | 'plug' | 'phone' | 'megaphone'
  | 'mail' | 'calendar' | 'card' | 'grid' | 'person' | 'tag' | 'folder' | 'rules'

export type Availability = 'available' | 'soon' | 'none'

export interface EcoTile {
  id: string
  label: string
  icon: IconName
  /** Position on its platform, in platform units: x across (-1..1), z front/back row (-1 back .. 1 front). */
  x: number
  z: number
  /** Width as a share of the platform's usable width. */
  w: number
  availability: Availability
  hero?: boolean
  /** Tile depth in world units (default 1.18). */
  d?: number
  blurb: string
}

export interface EcoLayer {
  id: string
  num: string
  title: string
  subtitle: string
  tiles: EcoTile[]
}

export const LAYERS: EcoLayer[] = [
  {
    id: 'foundation', num: '01', title: 'Business foundation', subtitle: 'Your shared context',
    tiles: [
      { id: 'customers', label: 'Customers', icon: 'person', x: -0.5, z: -0.45, w: 0.47, availability: 'none', blurb: 'Who your customers are and what they have asked for.' },
      { id: 'services', label: 'Services & pricing', icon: 'tag', x: 0.5, z: -0.45, w: 0.47, availability: 'none', blurb: 'What you offer and what it costs.' },
      { id: 'jobs', label: 'Jobs & records', icon: 'folder', x: -0.5, z: 0.55, w: 0.47, availability: 'none', blurb: 'Work booked, done and invoiced.' },
      { id: 'rules', label: 'Payments & rules', icon: 'rules', x: 0.5, z: 0.55, w: 0.47, availability: 'none', blurb: 'How you get paid and what needs your approval.' },
    ],
  },
  {
    id: 'connections', num: '02', title: 'Connections', subtitle: 'Tools and channels',
    tiles: [
      { id: 'messages', label: 'Messages & email', icon: 'mail', x: -0.5, z: -0.45, w: 0.47, availability: 'none', blurb: 'Where customer conversations arrive and drafts go out.' },
      { id: 'calendar', label: 'Calendar', icon: 'calendar', x: 0.5, z: -0.45, w: 0.47, availability: 'none', blurb: 'Your availability and bookings.' },
      { id: 'payments', label: 'Payments', icon: 'card', x: -0.5, z: 0.55, w: 0.47, availability: 'none', blurb: 'Quote links and recorded payments.' },
      { id: 'tools', label: 'Business tools', icon: 'grid', x: 0.5, z: 0.55, w: 0.47, availability: 'none', blurb: 'The other software you already use.' },
    ],
  },
  {
    id: 'workforce', num: '03', title: 'Agentic Team', subtitle: 'Six specialist agents',
    tiles: [
      // Six agents in three rows of two (wide tiles, so the names print large).
      { id: 'sales', label: 'Sales', icon: 'chat', x: -0.5, z: -0.6538, w: 0.47, d: 1, availability: 'available', blurb: 'Replies to enquiries with drafts you approve.' },
      { id: 'jobmanager', label: 'Job Manager', icon: 'clipboard', x: 0.5, z: -0.6538, w: 0.47, d: 1, availability: 'available', blurb: 'Turns enquiries into quotes and jobs.' },
      { id: 'optimisation', label: 'Business Optimisation', icon: 'chart', x: -0.5, z: 0.2692, w: 0.47, d: 1, availability: 'available', blurb: 'Finds what to fix first, from your own records.' },
      { id: 'integrations', label: 'Integrations', icon: 'plug', x: 0.5, z: 0.2692, w: 0.47, d: 1, availability: 'available', blurb: 'Keeps your tools in step.' },
      { id: 'receptionist', label: 'Receptionist', icon: 'phone', x: -0.5, z: 1.1923, w: 0.47, d: 1, availability: 'available', blurb: 'Answers and books calls.' },
      { id: 'socials', label: 'Socials & Marketing', icon: 'megaphone', x: 0.5, z: 1.1923, w: 0.47, d: 1, availability: 'available', blurb: 'Plans and drafts posts for you to approve.' },
    ],
  },
  {
    id: 'intelligence', num: '04', title: 'Intelligence', subtitle: 'Coordination layer',
    tiles: [
      { id: 'growth', label: 'Growth Manager', icon: 'spark', x: 0, z: 0.1, w: 0.62, availability: 'none', hero: true, blurb: 'Coordinates every agent around your goals.' },
    ],
  },
]

/** Illustrative links (agent → tools and information it may use). Traced both ways when a tile is selected. */
export const LINKS: [string, string][] = [
  ['growth', 'sales'], ['growth', 'jobmanager'], ['growth', 'optimisation'], ['growth', 'integrations'], ['growth', 'receptionist'], ['growth', 'socials'],
  ['sales', 'messages'], ['sales', 'calendar'], ['sales', 'customers'], ['sales', 'services'],
  ['jobmanager', 'calendar'], ['jobmanager', 'payments'], ['jobmanager', 'jobs'], ['jobmanager', 'services'],
  ['optimisation', 'tools'], ['optimisation', 'jobs'], ['optimisation', 'rules'],
  ['integrations', 'tools'], ['integrations', 'messages'], ['integrations', 'calendar'], ['integrations', 'payments'],
  ['receptionist', 'messages'], ['receptionist', 'calendar'], ['receptionist', 'customers'],
  ['socials', 'messages'], ['socials', 'tools'], ['socials', 'customers'],
  ['messages', 'customers'], ['calendar', 'jobs'], ['payments', 'rules'], ['tools', 'jobs'],
]

export function related(id: string): Set<string> {
  // Downward from an agent (its tools and records), upward from a tool or record (who uses it).
  const out = new Set<string>([id])
  const layerOf = new Map<string, number>()
  LAYERS.forEach((l, i) => l.tiles.forEach((t) => layerOf.set(t.id, i)))
  const start = layerOf.get(id) ?? 0
  const walk = (from: string, dir: -1 | 1) => {
    for (const [a, b] of LINKS) {
      const [p, q] = layerOf.get(a)! > layerOf.get(b)! ? [a, b] : [b, a] // p is the upper tile
      const next = dir === -1 ? (p === from ? q : null) : (q === from ? p : null)
      if (next && !out.has(next)) {
        out.add(next)
        walk(next, dir)
      }
    }
  }
  walk(id, -1)
  if (start < 3) walk(id, 1)
  if (id === 'growth') return new Set(LAYERS.flatMap((l) => l.tiles.map((t) => t.id)))
  return out
}

export const ALL_TILES = LAYERS.flatMap((l, li) => l.tiles.map((t) => ({ ...t, layer: li })))
