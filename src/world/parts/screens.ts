import * as THREE from 'three'
import type { Blueprint } from '../../data/content'
import { SCREENS } from '../layout'
import { fontsReady, loadImage } from './banners'
import type { Kit } from './kit'

/**
 * Project screens: wide 16:9 displays on slim stands along the left of the hall, one per
 * project, turned towards the walker. Each shows the project's real screenshot (or, where
 * none exists, its labelled system sketch) beside its title and stack. They switch on as
 * you come near, and the one you are standing at is the brightest.
 */
export type ScreenSpec = {
  z: number
  /** "01 / 06" */
  index: string
  title: string
  category: string
  stack: string[]
  scope: string
  picture?: { src: string; label: string }
  /** Drawn in place of a screenshot when there is none. */
  sketch?: Blueprint
  /** A large faint number in the corner. */
  mark: string
}

const W = 1600
const H = 900
const PAD = 72
const COL = 500
const FRAME_X = 620
const FRAME_W = W - PAD - FRAME_X
const BAR = 40
const PAGE_H = Math.round((FRAME_W * 10) / 16)
const FRAME_Y = Math.round((H - PAGE_H - BAR) / 2) + 18
const SANS = '"Sora Variable", "Sora", system-ui, sans-serif'
const MONO = '"DM Mono", ui-monospace, monospace'
const FG = '#eae9e4'
const SOFT = '#a8adb7'
const WARM = '#ffc98a'
const NODE_H = 26

/** Screens switch on when you are this close (metres ahead), over this many seconds. */
const ON_AT = 20
const ON_TIME = 0.8
/** Brightness: off, lit but not yours, the one you are at. Kept below the bloom threshold. */
const OFF = 0.035
const DIM = 0.5
const LIT = 0.97

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string }

function wrap(ctx: Ctx, text: string, width: number, max: number) {
  const lines: string[] = []
  let line = ''
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word
    if (ctx.measureText(next).width > width && line) {
      lines.push(line)
      line = word
    } else line = next
  }
  if (line) lines.push(line)
  if (lines.length > max) {
    lines.length = max
    lines[max - 1] = lines[max - 1].replace(/\s*\S*$/, '…')
  }
  return lines
}

/** The system sketch, drawn the way `components/Blueprint.tsx` draws it on the page. */
function sketch(ctx: Ctx, data: Blueprint, x: number, y: number, w: number, h: number) {
  ctx.fillStyle = '#0f1115'
  ctx.fillRect(x, y, w, h)
  ctx.fillStyle = 'rgba(234,233,228,0.035)'
  for (let gx = x + 24; gx < x + w; gx += 28) for (let gy = y + 24; gy < y + h; gy += 28) ctx.fillRect(gx, gy, 2, 2)

  const s = Math.min((w - 80) / 550, (h - 80) / 200)
  ctx.save()
  ctx.translate(x + (w - 550 * s) / 2, y + (h - 200 * s) / 2)
  ctx.scale(s, s)
  ctx.lineWidth = 1.1 / s
  const byId = new Map(data.nodes.map((n) => [n.id, n]))

  for (const g of data.groups ?? []) {
    ctx.setLineDash([3, 5])
    ctx.strokeStyle = 'rgba(234,233,228,0.22)'
    ctx.beginPath()
    ctx.roundRect(g.x, g.y, g.w, g.h, 12)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.font = `400 8.5px ${MONO}`
    ctx.fillStyle = SOFT
    ctx.fillText(g.label, g.x + 10, g.y - 5)
  }
  ctx.strokeStyle = 'rgba(234,233,228,0.3)'
  for (const [a, b] of data.links) {
    const from = byId.get(a)
    const to = byId.get(b)
    if (!from || !to) continue
    const fw = from.w ?? 120
    const tw = to.w ?? 120
    ctx.beginPath()
    if (to.x >= from.x + fw - 10) {
      const sx = from.x + fw
      const sy = from.y + NODE_H / 2
      const ex = to.x
      const ey = to.y + NODE_H / 2
      const dx = (ex - sx) / 2
      ctx.moveTo(sx, sy)
      ctx.bezierCurveTo(sx + dx, sy, ex - dx, ey, ex, ey)
    } else {
      const sx = from.x + fw / 2
      const sy = from.y + NODE_H
      const ex = to.x + tw / 2
      const ey = to.y
      const dy = (ey - sy) / 2
      ctx.moveTo(sx, sy)
      ctx.bezierCurveTo(sx, sy + dy, ex, ey - dy, ex, ey)
    }
    ctx.stroke()
  }
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  for (const n of data.nodes) {
    const nw = n.w ?? 120
    ctx.beginPath()
    ctx.roundRect(n.x, n.y, nw, NODE_H, n.kind === 'module' ? 6 : NODE_H / 2)
    ctx.fillStyle = n.kind === 'core' ? 'rgba(88,123,255,0.16)' : 'rgba(234,233,228,0.05)'
    ctx.fill()
    ctx.strokeStyle = n.kind === 'core' ? 'rgba(143,166,255,0.7)' : 'rgba(234,233,228,0.36)'
    ctx.stroke()
    ctx.font = `400 10px ${MONO}`
    ctx.fillStyle = FG
    ctx.fillText(n.label, n.x + nw / 2, n.y + NODE_H / 2 + 0.5)
  }
  ctx.restore()
}

