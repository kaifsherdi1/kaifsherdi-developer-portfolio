import { gsap, prefersReducedMotion, ScrollTrigger } from './motion'

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/+*#'
const KEEP = /[\s·—–\-/:,.]/
const running = new WeakMap<HTMLElement, gsap.core.Tween>()

/**
 * Decodes an element's text from random glyphs, left to right.
 * Only the values of its existing text nodes change, so React's DOM stays intact,
 * and the exact original text is always put back.
 */
export function scramble(el: HTMLElement, duration = 0.8) {
  // Finish any run in progress first, so the text read below is the real text.
  running.get(el)?.progress(1)
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  while (walker.nextNode()) nodes.push(walker.currentNode as Text)
  const originals = nodes.map((n) => n.nodeValue ?? '')
  const total = originals.reduce((sum, s) => sum + s.length, 0)
  if (!total) return

  const restore = () => nodes.forEach((n, i) => (n.nodeValue = originals[i]))
  const state = { p: 0 }
  let frame = 0
  const tween = gsap.to(state, {
    p: 1,
    duration,
    ease: 'power1.inOut',
    onUpdate: () => {
      // New glyphs every other frame reads as decoding rather than flicker.
      if (frame++ % 2) return
      const shown = Math.floor(state.p * total)
      let index = 0
      nodes.forEach((n, i) => {
        let out = ''
        for (const ch of originals[i]) {
          out += index < shown || KEEP.test(ch) ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]
          index++
        }
        n.nodeValue = out
      })
    },
    onComplete: restore,
    onInterrupt: restore,
  })
  running.set(el, tween)
  return tween
}

/**
 * Scrambles section labels the first time they scroll into view.
 * Targets `[data-scramble]` and the first label of every section heading.
 */
export function scrambleOnEnter(root: ParentNode = document) {
  if (prefersReducedMotion()) return () => {}
  const els = root.querySelectorAll<HTMLElement>('[data-scramble], .section-head__kicker > span:first-child')
  const triggers = Array.from(els).map((el) =>
    ScrollTrigger.create({
      trigger: el,
      start: 'top 92%',
      once: true,
      onEnter: () => scramble(el, 0.6 + Math.min(0.6, (el.textContent?.length ?? 0) * 0.012)),
    }),
  )
  return () => triggers.forEach((t) => t.kill())
}
