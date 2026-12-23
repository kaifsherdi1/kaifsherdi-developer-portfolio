import { Fragment, useEffect, useRef } from 'react'
import { skills } from '../data/content'
import { gsap, prefersReducedMotion, ScrollTrigger } from '../lib/motion'

const rows = [
  skills.filter((s) => s.group === 'frontend').map((s) => s.label),
  skills.filter((s) => s.group !== 'frontend').map((s) => s.label),
]

/**
 * Two bands of the stack drifting in opposite directions. Scrolling speeds them up
 * and the direction of travel flips them. Decorative: the same technologies are
 * listed accessibly in the Expertise explorer.
 */
export function Marquee() {
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el || prefersReducedMotion()) return
    const tracks = Array.from(el.querySelectorAll<HTMLElement>('.marquee__track'))
    const widths = tracks.map(() => 0)
    const x = tracks.map(() => 0)
    const measure = () => tracks.forEach((t, i) => (widths[i] = t.scrollWidth / 2))
    measure()
    const ro = new ResizeObserver(measure)
    tracks.forEach((t) => ro.observe(t))

    let boost = 0
    let dir = 1
    let hover = false
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top bottom',
      end: 'bottom top',
      onUpdate: (self) => {
        boost = Math.min(5, Math.abs(self.getVelocity()) / 400)
        dir = self.direction
      },
    })
    const enter = () => (hover = true)
    const leave = () => (hover = false)
    el.addEventListener('pointerenter', enter)
    el.addEventListener('pointerleave', leave)

    let speed = 1
    const tick = (_t: number, dt: number) => {
      if (!st.isActive) return
      const target = (hover ? 0.25 : 1) + boost
      speed += (target - speed) * Math.min(1, dt * 0.006)
      boost *= Math.pow(0.9, dt / 16.7)
      tracks.forEach((t, i) => {
        if (!widths[i]) return
        const sign = i % 2 ? 1 : -1
        x[i] = gsap.utils.wrap(-widths[i], 0, x[i] + sign * dir * speed * dt * 0.05)
        t.style.transform = `translate3d(${x[i].toFixed(2)}px,0,0)`
      })
    }
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
      st.kill()
      ro.disconnect()
      el.removeEventListener('pointerenter', enter)
      el.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <div className="marquee" ref={root} aria-hidden="true">
      {rows.map((labels, r) => (
        <div className="marquee__row" key={r}>
          <div className="marquee__track">
            {[0, 1].map((copy) => (
              <Fragment key={copy}>
                {labels.map((label, i) => (
                  <span className={`marquee__item${(i + r) % 2 ? ' marquee__item--ghost' : ''}`} key={`${copy}-${i}`}>
                    {label}
                    <i className="marquee__star" />
                  </span>
                ))}
              </Fragment>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
