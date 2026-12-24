/**
 * The little the page and the 3D world share. The page writes where the visitor is
 * (scroll travel, pointer, intro progress); the world writes back how far it has walked.
 * Plain mutable object on purpose: it is read every frame, never rendered by React.
 */
export const world = {
  /** Fractional index into the camera keyframes, from the scroll position. */
  travel: 0,
  /** 0 → 1 once the preloader parts: the camera glides in and the name rises. */
  intro: 0,
  /** Pointer position, -1 … 1 on both axes (mouse only). */
  pointerX: 0,
  pointerY: 0,
  /** Stop rendering while a full-screen overlay covers the world. */
  paused: false,
  /** Build progress for the preloader, 0 … 1. */
  progress: 0,
  /** True once the world is built (or has failed and the page has given up on it). */
  settled: false,
  /** True only when the world is built and drawing. */
  ready: false,
  /** Metres walked from the plaza, and the length of the whole walk. */
  metres: 0,
  length: 0,
}

/**
 * Whether the browser offers WebGL 2 at all. Creating a context just to ask costs real
 * time (and a second GPU context) on a phone, so this only checks for the API: if the
 * renderer then cannot get a context, the world fails over to the flat background.
 */
export function webglAvailable() {
  return typeof window !== 'undefined' && 'WebGL2RenderingContext' in window
}