function paint(canvas: HTMLCanvasElement, scale: number, s: ScreenSpec, img?: HTMLImageElement) {
  const ctx = canvas.getContext('2d') as Ctx
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.textBaseline = 'alphabetic'

  // Dark glass with a warm light falling from the top left.
  ctx.fillStyle = '#0c0e12'
  ctx.fillRect(0, 0, W, H)
  const glow = ctx.createRadialGradient(320, -80, 40, 320, -80, 1000)
  glow.addColorStop(0, 'rgba(255,180,94,0.13)')
  glow.addColorStop(1, 'rgba(255,180,94,0)')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, W, H)

  // The big faint number behind the text.
  ctx.font = `800 300px ${SANS}`
  ctx.letterSpacing = '-14px'
  ctx.fillStyle = 'rgba(234,233,228,0.05)'
  ctx.fillText(s.mark, PAD - 14, H - 44)
  ctx.letterSpacing = '0px'

  // Header: number, section, scope.
  ctx.font = `400 26px ${MONO}`
  ctx.fillStyle = FG
  ctx.fillText(s.index, PAD, 92)
  ctx.fillStyle = SOFT
  ctx.fillText('Selected work', PAD + ctx.measureText(s.index).width + 28, 92)
  ctx.textAlign = 'right'
  ctx.fillText(s.scope, W - PAD, 92)
  ctx.textAlign = 'left'
  ctx.fillStyle = 'rgba(234,233,228,0.16)'
  ctx.fillRect(PAD, 118, W - PAD * 2, 1.5)
  ctx.fillStyle = WARM
  ctx.fillRect(PAD, FRAME_Y + 4, 46, 5)

  // Title, shrunk if one word would not fit the column.
  ctx.letterSpacing = '-3px'
  ctx.font = `600 84px ${SANS}`
  const longest = Math.max(...s.title.split(/\s+/).map((word) => ctx.measureText(word).width))
  const size = Math.floor(Math.min(84, (84 * COL) / Math.max(1, longest)))
  ctx.font = `600 ${size}px ${SANS}`
  ctx.fillStyle = FG
  let y = FRAME_Y + 34 + size
  for (const line of wrap(ctx, s.title, COL, 3)) {
    ctx.fillText(line, PAD - 3, y)
    y += size * 1.04
  }
  ctx.letterSpacing = '0px'

  y += 14
  ctx.font = `400 30px ${SANS}`
  ctx.fillStyle = SOFT
  for (const line of wrap(ctx, s.category, COL, 2)) {
    ctx.fillText(line, PAD, y)
    y += 40
  }

  y += 34
  ctx.font = `400 22px ${MONO}`
  let x = PAD
  for (const tag of s.stack) {
    const w = ctx.measureText(tag).width + 30
    if (x + w > PAD + COL) {
      x = PAD
      y += 52
    }
    ctx.beginPath()
    ctx.roundRect(x, y - 29, w, 42, 21)
    ctx.strokeStyle = 'rgba(234,233,228,0.3)'
    ctx.lineWidth = 1.5
    ctx.stroke()
    ctx.fillStyle = FG
    ctx.fillText(tag, x + 15, y)
    x += w + 10
  }

  // The page, in a browser window.
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(FRAME_X, FRAME_Y, FRAME_W, PAGE_H + BAR, 18)
  ctx.fillStyle = '#111318'
  ctx.fill()
  ctx.strokeStyle = 'rgba(234,233,228,0.14)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.clip()
  ctx.fillStyle = '#1b1e24'
  ctx.fillRect(FRAME_X, FRAME_Y, FRAME_W, BAR)
  ;['#ff8a7a', '#ffc98a', '#8fdca4'].forEach((c, i) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(FRAME_X + 26 + i * 20, FRAME_Y + BAR / 2, 6, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.font = `400 19px ${MONO}`
  ctx.fillStyle = 'rgba(234,233,228,0.62)'
  ctx.textAlign = 'center'
  ctx.fillText(s.picture?.label ?? 'system sketch · private project', FRAME_X + FRAME_W / 2, FRAME_Y + BAR / 2 + 6)
  ctx.textAlign = 'left'
  if (img) ctx.drawImage(img, FRAME_X, FRAME_Y + BAR, FRAME_W, PAGE_H)
  else if (s.sketch) sketch(ctx, s.sketch, FRAME_X, FRAME_Y + BAR, FRAME_W, PAGE_H)
  ctx.restore()

  if (s.sketch && !s.picture) {
    ctx.font = `400 21px ${MONO}`
    ctx.fillStyle = SOFT
    ctx.textAlign = 'right'
    ctx.fillText('System sketch of the described stack, not a screenshot', W - PAD, FRAME_Y + BAR + PAGE_H + 46)
    ctx.textAlign = 'left'
  }
}

/** `pace` is awaited between screens, so painting them never blocks a frame for long. */
export async function buildScreens(
  kit: Kit,
  specs: ScreenSpec[],
  textureScale: number,
  pace?: () => Promise<void>,
  /** Called when a face is repainted (its screenshot arrived), to upload it ahead of use. */
  repainted?: (texture: THREE.Texture) => void,
) {
  await fontsReady()
  const group = new THREE.Group()
  const plane = kit.track(new THREE.PlaneGeometry(SCREENS.w, SCREENS.h))
  const scale = Math.max(0.3, textureScale)
  const items: { material: THREE.MeshBasicMaterial; z: number; on: number }[] = []
  const legH = SCREENS.y - SCREENS.h / 2 - 0.05
  const textures: THREE.Texture[] = []

  for (const s of specs) {
    await pace?.()
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(W * scale)
    canvas.height = Math.round(H * scale)
    paint(canvas, scale, s)
    const texture = kit.track(new THREE.CanvasTexture(canvas))
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    textures.push(texture)
    const material = kit.track(new THREE.MeshBasicMaterial({ map: texture }))
    material.color.setScalar(OFF)
    items.push({ material, z: s.z, on: 0 })
    if (s.picture) {
      loadImage(s.picture.src).then((img) => {
        if (!img) return
        paint(canvas, scale, s, img)
        texture.needsUpdate = true
        repainted?.(texture)
      })
    }

    const stand = new THREE.Group()
    stand.position.set(SCREENS.x, 0, s.z)
    stand.rotation.y = SCREENS.yaw

    const body = new THREE.Group()
    body.position.y = SCREENS.y
    const shell = new THREE.Mesh(kit.box, kit.graphite)
    shell.scale.set(SCREENS.w + 0.1, SCREENS.h + 0.1, 0.09)
    shell.castShadow = true
    const face = new THREE.Mesh(plane, material)
    face.position.z = 0.047
    // A warm line along the foot of the screen, like the arches and the plinths.
    const strip = new THREE.Mesh(kit.box, kit.strip)
    strip.scale.set(SCREENS.w * 0.9, 0.016, 0.016)
    strip.position.set(0, -SCREENS.h / 2 - 0.05, 0.05)
    body.add(shell, face, strip)
    stand.add(body)

    // Two slim legs on square feet.
    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(kit.box, kit.graphite)
      leg.scale.set(0.06, legH, 0.06)
      leg.position.set(side * SCREENS.w * 0.32, legH / 2, -0.02)
      leg.castShadow = true
      const foot = new THREE.Mesh(kit.box, kit.graphite)
      foot.scale.set(0.36, 0.04, 0.42)
      foot.position.set(side * SCREENS.w * 0.32, 0.02, -0.02)
      foot.receiveShadow = true
      stand.add(leg, foot)
    }
    group.add(stand)
  }

  return {
    group,
    textures,
    update(eye: THREE.Vector3, time: number, dt: number, reduced: boolean) {
      items.forEach((item, i) => {
        const want = eye.z - item.z < ON_AT ? 1 : 0
        item.on = reduced ? want : THREE.MathUtils.clamp(item.on + (want ? dt : -dt) / ON_TIME, 0, 1)
        // The screen you are standing at is the brightest; the others stay dimmer.
        const focus = 1 - THREE.MathUtils.smoothstep(Math.abs(eye.z - (item.z + SCREENS.view)), 1.2, 5.5)
        const lit = THREE.MathUtils.lerp(DIM, LIT, focus)
        // Switching on: a short flicker, then the picture comes up.
        const flicker = !reduced && item.on > 0 && item.on < 0.4 ? (Math.sin(time * 70 + i * 2.3) > 0.1 ? 1 : 0.3) : 1
        const eased = 1 - (1 - item.on) ** 3
        item.material.color.setScalar(OFF + (lit - OFF) * eased * flicker)
      })
    },
  }
}
