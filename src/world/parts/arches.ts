import * as THREE from 'three'
import type { ArchSpec } from '../layout'
import type { Kit } from './kit'

/** Outline of an arch frame (an upside-down U), base on y = 0, centred on x = 0. */
export function archShape({ radius, frame, legs }: ArchSpec) {
  const outer = radius + frame
  const s = new THREE.Shape()
  s.moveTo(-outer, 0)
  s.lineTo(-outer, legs)
  s.absarc(0, legs, outer, Math.PI, 0, true)
  s.lineTo(outer, 0)
  s.lineTo(radius, 0)
  s.lineTo(radius, legs)
  s.absarc(0, legs, radius, 0, Math.PI, false)
  s.lineTo(-radius, 0)
  s.closePath()
  return s
}

export function archGeometry(spec: ArchSpec, curveSegments = 40) {
  const bevel = Math.min(0.06, spec.frame * 0.12)
  const depth = spec.depth - bevel * 2
  const g = new THREE.ExtrudeGeometry(archShape(spec), {
    depth,
    curveSegments,
    bevelEnabled: true,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelOffset: -bevel,
    bevelSegments: 3,
  })
  g.translate(0, 0, -depth / 2)
  g.computeVertexNormals()
  return g
}

/** Points along the inside of the arch, set in from the opening by `inset`: up one leg, over, down the other. */
export function innerLine({ radius, legs }: ArchSpec, inset: number, steps = 64, foot = 0.05) {
  const r = radius + inset
  const pts: THREE.Vector2[] = [new THREE.Vector2(-r, foot), new THREE.Vector2(-r, legs)]
  for (let i = 1; i < steps; i++) {
    const a = Math.PI - (Math.PI * i) / steps
    pts.push(new THREE.Vector2(Math.cos(a) * r, legs + Math.sin(a) * r))
  }
  pts.push(new THREE.Vector2(r, legs), new THREE.Vector2(r, foot))
  return pts
}

