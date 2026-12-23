import { useEffect, useRef } from 'react'

/**
 * Adds `is-in` to the element the first time it scrolls into view,
 * which plays the CSS `.rise` / `.fade` reveals inside it.
 */
export function useReveal<T extends HTMLElement>(threshold = 0.18, enabled = true) {
  const ref = useRef<T>(null)

  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    if (!('IntersectionObserver' in window)) {
      el.classList.add('is-in')
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in')
            io.unobserve(entry.target)
          }
        }
      },
      { threshold, rootMargin: '0px 0px -8% 0px' },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [threshold, enabled])

  return ref
}
