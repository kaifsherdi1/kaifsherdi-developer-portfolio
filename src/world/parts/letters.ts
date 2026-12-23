import * as THREE from 'three'
import font from '../glyphs.json'
import type { Kit } from './kit'

type Glyph = { a: number; d: string }
const glyphs = font.glyphs as Record<string, Glyph>
const cache = new Map<string, THREE.Shape[]>()

/** Sora ExtraBold outlines (em units, y up) turned into three.js shapes, holes included. */
export function glyphShapes(ch: string) {
  const hit = cache.get(ch)
  if (hit) return hit
  const glyph = glyphs[ch]
  if (!glyph) return []
  const path = new THREE.ShapePath()
  const tokens = glyph.d.match(/[MLQCZ]|-?\d*\.?\d+/g) ?? []
  let i = 0
  const n = () => parseFloat(tokens[i++])
  while (i < tokens.length) {
    const cmd = tokens[i++]
    if (cmd === 'M') path.moveTo(n(), n())
    else if (cmd === 'L') path.lineTo(n(), n())
    else if (cmd === 'Q') path.quadraticCurveTo(n(), n(), n(), n())
    else if (cmd === 'C') path.bezierCurveTo(n(), n(), n(), n(), n(), n())
  }
  const shapes = path.toShapes()
  cache.set(ch, shapes)
  return shapes
}

export const advance = (ch: string) => glyphs[ch]?.a ?? 0.3
export const capHeight = font.capHeight

/** Letters tighten slightly at display size. */
const TRACK = 0.95

type Letter = { mesh: THREE.Mesh; x: number; width: number }

/**
 * The name standing either side of the gate. Each letter waits below the floor
 * and rises into place, left to right, when the intro starts.
 */
export function buildName(kit: Kit, left: string, right: string, cap: number, depth: number, inner: number) {
  const group = new THREE.Group()
  const scale = cap / capHeight
  const letters: Letter[] = []
  const place = (word: string, from: number, direction: 1 | -1) => {
    let x = from
    const chars = direction > 0 ? [...word] : [...word].reverse()
    for (const ch of chars) {
      const width = advance(ch) * scale * TRACK
      if (direction < 0) x -= width
      const geometry = kit.track(
        new THREE.ExtrudeGeometry(glyphShapes(ch), {
          depth: depth / scale,
          curveSegments: kit.quality.tier === 'high' ? 10 : 6,
          bevelEnabled: false,
        }),
      )
      const mesh = new THREE.Mesh(geometry, kit.letters)
      mesh.scale.setScalar(scale)
      mesh.position.set(x, 0, -depth / 2)
      mesh.castShadow = true
      mesh.receiveShadow = true
      group.add(mesh)
      letters.push({ mesh, x: x + width / 2, width })
      if (direction > 0) x += width
    }
    return x
  }
  const leftEdge = place(left, -inner, -1)
  const rightEdge = place(right, inner, 1)
  letters.sort((a, b) => a.x - b.x)

  const drop = cap + 0.8
  const timing = { wait: 0.35, apart: 0.13, each: 1.15 }
  /** `elapsed` seconds since the intro began; Infinity puts every letter in place. */
  const rise = (elapsed: number) => {
    letters.forEach((l, i) => {
      const t = THREE.MathUtils.clamp((elapsed - timing.wait - i * timing.apart) / timing.each, 0, 1)
      const eased = 1 - (1 - t) ** 4
      l.mesh.position.y = -(1 - eased) * drop
      l.mesh.visible = t > 0
    })
  }
  rise(0)

  return {
    group,
    rise,
    left: leftEdge,
    right: rightEdge,
    front: depth / 2,
    feet: letters.map((l) => ({ x: l.x, width: l.width })),
  }
}

/** A word laid flat on the floor, reading away from the camera. */
export function floorWord(kit: Kit, text: string, cap: number, material: THREE.Material) {
  const scale = cap / capHeight
  const group = new THREE.Group()
  let width = 0
  for (const ch of text) width += advance(ch) * scale * TRACK
  let x = -width / 2
  for (const ch of text) {
    const geometry = kit.track(new THREE.ShapeGeometry(glyphShapes(ch), 6))
    const mesh = new THREE.Mesh(geometry, material)
    mesh.scale.setScalar(scale)
    mesh.position.x = x
    mesh.renderOrder = 1
    group.add(mesh)
    x += advance(ch) * scale * TRACK
  }
  // Lay it down: the letters' tops point away from the walker.
  group.rotation.x = -Math.PI / 2
  group.position.y = 0.012
  group.layers.set(1)
  group.traverse((o) => o.layers.set(1))
  return { group, width }
}
