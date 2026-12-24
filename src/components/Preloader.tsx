import { useEffect, useRef, useState } from 'react'
import { gsap, prefersReducedMotion } from '../lib/motion'
import { Mark } from './Icons'
import { world } from '../world/state'

type Props = {
  /** Called as the panels start to part, so the hero intro overlaps the exit. */
  onReveal: () => void
}

const MIN_TIME = 1100

/**
 * Counts 000 → 100 against real work (web fonts, then building the 3D world),
 * then splits into two panels that slide away.
 */
export function Preloader({ onReveal }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const countRef = useRef<HTMLSpanElement>(null)
  const revealRef = useRef(onReveal)
  const [done, setDone] = useState(false)
  const [status, setStatus] = useState('Loading typefaces')

  useEffect(() => {
    revealRef.current = onReveal
  }, [onReveal])

  useEffect(() => {
    const root = ref.current
    if (!root) return
    const start = performance.now()
    let target = 0.08
    let shown = 0
    let raf = 0
    let finished = false

    let fonts = 0
    if (document.fonts) document.fonts.ready.then(() => (fonts = 1))
    else fonts = 1
    // Never hang on a slow device or network: release after 8s regardless; the world fades in when it can.
    let bailed = false
    const bail = window.setTimeout(() => (bailed = true), 8000)
    let said = ''
    const say = (text: string) => {
      if (text !== said) setStatus((said = text))
    }

    const exit = () => {
      setStatus('Ready')
      if (prefersReducedMotion()) {
        revealRef.current()
        gsap.to(root, { autoAlpha: 0, duration: 0.3, onComplete: () => setDone(true) })
        return
      }
      gsap
        .timeline({ onComplete: () => setDone(true) })
        .to(root.querySelector('.preloader__core'), { opacity: 0, y: -16, duration: 0.4, ease: 'power2.in' })
        .add(() => revealRef.current())
        .to(root.querySelector('.preloader__half--left'), { xPercent: -101, duration: 1.05, ease: 'power4.inOut' })
        .to(root.querySelector('.preloader__half--right'), { xPercent: 101, duration: 1.05, ease: 'power4.inOut' }, '<')
    }

    let last = start
    const tick = (now: number) => {
      const elapsed = now - start
      // Eased by time, not per frame: a busy device (dropping frames while the world builds)
      // must not slow the count down.
      const dt = Math.min(0.25, Math.max(0, now - last) / 1000)
      last = now
      const built = world.settled ? 1 : world.progress
      target = bailed ? 1 : fonts * 0.2 + built * 0.8
      if (!fonts) say('Loading typefaces')
      else if (!world.settled) say(world.progress < 0.2 ? 'Loading the 3D engine' : 'Building the plaza')
      // Time gates the last stretch so the count never snaps from 0 to 100.
      const timeCap = Math.min(1, elapsed / MIN_TIME)
      const goal = Math.min(target, Math.max(timeCap, 0.12))
      shown += (goal - shown) * (1 - Math.exp(-dt * 9))
      if (goal - shown < 0.004) shown = goal
      if (countRef.current) countRef.current.textContent = String(Math.round(shown * 100)).padStart(3, '0')
      root.style.setProperty('--loaded', String(shown))
      if (shown >= 1 && !finished) {
        finished = true
        exit()
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(bail)
    }
  }, [])

  if (done) return null

  return (
    <div className="preloader" ref={ref} role="status" aria-live="polite">
      <div className="preloader__half preloader__half--left" />
      <div className="preloader__half preloader__half--right" />
      <div className="preloader__core">
        <Mark className="preloader__mark" />
        <span className="preloader__count" ref={countRef} aria-hidden="true">
          000
        </span>
        <span className="preloader__bar" aria-hidden="true" />
        <span className="preloader__status mono">{status}</span>
      </div>
    </div>
  )
}
