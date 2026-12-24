import { certifications, education, profile, projects, roles } from '../data/content'
import { screenZ } from './layout'
import type { Exhibit } from './parts/banners'
import type { ScreenSpec } from './parts/screens'

/**
 * What the banners in the hall say, and where they stand. Everything comes from the
 * site's content, so the boards and the page always agree.
 *
 * The camera turns towards the left wall in Experience, Projects and Education (see
 * `layout.ts`), so those exhibits stand on the left while the page's copy keeps to the right.
 */
const two = (n: number) => String(n).padStart(2, '0')
const host = (url: string) => new URL(url).host.replace(/^www\./, '')
const span = (r: (typeof roles)[number]) => `${r.start.label} — ${r.end ? r.end.label : 'Present'}`
const shot = (slug: string) => {
  const p = projects.find((x) => x.slug === slug)
  if (!p?.image) return undefined
  return { src: `${p.image.base}-800.webp`, label: p.live ? host(p.live) : p.title }
}

const freelance = roles.find((r) => !r.end) ?? roles[0]
const inHouse = roles.find((r) => r.end) ?? roles[roles.length - 1]
const clientShots = ['city-florist', 'tawfiq-careers'].map(shot).filter((s) => s !== undefined)

export const EXHIBITS: Exhibit[] = [
  // The way into the hall, one board either side.
  {
    id: 'hello',
    side: -1,
    z: -8,
    kicker: 'Welcome',
    title: profile.name,
    detail: profile.statement,
    footer: profile.location,
    mark: 'HELLO',
  },
  {
    id: 'years',
    side: 1,
    z: -8,
    kicker: profile.title,
    title: `${profile.experience} of shipping`,
    detail: 'In-house at 7Crore Technologies, then freelancing for clients of my own.',
    tags: ['React.js', 'MERN Stack', 'Laravel', 'MySQL'],
    footer: profile.availability,
    mark: '2+',
  },

  // Experience: the career, most recent first.
  {
    id: 'exp-now',
    side: -1,
    z: -68,
    kicker: `Now — ${freelance.company}`,
    title: freelance.role,
    detail: freelance.summary,
    tags: freelance.stack.slice(0, 5),
    footer: `${span(freelance)} · Remote`,
    mark: 'NOW',
  },
  {
    id: 'exp-live',
    side: -1,
    z: -74,
    kicker: 'Now — Client work',
    title: 'Live client sites',
    detail: 'A florist in Hubballi, a career consultancy in Riyadh and a cosmetics store in Dubai.',
    pictures: clientShots,
    mark: 'LIVE',
  },
  {
    id: 'exp-inhouse',
    side: -1,
    z: -80,
    kicker: `${inHouse.start.year} — ${inHouse.end?.year ?? ''} · In-house`,
    title: inHouse.company,
    detail: `${inHouse.role}. ${inHouse.summary}`,
    tags: inHouse.stack.slice(0, 4),
    footer: `${span(inHouse)} · Hubli`,
    mark: String(inHouse.start.year),
  },

  // Education.
  ...education.map<Exhibit>((e, i) => ({
    id: `edu-${i}`,
    side: -1,
    z: -146 - i * 5,
    kicker: `${e.period.replace(/\s/g, ' ')} · Education`,
    title: e.degree,
    detail: `${e.field}. ${e.school}.`,
    footer: e.note,
    mark: i === 0 ? 'B.E.' : 'DIP.',
  })),
  {
    id: 'edu-cert',
    side: -1,
    z: -156,
    kicker: 'Education — Certificates',
    title: 'Certifications',
    lines: certifications.map((c) => `${c.title} · ${c.issuer}`),
    mark: 'CERT.',
  },
]

/** Projects: one screen per project, in the order the page lists them. */
export const PROJECT_SCREENS: ScreenSpec[] = projects.map((p, i) => ({
  z: screenZ(i),
  index: `${two(i + 1)} / ${two(projects.length)}`,
  title: p.title,
  category: p.category,
  stack: p.stack,
  scope: p.scope,
  picture: p.image ? { src: `${p.image.base}-800.webp`, label: p.live ? host(p.live) : p.title } : undefined,
  sketch: p.image ? undefined : p.blueprint,
  mark: two(i + 1),
}))
