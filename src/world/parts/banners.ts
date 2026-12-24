import * as THREE from 'three'
import { BOARD } from '../layout'
import type { Kit } from './kit'

/**
 * Exhibition banners standing in the hall: tall printed boards on plinths, angled towards
 * the walker. Each face is drawn on a canvas in the site's own typefaces. A board rises out
 * of its plinth as you come within sight of it.
 */
export type Exhibit = {
  /** Names the board for the page's viewing windows on small screens (`data-window`). */
  id: string
  /** -1 = left wall, 1 = right wall (looking down the hall). */
  side: -1 | 1
  z: number
  kicker: string
  title: string
  detail?: string
  /** A short list (responsibilities, certificates). */
  lines?: string[]
  tags?: string[]
  /** Screenshots, drawn in browser frames (one or two). */
  pictures?: { src: string; label: string }[]
  footer?: string
  /** A huge, faint word along the foot of the board. */
  mark?: string
}

const W = 640
const H = 1440
const PAD = 56
const INNER = W - PAD * 2
const SANS = '"Sora Variable", "Sora", system-ui, sans-serif'
const MONO = '"DM Mono", ui-monospace, monospace'
const INK = '#101216'
const SOFT = '#555a64'
const ACCENT = '#d4882c'

/** Board size, plinth and placement in metres (shared with the camera, see `layout.ts`). */
const { w: BOARD_W, h: BOARD_H, plinth: PLINTH, offset: OFFSET, yaw: YAW } = BOARD
/** How far ahead (metres) a board starts to rise, and how long rising takes (seconds). */
const RISE_AT = 24
const RISE_TIME = 0.9

/** Ease out with a small overshoot, so a board settles like something sprung. */
const springOut = (t: number) => 1 + 2.2 * (t - 1) ** 3 + 1.2 * (t - 1) ** 2

type Ctx = CanvasRenderingContext2D & { letterSpacing?: string }