/** A flat ribbon of `width` following `pts`, lying in the plane z = `z`. uv.x runs along, uv.y across. */
export function ribbon(pts: THREE.Vector2[], width: number, z: number) {
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const lengths = [0]
  for (let i = 1; i < pts.length; i++) lengths.push(lengths[i - 1] + pts[i].distanceTo(pts[i - 1]))
  const total = lengths[lengths.length - 1] || 1
  const dir = new THREE.Vector2()
  for (let i = 0; i < pts.length; i++) {
    dir.subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize()
    const nx = -dir.y * (width / 2)
    const ny = dir.x * (width / 2)
    pos.push(pts[i].x + nx, pts[i].y + ny, z, pts[i].x - nx, pts[i].y - ny, z)
    const u = lengths[i] / total
    uv.push(u, 0, u, 1)
    if (i < pts.length - 1) {
      const k = i * 2
      idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

/** Geometries for one arch design: the frame, the neon strips on both faces and the halos around them. */
export function archParts(kit: Kit, spec: ArchSpec, segments: number) {
  const line = innerLine(spec, spec.frame * 0.3, segments)
  const face = spec.depth / 2 + 0.008
  const stripWidth = Math.max(0.05, spec.frame * 0.09)
  const glowWidth = spec.frame * 1.1
  return {
    frame: kit.track(archGeometry(spec, segments)),
    strips: [kit.track(ribbon(line, stripWidth, face)), kit.track(ribbon(line, stripWidth, -face))],
    glows: [kit.track(ribbon(line, glowWidth, face + 0.006)), kit.track(ribbon(line, glowWidth, -face - 0.006))],
  }
}

/** A single arch (gate, exit, finale) as a group. */
export function buildArch(kit: Kit, spec: ArchSpec, z: number, segments = 64) {
  const parts = archParts(kit, spec, segments)
  const group = new THREE.Group()
  group.position.z = z
  const frame = new THREE.Mesh(parts.frame, kit.ceramic)
  frame.castShadow = true
  frame.receiveShadow = true
  group.add(frame)
  for (const g of parts.strips) group.add(new THREE.Mesh(g, kit.strip))
  for (const g of parts.glows) {
    const m = new THREE.Mesh(g, kit.glow)
    m.renderOrder = 3
    group.add(m)
  }
  return group
}

/** The hall: the same arch repeated, as a handful of instanced meshes. */
export function buildHall(kit: Kit, spec: ArchSpec, zs: number[]) {
  const parts = archParts(kit, spec, kit.quality.tier === 'high' ? 40 : 28)
  const group = new THREE.Group()
  const matrix = new THREE.Matrix4()
  const make = (geometry: THREE.BufferGeometry, material: THREE.Material, glow = false) => {
    const mesh = new THREE.InstancedMesh(geometry, material, zs.length)
    zs.forEach((z, i) => mesh.setMatrixAt(i, matrix.makeTranslation(0, 0, z)))
    mesh.frustumCulled = false
    if (glow) {
      mesh.renderOrder = 3
    }
    group.add(mesh)
    return mesh
  }
  const frame = make(parts.frame, kit.ceramic)
  frame.castShadow = true
  frame.receiveShadow = true
  parts.strips.forEach((g) => make(g, kit.strip))
  parts.glows.forEach((g) => make(g, kit.glow, true))
  return group
}

/** Dark louvred fins either side of the hall, giving it walls without closing it in. */
export function buildFins(kit: Kit, x: number, from: number, to: number, step: number) {
  const zs: number[] = []
  for (let z = from; z >= to; z -= step) zs.push(z)
  const mesh = new THREE.InstancedMesh(kit.box, kit.fin, zs.length * 2)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const up = new THREE.Vector3(0, 1, 0)
  const p = new THREE.Vector3()
  const s = new THREE.Vector3()
  let i = 0
  for (const z of zs) {
    for (const side of [-1, 1]) {
      // A slow swell in height so the walls are not a ruler-straight line.
      const h = 11 + Math.sin(z * 0.11) * 0.9 + Math.sin(z * 0.037) * 0.8
      q.setFromAxisAngle(up, side * 0.5)
      m.compose(p.set(side * x, h / 2, z), q, s.set(0.16, h, 1.3))
      mesh.setMatrixAt(i++, m)
    }
  }
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  return mesh
}

/**
 * The louvred curtain inside the gate: closed slats that turn and slide aside as the camera
 * comes close, opening the way into the hall.
 */
export function buildCurtain(kit: Kit, spec: ArchSpec, count = 40) {
  const mesh = new THREE.InstancedMesh(kit.box, kit.graphite, count)
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  mesh.castShadow = true
  mesh.receiveShadow = true
  mesh.frustumCulled = false
  const half = spec.radius - 0.12
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const e = new THREE.Euler()
  const p = new THREE.Vector3()
  const s = new THREE.Vector3()
  const smooth = THREE.MathUtils.smoothstep
  const heightAt = (x: number) => {
    const r = spec.radius - 0.14
    const ax = Math.min(Math.abs(x), r - 0.001)
    return spec.legs + Math.sqrt(r * r - ax * ax) - 0.08
  }
  let last = -1
  const set = (open: number, time: number) => {
    if (Math.abs(open - last) < 1e-4 && open >= 1) return
    last = open
    for (let i = 0; i < count; i++) {
      const closedX = (i / (count - 1) - 0.5) * 2 * half
      const f = Math.abs(closedX) / half
      // The middle parts first; each slat both turns edge-on and slides towards its side.
      const k = smooth(open * 1.6 - f * 0.6, 0, 1)
      const openX = Math.sign(closedX || 1) * (half - (1 - f) * 0.85 - 0.04)
      const x = THREE.MathUtils.lerp(closedX, openX, k)
      const ripple = Math.sin(i * 0.5 - time * 0.6) * 0.1 * (1 - k)
      const h = heightAt(x) - 0.06
      e.set(0, THREE.MathUtils.lerp(1.12, 0, k) + ripple, 0)
      q.setFromEuler(e)
      m.compose(p.set(x, 0.04 + h / 2, 0), q, s.set(0.07, h, 0.9))
      mesh.setMatrixAt(i, m)
    }
    mesh.instanceMatrix.needsUpdate = true
  }
  set(0, 0)
  return { mesh, set }
}
