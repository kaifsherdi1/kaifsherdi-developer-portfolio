import { useEffect, useRef } from 'react'
import { gsap, hasFinePointer, prefersReducedMotion } from '../lib/motion'

/**
 * A subtle 3D tilt. With a mouse it leans toward the pointer while hovered; on touch
 * screens it rocks gently as the element scrolls through the view. Off when the visitor
 * asks for less motion. `max` is the largest rotation in degrees.
 */
export function useTilt<T extends HTMLElement>(max = 4, enabled = true) {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !enabled || prefersReducedMotion()) return
    gsap.set(el, { transformPerspective: 1100 })
    if (!hasFinePointer()) {
      const tween = gsap.fromTo(
        el,
        { rotationX: max * 1.6 },
        {
          rotationX: -max * 1.2,
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
        },
      )
      return () => {
        tween.scrollTrigger?.kill()
        tween.kill()
        gsap.set(el, { clearProps: 'transform' })
      }
    }
    const rx = gsap.quickTo(el, 'rotationX', { duration: 0.7, ease: 'power3.out' })
    const ry = gsap.quickTo(el, 'rotationY', { duration: 0.7, ease: 'power3.out' })

    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      const px = (e.clientX - r.left) / r.width - 0.5
      const py = (e.clientY - r.top) / r.height - 0.5
      ry(px * max * 2)
      rx(-py * max * 2)
    }
    const leave = () => {
      rx(0)
      ry(0)
    }
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', leave)
    return () => {
      el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerleave', leave)
      gsap.killTweensOf(el)
      gsap.set(el, { clearProps: 'transform' })
    }
  }, [max, enabled])

  return ref
}
