import { forwardRef, useImperativeHandle, useRef } from 'react'
import { gsap, prefersReducedMotion } from '../lib/motion'

export type WipeHandle = {
  /** Panels slide in from both sides and meet in the middle. */
  cover: () => Promise<void>
  /** Panels part again to reveal whatever is now underneath. */
  reveal: () => Promise<void>
}

/** Two graphite panels with a warm light seam, used as the transition between views. */
export const Wipe = forwardRef<WipeHandle>(function Wipe(_props, ref) {
  const root = useRef<HTMLDivElement>(null)

  useImperativeHandle(ref, () => {
    const panels = () => Array.from(root.current?.children ?? []) as HTMLElement[]
    return {
      cover: () =>
        new Promise<void>((resolve) => {
          const el = root.current
          if (!el || prefersReducedMotion()) return resolve()
          const [left, right] = panels()
          gsap.killTweensOf([left, right])
          gsap.set(el, { visibility: 'visible' })
          gsap.set(left, { xPercent: -101 })
          gsap.set(right, { xPercent: 101 })
          gsap
            .timeline({ onComplete: resolve })
            .to(left, { xPercent: 0, duration: 0.62, ease: 'power4.inOut' })
            .to(right, { xPercent: 0, duration: 0.62, ease: 'power4.inOut' }, '<')
        }),
      reveal: () =>
        new Promise<void>((resolve) => {
          const el = root.current
          if (!el || prefersReducedMotion()) return resolve()
          const [left, right] = panels()
          gsap
            .timeline({
              delay: 0.08,
              onComplete: () => {
                gsap.set(el, { visibility: 'hidden' })
                resolve()
              },
            })
            .to(left, { xPercent: -101, duration: 0.8, ease: 'power4.inOut' })
            .to(right, { xPercent: 101, duration: 0.8, ease: 'power4.inOut' }, '<')
        }),
    }
  }, [])

  return (
    <div className="wipe" ref={root} aria-hidden="true">
      <div className="wipe__panel wipe__panel--left" />
      <div className="wipe__panel wipe__panel--right" />
    </div>
  )
})
