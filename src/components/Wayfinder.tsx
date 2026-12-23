import { useEffect, useRef } from 'react'
import { sections } from '../data/content'
import { useSite } from '../context/site'
import { pad, ScrollTrigger } from '../lib/motion'

/** Fixed rail on the right edge: where you are, and how far through the page. */
export function Wayfinder() {
  const { active, entered } = useSite()
  const ref = useRef<HTMLDivElement>(null)
  const pctRef = useRef<HTMLSpanElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const st = ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => {
        const p = self.progress
        el.style.setProperty('--walked', p.toFixed(4))
        el.dataset.half = p > 0.5 ? 'end' : 'start'
        if (pctRef.current) pctRef.current.textContent = String(Math.round(p * 100)).padStart(3, '0')
      },
    })
    return () => st.kill()
  }, [])

  return (
    <div className="wayfinder" ref={ref} data-ready={entered} aria-hidden="true">
      <span className="wayfinder__rail">
        <i />
      </span>
      <span className="wayfinder__text mono">
        <span>
          {pad(active + 1)} {sections[active]?.label}
        </span>
        <span className="wayfinder__count">
          <span ref={pctRef}>000</span> / 100
        </span>
      </span>
    </div>
  )
}
