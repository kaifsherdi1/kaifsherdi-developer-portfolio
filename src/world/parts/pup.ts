import * as THREE from 'three'
import type { Kit } from './kit'

/**
 * A small dog that keeps a few steps ahead of the walker. It waits in front of the gate,
 * trots down the hall as you scroll, turns to watch you (tail going, head tilted) when you
 * stop, startles and dashes off if you rush at it, gives the odd "woof!", and bounces at
 * the great arch. Built from primitives in code; no external model.
 */

const { clamp, lerp, smoothstep } = THREE.MathUtils
const TAU = Math.PI * 2
const approach = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt))
const wrapAngle = (a: number) => ((((a + Math.PI) % TAU) + TAU) % TAU) - Math.PI
const turn = (from: number, to: number, rate: number, dt: number) =>
  from + wrapAngle(to - from) * (1 - Math.exp(-rate * dt))

type State = 'idle' | 'walk' | 'startle' | 'cheer'
type V3 = [number, number, number]

/** How far ahead of the camera it likes to be, in metres. */
const LEAD = 6.5
/** Trotting speed; faster than this it gallops. */
const TROT = 2.4
/** It never lets the camera get closer than this. */
const NEAREST = 3.5

function canvasTexture(kit: Kit, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const texture = kit.track(new THREE.CanvasTexture(canvas))
  texture.colorSpace = THREE.SRGBColorSpace
  return texture
}