function wrap(ctx: Ctx, text: string, width: number, max: number) {
  const words = text.split(/\s+/)
  const lines: string[] = []
  let line = ''
  for (const word of words) {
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

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath()
  ctx.roundRect(x, y, w, h, r)
}

/** A screenshot in a small browser window, cropped to fill (the captures are 16:10). */
function browser(ctx: Ctx, img: HTMLImageElement | undefined, label: string, x: number, y: number, w: number) {
  const bar = 30
  const h = Math.round((w * 10) / 16) + bar
  ctx.save()
  roundRect(ctx, x, y, w, h, 16)
  ctx.fillStyle = '#111318'
  ctx.fill()
  ctx.clip()
  ctx.fillStyle = '#1b1e24'
  ctx.fillRect(x, y, w, bar)
  ;['#ff8a7a', '#ffc98a', '#8fdca4'].forEach((c, i) => {
    ctx.fillStyle = c
    ctx.beginPath()
    ctx.arc(x + 20 + i * 16, y + bar / 2, 4.5, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.font = `400 15px ${MONO}`
  ctx.fillStyle = '#eae9e499'
  ctx.textAlign = 'center'
  ctx.fillText(label, x + w / 2 + 20, y + bar / 2 + 5)
  ctx.textAlign = 'left'
  if (img) ctx.drawImage(img, x, y + bar, w, h - bar)
  ctx.restore()
  return h
}

/** Draws one board face. Pictures that have not loaded yet are left as empty frames. */
function paint(canvas: HTMLCanvasElement, scale: number, e: Exhibit, images: (HTMLImageElement | undefined)[]) {
  const ctx = canvas.getContext('2d') as Ctx
  ctx.setTransform(scale, 0, 0, scale, 0, 0)

  // Paper with a soft light falling from the top.
  ctx.fillStyle = '#efede8'
  ctx.fillRect(0, 0, W, H)
  const light = ctx.createLinearGradient(0, 0, 0, H)
  light.addColorStop(0, 'rgba(255,255,255,0.6)')
  light.addColorStop(0.45, 'rgba(255,255,255,0)')
  light.addColorStop(1, 'rgba(60,66,78,0.1)')
  ctx.fillStyle = light
  ctx.fillRect(0, 0, W, H)

  // The big faint word first, so everything else sits over it.
  if (e.mark) {
    ctx.font = `800 300px ${SANS}`
    ctx.letterSpacing = '-12px'
    const size = Math.min(300, (300 * 540) / Math.max(1, ctx.measureText(e.mark).width))
    ctx.font = `800 ${size}px ${SANS}`
    ctx.fillStyle = 'rgba(16,18,22,0.075)'
    ctx.fillText(e.mark, PAD - 10, H - 52)
    ctx.letterSpacing = '0px'
  }

  ctx.font = `400 25px ${MONO}`
  ctx.fillStyle = SOFT
  ctx.fillText(e.kicker, PAD, 104)
  ctx.fillStyle = ACCENT
  ctx.fillRect(PAD, 126, 46, 5)

  let y = 238
  ctx.font = `600 78px ${SANS}`
  ctx.letterSpacing = '-3px'
  ctx.fillStyle = INK
  for (const line of wrap(ctx, e.title, INNER, 4)) {
    ctx.fillText(line, PAD - 3, y)
    y += 82
  }
  ctx.letterSpacing = '0px'

  if (e.detail) {
    y += 12
    ctx.font = `400 31px ${SANS}`
    ctx.fillStyle = SOFT
    for (const line of wrap(ctx, e.detail, INNER, 6)) {
      ctx.fillText(line, PAD, y)
      y += 43
    }
  }

  if (e.lines?.length) {
    y += 22
    ctx.font = `500 28px ${SANS}`
    for (const [i, item] of e.lines.entries()) {
      ctx.fillStyle = ACCENT
      ctx.font = `400 21px ${MONO}`
      ctx.fillText(String(i + 1).padStart(2, '0'), PAD, y)
      ctx.fillStyle = INK
      ctx.font = `500 28px ${SANS}`
      for (const line of wrap(ctx, item, INNER - 52, 3)) {
        ctx.fillText(line, PAD + 52, y)
        y += 37
      }
      y += 16
    }
  }

  if (e.tags?.length) {
    y += 18
    ctx.font = `400 21px ${MONO}`
    let x = PAD
    for (const tag of e.tags) {
      const w = ctx.measureText(tag).width + 30
      if (x + w > W - PAD) {
        x = PAD
        y += 50
      }
      roundRect(ctx, x, y - 28, w, 40, 20)
      ctx.strokeStyle = 'rgba(16,18,22,0.28)'
      ctx.lineWidth = 1.5
      ctx.stroke()
      ctx.fillStyle = INK
      ctx.fillText(tag, x + 15, y)
      x += w + 10
    }
    y += 26
  }

  if (e.pictures?.length) {
    y += 30
    for (const [i, picture] of e.pictures.entries()) {
      y += browser(ctx, images[i], picture.label, PAD, y, INNER) + 22
    }
  }

  if (e.footer) {
    ctx.font = `400 24px ${MONO}`
    ctx.fillStyle = SOFT
    ctx.fillText(e.footer, PAD, Math.max(y + 40, H - 300))
  }
}

export const fontsReady = () =>
  Promise.race([
    Promise.all([document.fonts.load(`600 78px ${SANS}`), document.fonts.load(`400 25px ${MONO}`)]),
    new Promise((r) => setTimeout(r, 2500)),
  ]).catch(() => undefined)

export function loadImage(src: string) {
  return new Promise<HTMLImageElement | undefined>((resolve) => {
    const img = new Image()
    img.decoding = 'async'
    img.onload = () => resolve(img)
    img.onerror = () => resolve(undefined)
    img.src = src
  })
}

/** `pace` is awaited between boards, so painting them never blocks a frame for long. */
export async function buildBanners(
  kit: Kit,
  exhibits: Exhibit[],
  textureScale: number,
  pace?: () => Promise<void>,
  /** Called when a face is repainted (its screenshots arrived), to upload it ahead of use. */
  repainted?: (texture: THREE.Texture) => void,
) {
  await fontsReady()
  const group = new THREE.Group()
  const faces: THREE.MeshStandardMaterial[] = []
  const sheets: { sheet: THREE.Group; z: number; t: number }[] = []
  const plane = kit.track(new THREE.PlaneGeometry(BOARD_W, BOARD_H))
  const scale = Math.max(0.3, textureScale)

  const textures: THREE.Texture[] = []

  for (const e of exhibits) {
    await pace?.()
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(W * scale)
    canvas.height = Math.round(H * scale)
    paint(canvas, scale, e, [])
    const texture = kit.track(new THREE.CanvasTexture(canvas))
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 8
    textures.push(texture)
    const face = kit.track(
      new THREE.MeshStandardMaterial({
        map: texture,
        emissiveMap: texture,
        emissive: '#ffffff',
        emissiveIntensity: 0.1,
        roughness: 0.85,
        metalness: 0,
      }),
    )
    faces.push(face)

    // Screenshots arrive later; repaint the face once they have.
    if (e.pictures?.length) {
      Promise.all(e.pictures.map((p) => loadImage(p.src))).then((images) => {
        paint(canvas, scale, e, images)
        texture.needsUpdate = true
        repainted?.(texture)
      })
    }

    const board = new THREE.Group()
    board.position.set(e.side * OFFSET, 0, e.z)
    board.rotation.y = -e.side * YAW

    // The board itself hinges at the top of the plinth, so it can rise out of it.
    const sheet = new THREE.Group()
    sheet.position.y = PLINTH
    const frame = new THREE.Mesh(kit.box, kit.graphite)
    frame.scale.set(BOARD_W + 0.05, BOARD_H + 0.05, 0.06)
    frame.position.y = BOARD_H / 2
    frame.castShadow = true
    const front = new THREE.Mesh(plane, face)
    front.position.set(0, BOARD_H / 2, 0.032)
    front.receiveShadow = true
    sheet.add(frame, front)
    sheets.push({ sheet, z: e.z, t: 0 })
    const plinth = new THREE.Mesh(kit.box, kit.graphite)
    plinth.scale.set(BOARD_W + 0.34, PLINTH, 0.62)
    plinth.position.y = PLINTH / 2
    plinth.castShadow = true
    plinth.receiveShadow = true
    // A warm line along the plinth's front edge, like the arches.
    const strip = new THREE.Mesh(kit.box, kit.strip)
    strip.scale.set(BOARD_W + 0.34, 0.014, 0.014)
    strip.position.set(0, PLINTH + 0.004, 0.31)
    board.add(sheet, plinth, strip)
    group.add(board)
  }

  return {
    group,
    textures,
    /** Day: printed boards. Night: they glow softly, like lightboxes. */
    update(eye: THREE.Vector3, dt: number, night: number, reduced: boolean) {
      const glow = THREE.MathUtils.lerp(0.08, 0.6, night)
      for (const f of faces) f.emissiveIntensity = glow
      for (const s of sheets) {
        const want = eye.z - s.z < RISE_AT ? 1 : 0
        s.t = reduced ? want : THREE.MathUtils.clamp(s.t + (want ? dt : -dt) / RISE_TIME, 0, 1)
        const h = want ? springOut(s.t) : s.t * s.t
        s.sheet.visible = h > 0.002
        s.sheet.scale.y = Math.max(0.002, h)
      }
    },
  }
}
