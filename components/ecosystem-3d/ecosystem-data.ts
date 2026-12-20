// Content for PremiumLayeredEcosystem. Every relationship and availability label here is ILLUSTRATIVE (from the
// website reference); confirm current availability and supported integrations before publishing.

export type IconName =
  | 'spark' | 'chat' | 'clipboard' | 'chart' | 'plug' | 'phone' | 'megaphone'
  | 'mail' | 'calendar' | 'card' | 'grid' | 'person' | 'tag' | 'folder' | 'rules' | 'share' | 'target' | 'code' | 'team'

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
    id: 'workforce', num: '03', title: 'Agentic Team', subtitle: 'Twelve specialist agents',
    tiles: [
      { id: 'receptionist', label: 'Receptionist', icon: 'phone', x: -0.835, z: -0.45, w: 0.155, availability: 'available', blurb: 'Answers calls and messages and books appointments.' },
      { id: 'sales', label: 'Sales', icon: 'chat', x: -0.5, z: -0.45, w: 0.155, availability: 'available', blurb: 'Qualifies leads, drafts quotes and follows up.' },
      { id: 'jobmanager', label: 'Job Manager', icon: 'clipboard', x: -0.167, z: -0.45, w: 0.155, availability: 'available', blurb: 'Runs each job from quote to paid.' },
      { id: 'niche', label: 'Niche Operations', icon: 'target', x: 0.167, z: -0.45, w: 0.155, availability: 'available', blurb: 'Attendance, timetables and members who stop coming.' },
      { id: 'bookkeeper', label: 'Bookkeeper', icon: 'card', x: 0.5, z: -0.45, w: 0.155, availability: 'available', blurb: 'Keeps your books up to date for you to approve. On Pro.' },
      { id: 'people', label: 'Payroll & People', icon: 'team', x: 0.835, z: -0.45, w: 0.155, availability: 'available', blurb: 'Rosters, timesheets, leave and pay-run checks. On Pro.' },
      { id: 'marketing', label: 'Marketing', icon: 'megaphone', x: -0.835, z: 0.55, w: 0.155, availability: 'available', blurb: 'Campaigns you approve, and review requests.' },
      { id: 'social', label: 'Social', icon: 'share', x: -0.5, z: 0.55, w: 0.155, availability: 'available', blurb: 'Posts to Instagram and Facebook once you approve, and shows what each post brought in.' },
      { id: 'optimisation', label: 'Optimisation', icon: 'chart', x: -0.167, z: 0.55, w: 0.155, availability: 'available', blurb: 'Reads your records and reports what’s slipping.' },
      { id: 'integrations', label: 'Integration & Migration', icon: 'plug', x: 0.167, z: 0.55, w: 0.155, availability: 'available', blurb: 'Checks connections and imports your contacts.' },
      { id: 'recruitment', label: 'Recruitment', icon: 'person', x: 0.5, z: 0.55, w: 0.155, availability: 'available', blurb: 'Job ads, your careers page and ranked applicants. On Pro.' },
      { id: 'engineer', label: 'Software Engineering', icon: 'code', x: 0.835, z: 0.55, w: 0.155, availability: 'available', blurb: 'Builds custom tools the app doesn’t have yet. On Pro.' },
    ],
  },
  {
    id: 'intelligence', num: '04', title: 'Intelligence', subtitle: 'Your team lead',
    tiles: [
      { id: 'growth', label: 'Growth Manager', icon: 'spark', x: 0, z: 0.1, w: 0.62, availability: 'available', hero: true, blurb: 'The team lead: sets priorities, sends work to the right agent and tracks results.' },
    ],
  },
]

/** Illustrative links (agent → tools and information it may use). Traced both ways when a tile is selected. */
export const LINKS: [string, string][] = [
  ['growth', 'receptionist'], ['growth', 'sales'], ['growth', 'jobmanager'], ['growth', 'niche'],
  ['growth', 'marketing'], ['growth', 'social'], ['growth', 'optimisation'], ['growth', 'integrations'], ['growth', 'bookkeeper'], ['growth', 'recruitment'], ['growth', 'people'], ['growth', 'engineer'],
  ['people', 'calendar'], ['people', 'payments'], ['people', 'rules'], ['engineer', 'tools'], ['engineer', 'jobs'],
  ['bookkeeper', 'payments'], ['bookkeeper', 'jobs'], ['bookkeeper', 'rules'],
  ['receptionist', 'messages'], ['receptionist', 'calendar'], ['receptionist', 'customers'],
  ['sales', 'messages'], ['sales', 'customers'], ['sales', 'services'],
  ['jobmanager', 'calendar'], ['jobmanager', 'payments'], ['jobmanager', 'jobs'], ['jobmanager', 'services'],
  ['niche', 'calendar'], ['niche', 'customers'], ['niche', 'jobs'],
  ['marketing', 'messages'], ['marketing', 'customers'],
  ['social', 'tools'], ['social', 'customers'],
  ['optimisation', 'tools'], ['optimisation', 'jobs'], ['optimisation', 'rules'],
  ['integrations', 'tools'], ['integrations', 'messages'], ['integrations', 'calendar'], ['integrations', 'payments'], ['integrations', 'customers'],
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
