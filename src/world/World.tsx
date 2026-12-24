import { useEffect, useRef } from 'react'
import { gsap, prefersReducedMotion, ScrollTrigger } from '../lib/motion'
import { scrollTop } from '../lib/scroll'
import { cameraKeys, NARROW_QUERY } from './keys'
import type { Key } from './layout'
import { webglAvailable, world } from './state'
import type { Engine } from './engine'

type Props = {
  /** The preloader has parted: start the intro. */
  entered: boolean
  onReady: () => void
  onFail: () => void
}

const narrowQuery = window.matchMedia(NARROW_QUERY)
const currentKeys = () => cameraKeys(narrowQuery.matches, window.innerWidth / Math.max(1, window.innerHeight))

/** The page's viewing windows for the exhibits (small screens only; see `keys.ts`). */
const WINDOWS = '[data-window], .projects .work__media'

/**
 * Where each camera keyframe sits on the page: the scroll offset at which the camera
 * should be standing at that keyframe. Kept strictly increasing.
 */
function measureAnchors(keys: Key[]) {
  const vh = window.innerHeight
  const max = Math.max(1, document.documentElement.scrollHeight - vh)
  const anchors = keys.map((k) => {
    const el = (k.el && document.querySelector<HTMLElement>(k.el)) || document.getElementById(k.beat)
    if (!el) return 0
    const top = el.getBoundingClientRect().top + window.scrollY
    return top - vh * 0.5 + k.at * el.offsetHeight
  })
  anchors[0] = 0
  anchors[anchors.length - 1] = max
  for (let i = 1; i < anchors.length; i++) anchors[i] = Math.min(max, Math.max(anchors[i], anchors[i - 1] + 1))
  return anchors
}

function travelAt(y: number, anchors: number[]) {
  if (y <= anchors[0]) return 0
  for (let i = 0; i < anchors.length - 1; i++) {
    if (y <= anchors[i + 1]) return i + (y - anchors[i]) / Math.max(1, anchors[i + 1] - anchors[i])
  }
  return anchors.length - 1
}

/**
 * The 3D world behind the page. The engine (three.js and the scene) loads as its own chunk;
 * if WebGL is missing or anything fails, the page carries on with its flat background.
 */
export function World({ entered, onReady, onFail }: Props) {
  const host = useRef<HTMLDivElement>(null)
  const callbacks = useRef({ onReady, onFail })

  useEffect(() => {
    callbacks.current = { onReady, onFail }
  }, [onReady, onFail])

  useEffect(() => {
    const el = host.current
    if (!el) return
    const fail = (error?: unknown) => {
      if (error) console.warn('3D world unavailable; using the flat background.', error)
      world.settled = true
      world.ready = false
      callbacks.current.onFail()
    }
    if (!webglAvailable()) {
      fail()
      return
    }

    const canvas = document.createElement('canvas')
    canvas.className = 'world__canvas'
    el.appendChild(canvas)
    let engine: Engine | null = null
    let cancelled = false
    let keys = currentKeys()
    let anchors = measureAnchors(keys)
    // Page extents of the viewing windows; while one is in the middle of the screen the
    // veil over the world lifts, so its exhibit is seen clearly.
    let bands: [number, number][] = []
    let inWindow = false
    let lastTravel = -1
    let dirty = true
    let start = 0

    const remeasure = () => {
      keys = currentKeys()
      engine?.setKeys(keys)
      anchors = measureAnchors(keys)
      bands = narrowQuery.matches
        ? Array.from(document.querySelectorAll<HTMLElement>(WINDOWS))
            .filter((w) => w.offsetHeight > 0)
            .map((w) => {
              const top = w.getBoundingClientRect().top + window.scrollY
              return [top, top + w.offsetHeight]
            })
        : []
      dirty = true
    }
    const watchWindows = () => {
      if (!bands.length) {
        if (inWindow) document.documentElement.removeAttribute('data-window')
        inWindow = false
        return
      }
      const mid = scrollTop() + window.innerHeight / 2
      const band = window.innerHeight * 0.1
      const now = bands.some(([top, bottom]) => mid + band > top && mid - band < bottom)
      if (now === inWindow) return
      inWindow = now
      document.documentElement.toggleAttribute('data-window', now)
    }
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      world.pointerX = (e.clientX / window.innerWidth) * 2 - 1
      world.pointerY = -((e.clientY / window.innerHeight) * 2 - 1)
    }
    const resize = new ResizeObserver(() => {
      engine?.resize()
      remeasure()
    })
    // The page's own height changes too (the windows appear once the world is ready,
    // fonts and images settle): measure again whenever it does.
    const content = new ResizeObserver(() => remeasure())
    content.observe(document.body)
    const tick = (time: number, deltaMs: number) => {
      if (!engine || world.paused || document.hidden) return
      watchWindows()
      world.travel = travelAt(scrollTop(), anchors)
      // With reduced motion nothing moves on its own: draw only when the view changes.
      if (prefersReducedMotion() && !dirty && Math.abs(world.travel - lastTravel) < 1e-4) return
      lastTravel = world.travel
      dirty = false
      engine.update(time - start, Math.min(deltaMs / 1000, 0.1))
    }

    ;(async () => {
      try {
        world.progress = 0.08
        const { Engine, pickQuality } = await import('./engine')
        if (cancelled) return
        world.progress = 0.18
        engine = new Engine(canvas, pickQuality())
        engine.setKeys(keys)
        await engine.build((p) => {
          if (!cancelled) world.progress = 0.18 + p * 0.82
        })
        if (cancelled) return
        start = gsap.ticker.time
        resize.observe(canvas)
        ScrollTrigger.addEventListener('refresh', remeasure)
        window.addEventListener('pointermove', onPointer, { passive: true })
        gsap.ticker.add(tick)
        if (import.meta.env.DEV) (window as unknown as { __engine?: Engine }).__engine = engine
        world.settled = true
        world.ready = true
        el.classList.add('is-ready')
        callbacks.current.onReady()
      } catch (error) {
        if (!cancelled) fail(error)
      }
    })()

    return () => {
      cancelled = true
      gsap.ticker.remove(tick)
      resize.disconnect()
      content.disconnect()
      document.documentElement.removeAttribute('data-window')
      ScrollTrigger.removeEventListener('refresh', remeasure)
      window.removeEventListener('pointermove', onPointer)
      engine?.dispose()
      engine = null
      world.ready = false
      canvas.remove()
    }
  }, [])

  // The intro starts with the page, whether or not the world was ready in time.
  useEffect(() => {
    if (!entered) return
    if (prefersReducedMotion()) {
      world.intro = 1
      return
    }
    const tween = gsap.to(world, { intro: 1, duration: 3.2, ease: 'power2.out' })
    return () => {
      tween.kill()
    }
  }, [entered])

  return <div ref={host} className="world" aria-hidden="true" />
}
