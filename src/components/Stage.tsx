import { useEffect, useRef } from 'react'
import { hasFinePointer, prefersReducedMotion } from '../lib/motion'

type RGB = [number, number, number]

const INK: RGB = [8, 9, 11]
const PAPER: RGB = [234, 233, 228]
const WARM: RGB = [255, 201, 138]
const BLUE: RGB = [88, 123, 255]

const FRAMES = 14
const DEPTH = FRAMES // world units between the first and the wrapped frame
const TRAVEL = 30 // frames passed over the full page
const DRIFT = 0.05 // idle forward drift, units per second

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a))
  return t * t * (3 - 2 * t)
}
const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
]
const rgba = (c: RGB, a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a.toFixed(3)})`

/**
 * The fixed background: a receding corridor of thin "viewport" frames the
 * visitor travels through while scrolling, lit by a few warm portals and
 * drifting motes. Plain 2D canvas, no 3D library.
 */
export function Stage() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return

    const reduced = prefersReducedMotion()
    const fine = hasFinePointer()
    let w = 0
    let h = 0
    let dpr = 1
    let mobile = false

    const motes = Array.from({ length: 64 }, () => ({
      x: (Math.random() * 2 - 1) * 1.7,
      y: (Math.random() * 2 - 1) * 1.05,
      z: Math.random() * DEPTH,
      s: 0.5 + Math.random(),
      v: 0.02 + Math.random() * 0.04,
    }))

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 1.75)
      w = window.innerWidth
      h = window.innerHeight
      mobile = w < 760
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      dirty = true
    }

    // Scroll, pointer and theme are sampled into targets and eased each frame.
    let scrollTarget = 0
    let heroTarget = 0
    let scroll = 0
    let hero = 0
    let px = 0
    let py = 0
    let pxT = 0
    let pyT = 0
    let night = document.documentElement.dataset.theme === 'night' ? 1 : 0
    let nightT = night
    let drift = 0
    let dirty = true

    const readScroll = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
      scrollTarget = clamp(window.scrollY / max)
      heroTarget = clamp(window.scrollY / Math.max(1, window.innerHeight))
      dirty = true
    }
    const onPointer = (e: PointerEvent) => {
      pxT = (e.clientX / w) * 2 - 1
      pyT = (e.clientY / h) * 2 - 1
    }
    const themeObserver = new MutationObserver(() => {
      nightT = document.documentElement.dataset.theme === 'night' ? 1 : 0
      dirty = true
    })
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })

    const draw = () => {
      ctx.clearRect(0, 0, w, h)
      const line = mix(INK, PAPER, night)
      const F = Math.min(h, w * 0.9) * 0.9 // focal length in px
      const heroEase = smooth(0, 1, hero)
      // Vanishing point starts behind the hero portrait, then settles at centre.
      const vx = (mobile ? 0.5 : 0.66 + (0.5 - 0.66) * heroEase) * w + px * w * 0.018
      const vy = (mobile ? 0.5 : 0.53 + (0.5 - 0.53) * heroEase) * h + py * h * 0.018
      const cam = scroll * TRAVEL + drift
      const HW = 1.18
      const HH = 0.78
      const baseAlpha = 0.12 + night * 0.04

      // Rails through the frame corners.
      const zNear = 0.6
      const zFar = DEPTH
      ctx.lineWidth = 1
      ctx.strokeStyle = rgba(line, 0.05 + night * 0.03)
      ctx.beginPath()
      for (const [sx, sy] of [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ]) {
        ctx.moveTo(vx + ((sx * HW) / zFar) * F, vy + ((sy * HH) / zFar) * F)
        ctx.lineTo(vx + ((sx * HW) / zNear) * F, vy + ((sy * HH) / zNear) * F)
      }
      ctx.stroke()

      // Frames, far to near.
      const frames: { z: number; i: number }[] = []
      for (let i = 0; i < FRAMES; i++) {
        let z = (i - cam) % DEPTH
        if (z < 0) z += DEPTH
        frames.push({ z: z + 0.5, i })
      }
      frames.sort((a, b) => b.z - a.z)

      for (const { z, i } of frames) {
        // Fade frames out before they grow large enough to cut through headlines.
        const alpha = smooth(0.9, 2.3, z) * (1 - smooth(DEPTH * 0.45, DEPTH + 0.5, z)) * baseAlpha
        if (alpha < 0.004) continue
        const hw = (HW / z) * F
        const hh = (HH / z) * F
        const x = vx - hw
        const y = vy - hh
        const r = hh * 0.09

        ctx.strokeStyle = rgba(line, alpha)
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.roundRect(x, y, hw * 2, hh * 2, r)
        ctx.stroke()

        if (hh > 36) {
          // Browser-chrome detail: top bar and three dots.
          const bar = y + hh * 0.13
          ctx.strokeStyle = rgba(line, alpha * 0.7)
          ctx.beginPath()
          ctx.moveTo(x, bar)
          ctx.lineTo(x + hw * 2, bar)
          ctx.stroke()
          ctx.fillStyle = rgba(line, alpha * 1.1)
          for (let d = 0; d < 3; d++) {
            ctx.beginPath()
            ctx.arc(x + hh * (0.1 + d * 0.065), y + hh * 0.065, Math.max(0.8, hh * 0.016), 0, Math.PI * 2)
            ctx.fill()
          }
        }

        const glow = smooth(1.8, 4.5, z)
        if (i % 5 === 0 && glow > 0.01) {
          // Warm lit portal deep in the corridor: an inner glowing outline that dims as it nears.
          const inset = hh * 0.045
          ctx.save()
          ctx.shadowColor = rgba(WARM, 0.45 * glow * (0.5 + night * 0.5))
          ctx.shadowBlur = 16
          ctx.strokeStyle = rgba(WARM, Math.min(1, alpha * glow * (3.4 + night * 0.8)))
          ctx.lineWidth = 1.4
          ctx.beginPath()
          ctx.roundRect(x + inset, y + inset, (hw - inset) * 2, (hh - inset) * 2, Math.max(0, r - inset))
          ctx.stroke()
          ctx.restore()
        }
      }

      // Motes drifting through the corridor.
      if (!reduced) {
        const count = mobile ? 28 : motes.length
        for (let m = 0; m < count; m++) {
          const p = motes[m]
          let z = (p.z - cam * 0.9) % DEPTH
          if (z < 0) z += DEPTH
          z += 0.4
          const a = smooth(0.4, 1.4, z) * (1 - smooth(DEPTH * 0.5, DEPTH, z))
          if (a < 0.01) continue
          const sx = vx + (p.x / z) * F
          const sy = vy + (p.y / z) * F
          if (sx < -10 || sx > w + 10 || sy < -10 || sy > h + 10) continue
          const size = clamp((p.s * 2.2) / z, 0.5, 2.6)
          ctx.fillStyle = m % 9 === 0 ? rgba(BLUE, a * 0.7) : night > 0.5 ? rgba(WARM, a * 0.55) : rgba(INK, a * 0.28)
          ctx.beginPath()
          ctx.arc(sx, sy, size, 0, Math.PI * 2)
          ctx.fill()
        }
      }
    }

    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (document.hidden) return
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      const k = 1 - Math.pow(0.0009, dt) // frame-rate independent easing
      scroll += (scrollTarget - scroll) * k
      hero += (heroTarget - hero) * k
      px += (pxT - px) * k * 0.6
      py += (pyT - py) * k * 0.6
      night += (nightT - night) * (1 - Math.pow(0.02, dt))

      if (!reduced) {
        drift += DRIFT * dt
        for (const p of motes) p.y -= p.v * dt * 0.25
        for (const p of motes) if (p.y < -1.1) p.y = 1.1
        draw()
      } else if (dirty || Math.abs(nightT - night) > 0.002) {
        // Reduced motion: no drift, no motes; redraw only when something changed.
        scroll = scrollTarget
        hero = heroTarget
        draw()
        dirty = false
      }
    }

    resize()
    readScroll()
    scroll = scrollTarget
    hero = heroTarget
    draw()
    raf = requestAnimationFrame(loop)

    window.addEventListener('resize', resize)
    window.addEventListener('scroll', readScroll, { passive: true })
    if (fine && !reduced) window.addEventListener('pointermove', onPointer, { passive: true })

    return () => {
      cancelAnimationFrame(raf)
      themeObserver.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('scroll', readScroll)
      window.removeEventListener('pointermove', onPointer)
    }
  }, [])

  return (
    <div className="stage" aria-hidden="true">
      <canvas ref={ref} />
    </div>
  )
}
