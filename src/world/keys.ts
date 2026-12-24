import { projects } from '../data/content'
import type { SectionId } from '../data/content'
import { EXHIBITS } from './exhibits'
import { BOARD, EYE, fovFor, KEYS, SCREENS, screenZ } from './layout'
import type { Key } from './layout'

/**
 * The camera's stops for the current screen.
 *
 * Wide screens (over 1100 px) use `KEYS`: the camera walks the right side of the hall,
 * turned towards the exhibits on the left, while the page's copy keeps to the right half.
 *
 * Narrower screens have no room beside the exhibits, so the page gives each one a viewing
 * window of its own (`[data-window]` blocks, and the project media buttons). When a window
 * is in the middle of the screen, the camera stands square in front of its banner or
 * screen, at the distance that makes it fill a set share of the view: that share is what
 * the window heights in `index.css` are sized for.
 */
export const NARROW_QUERY = '(max-width: 1100px)'

/** Share of the screen height a banner fills at its stop (window: 64svh), and at most of the width. */
const BOARD_FILL_H = 0.52
const BOARD_FILL_W = 0.78
/** Share of the width a project screen fills at its stop, and at most of the height (window: up to 58svh). */
const SCREEN_FILL_W = 0.9
const SCREEN_FILL_H = 0.45

function lens(aspect: number) {
  const tanV = Math.tan((fovFor(aspect) * Math.PI) / 360)
  return { tanV, tanH: tanV * aspect }
}

function facingBoard(id: string, beat: SectionId, aspect: number): Key {
  const e = EXHIBITS.find((x) => x.id === id)
  if (!e) throw new Error(`No exhibit "${id}"`)
  const { tanV, tanH } = lens(aspect)
  const d = Math.max(BOARD.h / (BOARD_FILL_H * 2 * tanV), BOARD.w / (BOARD_FILL_W * 2 * tanH))
  const turn = -e.side * BOARD.yaw
  const x = e.side * BOARD.offset
  const y = BOARD.plinth + BOARD.h / 2
  return {
    beat,
    el: `[data-window="${id}"]`,
    at: 0.5,
    pos: [x + Math.sin(turn) * d, y + 0.04, e.z + Math.cos(turn) * d],
    look: [x, y, e.z],
  }
}

function facingScreen(index: number, aspect: number): Key {
  const { tanV, tanH } = lens(aspect)
  const d = Math.max(SCREENS.w / (SCREEN_FILL_W * 2 * tanH), SCREENS.h / (SCREEN_FILL_H * 2 * tanV))
  const z = screenZ(index)
  return {
    beat: 'projects',
    el: `[data-exhibit="${projects[index].slug}"] .work__media`,
    at: 0.5,
    pos: [SCREENS.x + Math.sin(SCREENS.yaw) * d, 1.85, z + Math.cos(SCREENS.yaw) * d],
    look: [SCREENS.x, SCREENS.y, z],
  }
}

export function cameraKeys(narrow: boolean, aspect: number): Key[] {
  if (!narrow) return KEYS
  const keep = (beat: SectionId) => KEYS.filter((k) => k.beat === beat)
  return [
    ...keep('home'),
    ...keep('about'),
    ...keep('expertise'),
    { beat: 'experience', at: 0.02, pos: [0, EYE, -52], look: [0, 2.2, -78] },
    ...['exp-now', 'exp-live', 'exp-inhouse'].map((id) => facingBoard(id, 'experience', aspect)),
    { beat: 'projects', at: 0.02, pos: [0, 1.7, -88], look: [0, 2.4, -114] },
    ...projects.map((_, i) => facingScreen(i, aspect)),
    { beat: 'education', at: 0.02, pos: [0, 1.7, -137], look: [0, 2.2, -160] },
    ...['edu-0', 'edu-1', 'edu-cert'].map((id) => facingBoard(id, 'education', aspect)),
    ...keep('contact'),
  ]
}
