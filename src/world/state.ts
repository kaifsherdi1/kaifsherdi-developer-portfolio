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

export function webglAvailable() {
  try {
    const canvas = document.createElement('canvas')
    return !!canvas.getContext('webgl2')
  } catch {
    return false
  }
}
