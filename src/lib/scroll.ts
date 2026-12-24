import Lenis from 'lenis'
import { gsap, prefersReducedMotion, ScrollTrigger } from './motion'

let lenis: Lenis | null = null

const easeInOutQuart = (t: number) => (t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2)

/** Starts Lenis smooth scrolling driven by the GSAP ticker. Skipped for reduced motion. */
export function initSmoothScroll() {
  if (prefersReducedMotion()) return () => {}

  lenis = new Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  })
  lenis.on('scroll', ScrollTrigger.update)
  const raf = (time: number) => lenis?.raf(time * 1000)
  gsap.ticker.add(raf)
  gsap.ticker.lagSmoothing(0)

  return () => {
    gsap.ticker.remove(raf)
    lenis?.destroy()
    lenis = null
  }
}

/**
 * The page's scroll position for per-frame work. With Lenis this is the value it has just
 * set, which costs nothing to read; `window.scrollY` makes the browser bring style and
 * layout up to date first, which mid-frame (after animations have written styles) is a
 * full recalculation.
 */
export function scrollTop() {
  return lenis ? lenis.scroll : window.scrollY
}

/** Scrolls to a section id, element or pixel offset; honours reduced motion. */
export function scrollToTarget(target: string | HTMLElement | number, immediate = false) {
  const el = typeof target === 'string' ? document.getElementById(target) : target
  if (el === null) return

  if (lenis) {
    lenis.scrollTo(el, { duration: immediate ? 0 : 1.6, easing: easeInOutQuart, immediate, force: true })
    return
  }
  const top = typeof el === 'number' ? el : el.getBoundingClientRect().top + window.scrollY
  window.scrollTo({ top, behavior: immediate || prefersReducedMotion() ? 'auto' : 'smooth' })
}

/** Freezes page scrolling while an overlay, menu or the preloader is up. */
export function setScrollLocked(locked: boolean) {
  document.documentElement.classList.toggle('is-locked', locked)
  if (!lenis) return
  if (locked) lenis.stop()
  else lenis.start()
}
