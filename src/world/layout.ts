import { projects } from '../data/content'
import type { SectionId } from '../data/content'

/**
 * The plan of the walk, in metres. The plaza is at z = 0 with the name standing on it;
 * the camera starts in front (positive z) and walks down the hall towards negative z.
 */

/** An arch: straight legs topped by a half circle. `radius` is the inner radius (half the opening). */
export type ArchSpec = { radius: number; frame: number; legs: number; depth: number }

/** The gate in the middle of the name. */
export const GATE: ArchSpec = { radius: 3.1, frame: 0.85, legs: 3.6, depth: 2 }
/** The repeated arches of the hall. */
export const HALL_ARCH: ArchSpec = { radius: 3.9, frame: 0.58, legs: 2.4, depth: 0.85 }
export const HALL = { start: -6, step: 4, count: 40 }
export const HALL_END = HALL.start - HALL.step * (HALL.count - 1)
/** A second gate where the hall opens onto the last court. */
export const EXIT_Z = HALL_END - 6
/** The great arch the walk ends at. */
export const FINALE: ArchSpec & { z: number } = { radius: 9.5, frame: 1.3, legs: 5.6, depth: 3, z: -210 }

/** The name, split either side of the gate. */
export const NAME = { left: 'KAIF', right: 'SHERDI', cap: 7, depth: 1.8, gap: 2.1 }

/**
 * The project screens: one per project, on stands along the left of the hall, turned a
 * little towards the walker. `x`/`y` place the middle of the screen; `w`/`h` are 16:9;
 * `view` is how far before each screen the camera stops. Tuned so that, at a stop on a
 * 16:10 desktop, the screen fills the left half nearly face-on, clear of the page's copy.
 */
export const SCREENS = { x: -2, y: 2.3, w: 3.2, h: 1.8, yaw: 0.2, start: -102, step: 6.4, view: 5.5 }
export const screenZ = (i: number) => SCREENS.start - i * SCREENS.step

/**
 * The printed banners: `w`/`h` of the board (the face keeps its 640 × 1440 canvas shape),
 * the plinth under it, how far from the middle of the hall it stands and how far it turns
 * towards the path.
 */
export const BOARD = { w: 1.25, h: (1.25 * 1440) / 640, plinth: 0.22, offset: 2.75, yaw: 0.52 }

/** Vertical field of view for a screen shape: wider on tall phones, 46° on desktops. */
export function fovFor(aspect: number) {
  const t = Math.min(1, Math.max(0, (aspect - 0.6) / 0.9))
  return 62 - 16 * t * t * (3 - 2 * t)
}

/** Eye height while walking. */
export const EYE = 1.65

export type Key = {
  /** The section this view belongs to … */
  beat: SectionId
  /** … and where in it (0 = its top reaches mid-screen, 1 = its bottom does). */
  at: number
  /** Measure `at` against this element inside the section instead (a selector). */
  el?: string
  pos: [number, number, number]
  look: [number, number, number]
}

/** Camera keyframes. The first is re-framed at runtime so the name fills the width. */
export const KEYS: Key[] = [
  { beat: 'home', at: 0, pos: [0, 2.2, 56], look: [0, 6, 0] },
  { beat: 'home', at: 0.62, pos: [0, 2, 17], look: [0, 4.4, -6] },
  { beat: 'about', at: 0, pos: [0, 1.8, 3], look: [0, 2.6, -20] },
  { beat: 'about', at: 0.55, pos: [0.9, EYE, -15], look: [0.4, 2, -34] },
  { beat: 'expertise', at: 0.1, pos: [0, EYE, -31], look: [0, 2.3, -56] },
  { beat: 'expertise', at: 0.8, pos: [-0.5, EYE, -44], look: [0.3, 2.2, -70] },
  // Experience and Education: walk the right side of the hall, turned towards the
  // banners on the left wall (the page's copy keeps to the right half meanwhile).
  { beat: 'experience', at: 0.1, pos: [1.15, 1.7, -57], look: [-1.7, 2.1, -71] },
  { beat: 'experience', at: 0.88, pos: [1.2, 1.7, -72], look: [-1.6, 2.1, -86] },
  { beat: 'projects', at: 0.04, pos: [0, 1.7, -90], look: [0, 2.4, -116] },
  // Projects: one stop per project, standing in front of its screen while its text is
  // read (the middle of that project's block on the page is at mid-screen).
  ...projects.map<Key>((p, i) => {
    const z = screenZ(i)
    return {
      beat: 'projects',
      el: `[data-exhibit="${p.slug}"]`,
      at: 0.5,
      pos: [1, 1.75, z + SCREENS.view],
      look: [-1.2, 2.05, z - 6],
    }
  }),
  { beat: 'education', at: 0.08, pos: [1.15, 1.7, -138.5], look: [-1.7, 2.1, -152] },
  { beat: 'education', at: 0.9, pos: [1.2, 1.7, -148], look: [-1.5, 2.2, -162] },
  { beat: 'contact', at: 0.08, pos: [0, 1.75, -166], look: [0, 4.2, FINALE.z] },
  { beat: 'contact', at: 0.85, pos: [0, 2.05, -184], look: [0, 5.6, FINALE.z] },
]

/** Section names written on the floor of the hall, where the camera will look down on them. */
export const FLOOR_WORDS = [
  { text: 'ABOUT', z: -23 },
  { text: 'EXPERTISE', z: -40 },
  { text: 'EXPERIENCE', z: -68 },
  { text: 'PROJECTS', z: -98 },
  { text: 'EDUCATION', z: -154 },
  { text: 'CONTACT', z: -192 },
]