/** A round speech bubble with a word in it, as a sprite. */
function bubble(kit: Kit, text: string, size: number) {
  const map = canvasTexture(kit, 256, 160, (ctx) => {
    ctx.fillStyle = '#ffffff'
    ctx.strokeStyle = '#ffb45e'
    ctx.lineWidth = 8
    ctx.beginPath()
    ctx.roundRect(10, 10, 236, 112, 56)
    ctx.moveTo(108, 120)
    ctx.lineTo(128, 150)
    ctx.lineTo(148, 120)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.fillRect(112, 112, 32, 12)
    ctx.fillStyle = '#101216'
    ctx.font = `800 ${text.length > 2 ? 60 : 84}px "Sora Variable", "Sora", system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, 128, 70)
  })
  const sprite = new THREE.Sprite(kit.track(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })))
  sprite.center.set(0.5, 0)
  sprite.scale.set(0, 0, 1)
  sprite.visible = false
  return { sprite, size }
}

export function buildPup(kit: Kit, bounds: { near: number; far: number; finale: number }) {
  const material = (color: string, extra: THREE.MeshStandardMaterialParameters = {}) =>
    kit.track(
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.75,
        metalness: 0,
        emissive: color,
        emissiveIntensity: 0,
        ...extra,
      }),
    )
  const fur = material('#d69a5c')
  const cream = material('#f6e8d2')
  const ear = material('#8a5934')
  const dark = material('#17130f', { roughness: 0.25, emissive: '#000000' })
  const shine = material('#ffffff', { roughness: 0.1, emissive: '#000000' })
  const tongue = material('#f2788a', { roughness: 0.45 })
  const collar = material('#e0524a', { roughness: 0.5 })
  const tag = material('#ffc98a', { roughness: 0.3, metalness: 0.6 })
  const glowing = [fur, cream, ear, collar]

  const ball = kit.track(new THREE.SphereGeometry(1, 28, 18))
  const part = (mat: THREE.Material, parent: THREE.Object3D, pos: V3, scale: V3, rot: V3 = [0, 0, 0]) => {
    const mesh = new THREE.Mesh(ball, mat)
    mesh.position.set(...pos)
    mesh.scale.set(...scale)
    mesh.rotation.set(...rot)
    mesh.castShadow = true
    parent.add(mesh)
    return mesh
  }
  const joint = (parent: THREE.Object3D, pos: V3) => {
    const g = new THREE.Group()
    g.position.set(...pos)
    parent.add(g)
    return g
  }

  const group = new THREE.Group()
  const root = new THREE.Group() // stands on the floor, turns to face
  const rig = new THREE.Group() // bounces, leans
  group.add(root)
  root.add(rig)

  // Body and chest.
  const body = part(fur, rig, [0, 0.36, -0.03], [0.2, 0.19, 0.31])
  part(cream, rig, [0, 0.34, 0.16], [0.15, 0.16, 0.13])
  part(fur, rig, [0, 0.44, 0.13], [0.15, 0.15, 0.14]) // neck

  // Collar with its tag.
  const ring = new THREE.Mesh(kit.track(new THREE.TorusGeometry(0.135, 0.022, 10, 28)), collar)
  ring.position.set(0, 0.47, 0.15)
  ring.rotation.set(Math.PI / 2 - 0.55, 0, 0)
  rig.add(ring)
  part(tag, rig, [0, 0.38, 0.27], [0.035, 0.035, 0.012])

  // Legs: front pair at the shoulders, back pair at the hips.
  const legs = (
    [
      [-1, 0.15],
      [1, 0.15],
      [-1, -0.2],
      [1, -0.2],
    ] as const
  ).map(([side, at]) => {
    const hip = joint(rig, [side * 0.11, 0.27, at])
    part(fur, hip, [0, -0.09, 0], [0.058, 0.13, 0.06])
    part(cream, hip, [0, -0.225, 0.025], [0.062, 0.04, 0.078])
    return hip
  })

  // Tail: three joints, curled up, ready to wag.
  const tail: THREE.Group[] = []
  let link: THREE.Object3D = joint(rig, [0, 0.44, -0.31])
  link.rotation.x = -0.75
  for (let i = 0; i < 3; i++) {
    const seg = joint(link, i === 0 ? [0, 0, 0] : [0, 0, -0.075])
    part(i === 2 ? cream : fur, seg, [0, 0, -0.04], [0.045 - i * 0.007, 0.045 - i * 0.007, 0.06])
    seg.rotation.x = i ? -0.35 : 0
    tail.push(seg)
    link = seg
  }

  // Head.
  const head = joint(rig, [0, 0.62, 0.21])
  part(fur, head, [0, 0, 0], [0.2, 0.185, 0.19])
  part(cream, head, [0, -0.055, 0.145], [0.115, 0.085, 0.11])
  part(cream, head, [0, 0.09, 0.12], [0.07, 0.05, 0.06]) // blaze between the eyes
  part(dark, head, [0, -0.02, 0.25], [0.038, 0.03, 0.027]) // nose
  part(shine, head, [-0.012, -0.008, 0.272], [0.009, 0.007, 0.005])
  const tongueMesh = part(tongue, head, [0, -0.12, 0.2], [0.035, 0.012, 0.045], [0.5, 0, 0])
  const eyes = [-1, 1].map((side) => {
    const eye = joint(head, [side * 0.085, 0.035, 0.155])
    part(dark, eye, [0, 0, 0], [0.04, 0.046, 0.03])
    part(shine, eye, [side * -0.012, 0.016, 0.024], [0.011, 0.011, 0.008])
    return eye
  })
  // Floppy ears hang from the top of the head and swing with every step.
  const ears = [-1, 1].map((side) => {
    const pivot = joint(head, [side * 0.15, 0.11, -0.02])
    part(ear, pivot, [side * 0.02, -0.1, 0], [0.055, 0.12, 0.032], [0, 0, side * 0.2])
    return { pivot, side }
  })

  // Bubbles: "!" when startled, "woof!" now and then.
  const alarm = bubble(kit, '!', 0.34)
  const woof = bubble(kit, 'woof!', 0.42)
  for (const b of [alarm, woof]) {
    b.sprite.position.set(0, 0.92, 0)
    root.add(b.sprite)
  }
  const show = (b: ReturnType<typeof bubble>, amount: number, dt: number) => {
    const s = approach(b.sprite.scale.y, amount * b.size, 16, dt)
    b.sprite.scale.set(s * 1.6, s, 1)
    b.sprite.visible = s > 0.01
  }

  // A soft contact shadow, so it stands on the floor even where real shadows are off.
  const blob = new THREE.Mesh(
    kit.track(new THREE.PlaneGeometry(1, 1)),
    kit.track(
      new THREE.MeshBasicMaterial({
        map: canvasTexture(kit, 128, 128, (ctx) => {
          const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
          g.addColorStop(0, 'rgba(0,0,0,0.55)')
          g.addColorStop(0.6, 'rgba(0,0,0,0.2)')
          g.addColorStop(1, 'rgba(0,0,0,0)')
          ctx.fillStyle = g
          ctx.fillRect(0, 0, 128, 128)
        }),
        transparent: true,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    ),
  )
  blob.rotation.x = -Math.PI / 2
  blob.position.y = 0.015
  group.add(blob)

  // Behaviour.
  let state: State = 'idle'
  let stateTime = 0
  let z = bounds.near
  let x = 0
  let facing = 0
  let phase = 0
  let speed = 0
  let camZ = NaN
  let camSpeed = 0
  let nextBlink = 2
  let nextWoof = 5
  let woofTime = -1
  let jump = 0
  let wag = 0
  const set = (s: State) => {
    state = s
    stateTime = 0
  }
  const wander = (at: number) => Math.sin(at * 0.11) * 0.9

  const update = (eye: THREE.Vector3, time: number, dt: number, night: number, reduced: boolean) => {
    dt = Math.min(dt, 0.1)
    if (Number.isNaN(camZ)) camZ = eye.z
    // Forward along the hall is -z, so walking in makes this negative.
    camSpeed = approach(camSpeed, (eye.z - camZ) / Math.max(dt, 1e-4), 8, dt)
    camZ = eye.z
    stateTime += dt

    const target = clamp(eye.z - LEAD, bounds.far, bounds.near)
    const gap = eye.z - z
    // Out of sight (a jump across the page): simply be where it should be.
    if (gap < -1.5 || gap > 45) {
      z = target
      x = wander(z)
      set('idle')
    }
    const rushing = camSpeed < -4.5
    const still = Math.abs(camSpeed) < 0.5
    const atFinale = eye.z < bounds.finale && z <= target + 0.3

    if (state === 'idle') {
      if (!reduced && rushing && gap < 5.2 && z > bounds.far + 1) set('startle')
      else if (Math.abs(target - z) > 1.1) set('walk')
      else if (!reduced && atFinale && still) set('cheer')
    } else if (state === 'startle') {
      if (stateTime > 0.45) set('walk')
    } else if (state === 'walk') {
      if (Math.abs(target - z) < 0.2 && still) set('idle')
    } else if (state === 'cheer') {
      if (!atFinale || !still) set('idle')
    }

    // Move.
    let vz = 0
    if (state === 'walk') {
      // Trots to keep up, gallops to catch up when it has fallen behind.
      const limit = Math.max(TROT, Math.abs(camSpeed) * 1.25, Math.abs(target - z) * 1.4)
      vz = reduced ? target - z : clamp((target - z) * 2.6, -limit, limit)
    }
    z += vz * (reduced ? 1 : dt)
    // However fast you come, it stays out from under your feet.
    if (z > eye.z - NEAREST) {
      vz = Math.min(vz, (eye.z - NEAREST - z) / Math.max(dt, 1e-4))
      z = eye.z - NEAREST
    }
    const vx = (approach(x, wander(z), 1.5, dt) - x) / Math.max(dt, 1e-4)
    x += vx * dt
    speed = approach(speed, Math.hypot(vz, vx), 10, dt)
    const move = smoothstep(speed, 0.15, TROT)
    const gallop = smoothstep(speed, TROT, TROT + 4)

    // Face where it is going, or the camera when standing.
    const toCamera = Math.atan2(eye.x - x, eye.z - z)
    const heading = speed > 0.3 ? Math.atan2(vx, vz) : toCamera
    facing = turn(facing, heading, speed > 0.3 ? 10 : 4, dt)
    root.position.set(x, 0, z)
    root.rotation.y = facing

    // Gait: a trot (diagonal pairs) that becomes a bounding gallop (pairs together).
    phase += speed * dt * lerp(4.2, 2.1, gallop)
    const t = reduced ? 0 : time
    if (state === 'startle') jump = Math.sin(clamp(stateTime / 0.45, 0, 1) * Math.PI) * 0.3
    else if (state === 'cheer') jump = Math.abs(Math.sin(t * 6.5)) * 0.22
    else jump = approach(jump, 0, 12, dt)
    rig.position.y = Math.abs(Math.sin(phase)) * (0.025 * move + 0.11 * gallop) + jump
    rig.rotation.x = Math.sin(phase * 2) * 0.12 * gallop
    const swing = 0.6 * move
    const trot = [phase, phase + Math.PI, phase + Math.PI, phase]
    const bound = [phase, phase, phase + 2.2, phase + 2.2]
    legs.forEach((leg, i) => {
      const a = lerp(Math.sin(trot[i]), Math.sin(bound[i]), gallop)
      leg.rotation.x = a * swing
    })
    if (state === 'cheer') legs[0].rotation.x = legs[1].rotation.x = -0.9 + Math.sin(t * 13) * 0.25
    body.scale.y = 0.19 * (1 + Math.sin(t * 2.6) * 0.025)

    // Tail: a lazy sway when walking, a proper wag when it is looking at you.
    const happy = state === 'cheer' ? 1 : state === 'idle' ? 0.75 : 0.25
    wag = approach(wag, happy, 4, dt)
    tail.forEach((seg, i) => (seg.rotation.y = Math.sin(t * lerp(3, 15, wag) - i * 0.5) * lerp(0.25, 0.6, wag)))

    // Ears flop with every step.
    for (const e of ears) {
      e.pivot.rotation.z = e.side * (0.15 + Math.abs(Math.sin(phase)) * 0.35 * move + jump * 1.2)
      e.pivot.rotation.x = -0.2 * gallop
    }

    // Look at the camera when standing, with the odd curious head tilt.
    const lookYaw = clamp(wrapAngle(toCamera - facing), -0.8, 0.8) * (1 - move)
    head.rotation.y = approach(head.rotation.y, lookYaw, 6, dt)
    const pitch = Math.atan2(eye.y - 0.8, Math.max(1, Math.hypot(eye.x - x, eye.z - z)))
    head.rotation.x = approach(head.rotation.x, -clamp(pitch, 0, 0.5) * (1 - move) + 0.1 * gallop, 6, dt)
    const tilt = state === 'idle' ? Math.max(0, Math.sin(t * 0.9)) ** 6 * 0.38 : 0
    head.rotation.z = approach(head.rotation.z, state === 'cheer' ? Math.sin(t * 6.5) * 0.15 : tilt, 6, dt)
    // Tongue out when it runs or celebrates.
    tongueMesh.scale.z = approach(tongueMesh.scale.z, gallop > 0.3 || state === 'cheer' ? 0.07 : 0.035, 8, dt)

    // Blink now and then.
    nextBlink -= dt
    const blink = nextBlink < 0 && nextBlink > -0.12
    if (nextBlink < -0.12) nextBlink = 2.5 + Math.random() * 3
    for (const e of eyes) e.scale.y = blink ? 0.12 : 1

    // "!" while startled; "woof!" every so often when standing with you.
    show(alarm, state === 'startle' ? 1 : 0, dt)
    if (!reduced && state === 'idle') {
      nextWoof -= dt
      if (nextWoof < 0) {
        woofTime = 0
        nextWoof = 7 + Math.random() * 6
      }
    }
    if (woofTime >= 0) woofTime += dt
    if (woofTime > 1.1 || state !== 'idle') woofTime = -1
    show(woof, woofTime >= 0 ? 1 : 0, dt)
    if (woofTime >= 0 && woofTime < 0.25) jump = Math.max(jump, Math.sin((woofTime / 0.25) * Math.PI) * 0.06)

    blob.position.set(x, 0.015, z)
    blob.scale.setScalar(0.85 - Math.min(0.35, rig.position.y * 1.2))

    // In the dark hall it glows faintly, so it never disappears.
    for (const m of glowing) m.emissiveIntensity = night * 0.22
  }

  return { group, update }
}
