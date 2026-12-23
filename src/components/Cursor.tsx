import { useEffect, useRef } from 'react'
import { gsap, hasFinePointer, prefersReducedMotion } from '../lib/motion'

const INTERACTIVE = 'a, button, summary, label, [role="button"], [data-cursor]'

/**
 * Blend-mode dot that grows over interactive elements and turns into a
 * labelled disc over anything with `data-cursor="Label"`. Mouse only.
 */
export function Cursor() {
  const ref = useRef<HTMLDivElement>(null)
  const labelRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !hasFinePointer()) return

    const root = document.documentElement
    root.classList.add('has-cursor')
    const lag = prefersReducedMotion() ? 0 : 0.22
    const xTo = gsap.quickTo(el, 'x', { duration: lag, ease: 'power3.out' })
    const yTo = gsap.quickTo(el, 'y', { duration: lag, ease: 'power3.out' })

    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      xTo(e.clientX)
      yTo(e.clientY)
      el.classList.add('is-visible')
    }
    const over = (e: PointerEvent) => {
      const target = (e.target as Element | null)?.closest?.(INTERACTIVE)
      const label = target?.closest<HTMLElement>('[data-cursor]')?.dataset.cursor ?? ''
      if (label && labelRef.current) labelRef.current.textContent = label
      el.dataset.state = label ? 'label' : target ? 'link' : 'idle'
    }
    const down = () => el.classList.add('is-down')
    const up = () => el.classList.remove('is-down')
    const leave = () => el.classList.remove('is-visible')

    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerover', over, { passive: true })
    window.addEventListener('pointerdown', down, { passive: true })
    window.addEventListener('pointerup', up, { passive: true })
    document.addEventListener('pointerleave', leave)
    return () => {
      root.classList.remove('has-cursor')
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerover', over)
      window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up)
      document.removeEventListener('pointerleave', leave)
    }
  }, [])

  return (
    <div ref={ref} className="cursor" data-state="idle" aria-hidden="true">
      <span className="cursor__shape" />
      <span ref={labelRef} className="cursor__label" />
    </div>
  )
}
