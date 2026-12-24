import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { world } from './state'
import { EXHIBITS, PROJECT_SCREENS } from './exhibits'
import { EXIT_Z, FINALE, FLOOR_WORDS, fovFor, GATE, HALL, HALL_ARCH, KEYS, NAME, SCREENS } from './layout'
import type { Key } from './layout'
import { createMood, moodAt } from './mood'
import { buildArch, buildCurtain, buildFins, buildHall } from './parts/arches'
import { buildMotes, buildPosts, buildRing, buildSkyline } from './parts/atmosphere'
import { buildBanners } from './parts/banners'
import { buildScreens } from './parts/screens'
import { buildPup } from './parts/pup'
import { buildFloor, buildGrounding, buildShadowCatcher } from './parts/floor'
import { createKit } from './parts/kit'
import type { Kit, Quality } from './parts/kit'
import { buildName, floorWord } from './parts/letters'
import { createComposer } from './parts/post'
import { buildSky, buildStars } from './parts/sky'

export { pickQuality } from './parts/kit'

const { clamp, lerp, smoothstep, degToRad } = THREE.MathUtils
/** Exponential approach, frame-rate independent. */
const damp = (from: number, to: number, rate: number, dt: number) => from + (to - from) * (1 - Math.exp(-rate * dt))

/** A critically damped spring towards `target` (the camera's walk). Returns [value, velocity]. */
function spring(value: number, target: number, velocity: number, time: number, dt: number): [number, number] {
  const omega = 2 / time
  const x = omega * dt
  const decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
  const change = value - target
  const temp = (velocity + omega * change) * dt
  return [target + (change + temp) * decay, (velocity - omega * temp) * decay]
}

type Built = {
  kit: Kit
  sky: ReturnType<typeof buildSky>
  stars: ReturnType<typeof buildStars>
  floor: ReturnType<typeof buildFloor>
  catcher: ReturnType<typeof buildShadowCatcher> | null
  grounding: ReturnType<typeof buildGrounding>
  name: ReturnType<typeof buildName>
  curtain: ReturnType<typeof buildCurtain>
  motes: ReturnType<typeof buildMotes>
  skyline: ReturnType<typeof buildSkyline>
  posts: ReturnType<typeof buildPosts>
  ring: ReturnType<typeof buildRing>
  words: THREE.MeshStandardMaterial
  /** Built after the page has opened (see `buildExhibits`), so null until then. */
  banners: Awaited<ReturnType<typeof buildBanners>> | null
  screens: Awaited<ReturnType<typeof buildScreens>> | null
  pup: ReturnType<typeof buildPup>
}

export class Engine {
  readonly renderer: THREE.WebGLRenderer
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(46, 1, 0.1, 420)
  private quality: Quality
  private fog = new THREE.FogExp2('#a9b4bd', 0.003)
  private sun = new THREE.DirectionalLight('#ffffff', 2)
  private hemi = new THREE.HemisphereLight('#dde8ff', '#cbc1b6', 0.5)
  private post: ReturnType<typeof createComposer> | null = null
  private env: THREE.Texture | null = null
  private parts: Built | null = null
  private keys: Key[] = KEYS
  private positions: THREE.CatmullRomCurve3
  private targets: THREE.CatmullRomCurve3
  private eye = new THREE.Vector3()
  private aim = new THREE.Vector3()
  private sunDir = new THREE.Vector3()
  private focus = new THREE.Vector3()
  private lightRight = new THREE.Vector3()
  private lightUp = new THREE.Vector3()
  private mood = createMood()
  private dustDay = new THREE.Color('#17191d')
  private dustNight = new THREE.Color('#ffc98a')
  private wordsDay = new THREE.Color('#8f959d')
  private wordsNight = new THREE.Color('#2a2d36')
  private reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  private travel = 0
  private speed = 0
  private settled = false
  private opened = -1
  private px = 0
  private py = 0
  private pixelRatio = 1
  private shadowExtent = 0
  private slowWindows = 0
  private sampleTime = 0
  private sampleCount = 0
  private lost = false
  private disposed = false

  readonly canvas: HTMLCanvasElement

  constructor(canvas: HTMLCanvasElement, quality: Quality) {
    this.canvas = canvas
    this.quality = quality
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: false,
      stencil: false,
      powerPreference: 'high-performance',
    })
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.shadowMap.enabled = quality.shadows > 0
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.scene.fog = this.fog
    this.camera.layers.enable(1)
    this.positions = Engine.curve(this.keys, 'pos')
    this.targets = Engine.curve(this.keys, 'look')
    canvas.addEventListener('webglcontextlost', this.onLost)
    canvas.addEventListener('webglcontextrestored', this.onRestored)
  }

  /** Builds the world in a few steps, yielding a frame between them so the preloader keeps moving. */
  async build(progress: (p: number) => void) {
    const frame = () => new Promise<void>((r) => requestAnimationFrame(() => r()))
    const alive = () => !this.disposed
    const kit = createKit(this.quality)
    const { scene } = this

    const pmrem = new THREE.PMREMGenerator(this.renderer)
    const room = new RoomEnvironment()
    this.env = pmrem.fromScene(room, 0.04).texture
    room.dispose()
    pmrem.dispose()
    scene.environment = this.env

    if (this.quality.shadows > 0) {
      const s = this.sun.shadow
      this.sun.castShadow = true
      s.mapSize.setScalar(this.quality.shadows)
      s.camera.near = 1
      s.camera.far = 460
      s.bias = -0.0005
      s.normalBias = 0.05
      s.radius = 3
    }
    scene.add(this.sun, this.sun.target, this.hemi)
    progress(0.15)
    await frame()
    if (!alive()) return

    // Sky and floor.
    const sky = buildSky(kit)
    const stars = buildStars(kit, this.quality.stars)
    scene.add(sky.mesh, stars.points)
    const size = this.renderer.getDrawingBufferSize(new THREE.Vector2())
    const floor = buildFloor(kit, size.x * this.quality.reflectionScale, size.y * this.quality.reflectionScale)
    scene.add(floor.group)
    const catcher = this.quality.shadows > 0 ? buildShadowCatcher(kit) : null
    if (catcher) scene.add(catcher.mesh)
    progress(0.3)
    await frame()
    if (!alive()) return

    // The name and the gate in the middle of it.
    const inner = GATE.radius + GATE.frame + NAME.gap
    const name = buildName(kit, NAME.left, NAME.right, NAME.cap, NAME.depth, inner)
    scene.add(name.group)
    scene.add(buildArch(kit, GATE, 0))
    const curtain = buildCurtain(kit, GATE)
    scene.add(curtain.mesh)
    progress(0.48)
    await frame()
    if (!alive()) return

    // The hall, its walls, the exit gate and the great arch at the end.
    const hallZ = Array.from({ length: HALL.count }, (_, i) => HALL.start - i * HALL.step)
    scene.add(buildHall(kit, HALL_ARCH, hallZ))
    const finX = HALL_ARCH.radius + HALL_ARCH.frame + 1.1
    scene.add(buildFins(kit, finX, -3, EXIT_Z + 2, 1.25))
    scene.add(buildArch(kit, GATE, EXIT_Z))
    scene.add(buildArch(kit, FINALE, FINALE.z, 96))
    progress(0.6)
    await frame()
    if (!alive()) return

    // The small dog who walks the hall with you. (The banners and project screens come
    // later, once the page is open: see `buildExhibits`.)
    const pup = buildPup(kit, { near: 7, far: FINALE.z + 14, finale: FINALE.z + 40 })
    scene.add(pup.group)
    progress(0.68)
    await frame()
    if (!alive()) return

    // Words on the floor, posts, the last court, the skyline, the dust.
    const words = kit.track(
      new THREE.MeshStandardMaterial({
        color: '#8f959d',
        roughness: 0.92,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      }),
    )
    for (const w of FLOOR_WORDS) {
      const word = floorWord(kit, w.text, w.text.length > 8 ? 1.5 : 1.8, words)
      word.group.position.z = w.z
      scene.add(word.group)
    }
    const spots: { x: number; z: number }[] = []
    for (let z = 3.5; z <= 15.5; z += 3) spots.push({ x: -2.3, z }, { x: 2.3, z })
    for (let z = FINALE.z + 12; z <= FINALE.z + 26; z += 3.5) spots.push({ x: -5.5, z }, { x: 5.5, z })
    const posts = buildPosts(kit, spots)
    const ring = buildRing(kit, FINALE.z + 9, 7.5)
    const skyline = buildSkyline(kit)
    const motes = buildMotes(kit, this.quality.motes)
    scene.add(posts.group, ring.mesh, skyline.mesh, motes.points)

    // Soft contact shade under the letters and every arch foot.
    const patches: Parameters<typeof buildGrounding>[1] = name.feet.map((f) => ({
      x: f.x,
      z: 0,
      w: f.width + 1.6,
      d: NAME.depth + 2.6,
      strength: 0.6,
      name: true,
    }))
    const feet = (spec: typeof GATE, z: number, strength: number) => {
      for (const side of [-1, 1]) {
        patches.push({ x: side * (spec.radius + spec.frame / 2), z, w: spec.frame + 1, d: spec.depth + 1, strength })
      }
    }
    feet(GATE, 0, 0.5)
    feet(GATE, EXIT_Z, 0.5)
    feet(FINALE, FINALE.z, 0.6)
    hallZ.forEach((z) => feet(HALL_ARCH, z, 0.42))
    for (const e of EXHIBITS) patches.push({ x: e.side * 2.75, z: e.z, w: 2.2, d: 1.4, strength: 0.4 })
    for (const s of PROJECT_SCREENS) patches.push({ x: SCREENS.x, z: s.z, w: 3.2, d: 1.3, strength: 0.32 })
    const grounding = buildGrounding(kit, patches)
    scene.add(grounding.mesh)

    this.parts = {
      kit,
      sky,
      stars,
      floor,
      catcher,
      grounding,
      name,
      curtain,
      motes,
      skyline,
      posts,
      ring,
      words,
      banners: null,
      screens: null,
      pup,
    }
    this.post = createComposer(this.renderer, scene, this.camera, this.quality)
    this.resize()
    progress(0.8)
    await frame()
    if (!alive()) return

    await this.compile(scene)
    if (!alive()) return
    progress(0.95)
    this.update(0, 1 / 60)
    progress(1)
    void this.buildExhibits(kit)
  }

  /**
   * Compiles the shaders an object needs, in parallel where the browser allows, for the
   * composer's buffer: that is where frames are drawn (linear, no tone mapping), so compiling
   * for the canvas would build programs no frame uses and leave the real ones to compile, one
   * blocking call at a time, in the first frames that need them.
   */
  private compile(object: THREE.Object3D, target?: THREE.Scene) {
    const before = this.renderer.getRenderTarget()
    this.renderer.setRenderTarget(this.post?.target ?? null)
    // compileAsync picks every program synchronously, then waits for the GPU: the target only
    // has to be set for the call itself.
    const ready = this.renderer.compileAsync(object, this.camera, target)
    this.renderer.setRenderTarget(before)
    return ready.catch(() => undefined)
  }

  /**
   * The banners and project screens. None of them is in view when the page opens, so they
   * are left out of the build behind the preloader: once the intro has played (or the
   * visitor starts scrolling), they are painted one board per idle moment, their shaders
   * compiled off the main path and their textures uploaded ahead of time, so walking up to
   * them never stalls a frame. Boards rise out of their plinths as they come into view
   * anyway, which covers a late arrival.
   */
  private async buildExhibits(kit: Kit) {
    const alive = () => !this.disposed && !!this.parts
    const idle = () =>
      new Promise<void>((resolve) => {
        if ('requestIdleCallback' in window) window.requestIdleCallback(() => resolve(), { timeout: 200 })
        else requestAnimationFrame(() => resolve())
      })
    const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
    const begun = performance.now()
    while (alive() && world.intro < 1 && world.travel < 0.25 && performance.now() - begun < 6000) await wait(120)
    if (!alive()) return
    const upload = (texture: THREE.Texture) =>
      idle().then(() => {
        if (alive()) this.renderer.initTexture(texture)
      })
    const place = async <T extends { group: THREE.Group; textures: THREE.Texture[] }>(made: T) => {
      await this.compile(made.group, this.scene)
      for (const texture of made.textures) {
        await idle()
        if (!alive()) return false
        this.renderer.initTexture(texture)
      }
      if (!alive()) return false
      this.scene.add(made.group)
      return true
    }

    const addBanners = async () => {
      const banners = await buildBanners(kit, EXHIBITS, this.quality.textureScale, idle, upload)
      if (!alive() || !(await place(banners)) || !this.parts) return false
      this.parts.banners = banners
      return true
    }
    const addScreens = async () => {
      const screens = await buildScreens(kit, PROJECT_SCREENS, this.quality.textureScale, idle, upload)
      if (!alive() || !(await place(screens)) || !this.parts) return false
      this.parts.screens = screens
      return true
    }
    // Nearest first: someone who has already scrolled down to the projects should not wait
    // for the boards they have walked past.
    const order = this.eye.z < SCREENS.start + 12 ? [addScreens, addBanners] : [addBanners, addScreens]
    for (const add of order) if (!(await add())) return
  }

  private static curve(keys: Key[], field: 'pos' | 'look') {
    return new THREE.CatmullRomCurve3(
      keys.map((k) => new THREE.Vector3(...k[field])),
      false,
      'catmullrom',
      0.32,
    )
  }

  /** Swaps the camera's stops (they differ between wide and narrow screens; see `keys.ts`). */
  setKeys(keys: Key[]) {
    if (keys === this.keys) return
    const same =
      keys.length === this.keys.length &&
      keys.every(
        (k, i) =>
          k.pos.every((v, j) => v === this.keys[i].pos[j]) && k.look.every((v, j) => v === this.keys[i].look[j]),
      )
    if (same) return
    const layoutChanged = keys.length !== this.keys.length
    this.keys = keys
    this.positions = Engine.curve(keys, 'pos')
    this.targets = Engine.curve(keys, 'look')
    this.frameName(this.camera.aspect)
    // A different set of stops means a different travel scale: jump, don't glide.
    if (layoutChanged) this.settled = false
  }

  resize() {
    const w = this.canvas.clientWidth || window.innerWidth
    const h = this.canvas.clientHeight || window.innerHeight
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, this.quality.dpr)
    this.renderer.setPixelRatio(this.pixelRatio)
    this.renderer.setSize(w, h, false)
    this.post?.setSize(w, h, this.pixelRatio)
    const aspect = w / h
    this.camera.aspect = aspect
    this.camera.fov = fovFor(aspect)
    this.camera.updateProjectionMatrix()
    this.frameName(aspect)
    if (this.parts) {
      const scale = this.quality.reflectionScale
      this.parts.floor.resize(w * this.pixelRatio * scale, h * this.pixelRatio * scale)
      this.parts.motes.uniforms.uPixel.value = this.pixelRatio
      this.parts.stars.uniforms.uPixel.value = this.pixelRatio
    }
  }

  /** Re-frames the opening view so the whole name fits the width, sitting in the lower part of the screen. */
  private frameName(aspect: number) {
    const name = this.parts?.name
    if (!name) return
    const tan = Math.tan(degToRad(this.camera.fov / 2))
    const narrow = 1 - smoothstep(aspect, 0.6, 1.1)
    const cx = (name.left + name.right) / 2
    const half = (name.right - name.left) / 2
    const distance = clamp((half * 1.1) / (tan * aspect), 30, 160)
    const height = 2.2
    // Where the middle of the letters sits on screen: below centre on wide screens.
    const screenY = lerp(-0.3, -0.08, narrow)
    const toLetters = Math.atan((NAME.cap / 2 - height) / distance)
    const pitch = toLetters - Math.atan(screenY * tan)
    this.positions.points[0].set(cx, height, name.front + distance)
    this.targets.points[0].set(cx, height + distance * Math.tan(pitch), name.front)
    world.length = this.positions.points[0].z - this.positions.points[this.positions.points.length - 1].z
  }

  private aimSun(elevation: number, shadows: boolean) {
    const a = degToRad(elevation)
    this.sunDir.set(Math.cos(a) * 0.78, Math.sin(a), Math.cos(a) * -0.55).normalize()
    const plaza = this.eye.z > 6
    const extent = plaza ? 56 : 30
    if (plaza) this.focus.set(6, 0, 2)
    else this.focus.set(0, 0, this.eye.z - 13)
    const shadow = this.sun.shadow
    if (shadows && extent !== this.shadowExtent) {
      this.shadowExtent = extent
      Object.assign(shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent })
      shadow.camera.updateProjectionMatrix()
    }
    if (shadows) {
      // Snap the shadow camera to whole texels so edges don't crawl as the camera walks.
      const texel = (extent * 2) / shadow.mapSize.x
      this.lightRight.set(0, 1, 0).cross(this.sunDir).normalize()
      this.lightUp.copy(this.sunDir).cross(this.lightRight).normalize()
      const along = this.focus.dot(this.sunDir)
      const x = Math.round(this.focus.dot(this.lightRight) / texel) * texel
      const y = Math.round(this.focus.dot(this.lightUp) / texel) * texel
      this.focus
        .copy(this.lightRight)
        .multiplyScalar(x)
        .addScaledVector(this.lightUp, y)
        .addScaledVector(this.sunDir, along)
    }
    this.sun.target.position.copy(this.focus)
    this.sun.position.copy(this.focus).addScaledVector(this.sunDir, 220)
  }

  /** One frame. `time` in seconds since start, `dt` the step. */
  update(time: number, dt: number) {
    const p = this.parts
    if (this.lost || !p || !this.post) return
    const reduced = this.reducedQuery.matches
    const t = reduced ? 0 : time

    // Walk: the camera follows the scroll on a soft spring.
    if (!this.settled || reduced) {
      this.travel = world.travel
      this.speed = 0
      this.settled = true
    } else {
      ;[this.travel, this.speed] = spring(this.travel, world.travel, this.speed, 0.26, dt)
    }
    const u = clamp(this.travel / (this.keys.length - 1), 0, 1)
    this.positions.getPoint(u, this.eye)
    this.targets.getPoint(u, this.aim)

    // Intro: the name rises, and the camera glides in from further back and higher up.
    if (reduced) p.name.rise(Infinity)
    else {
      if (this.opened < 0 && world.intro > 0) this.opened = time
      p.name.rise(this.opened < 0 ? 0 : time - this.opened)
    }
    const intro = reduced ? 1 : 1 - (1 - clamp(world.intro, 0, 1)) ** 3
    this.eye.z += (1 - intro) * 16
    this.eye.y += (1 - intro) * 2.2

    this.px = damp(this.px, world.pointerX, 3, dt)
    this.py = damp(this.py, world.pointerY, 3, dt)
    this.camera.position.copy(this.eye)
    this.camera.lookAt(this.aim)
    this.camera.rotateY(-this.px * 0.075)
    this.camera.rotateX(this.py * 0.04)
    this.camera.updateMatrixWorld()

    // Light and weather for where the camera stands.
    const m = moodAt(this.eye.z, this.mood)
    this.scene.background = m.sky
    this.fog.color.copy(m.sky)
    this.fog.density = m.fog
    this.scene.environmentIntensity = m.env
    this.sun.intensity = m.sun
    this.sun.color.copy(m.sunColor)
    this.hemi.intensity = 0.55 * m.env
    const shadows = this.quality.shadows > 0 && m.sun > 0.02
    this.renderer.shadowMap.autoUpdate = shadows
    this.aimSun(m.elevation, shadows)
    if (p.catcher) p.catcher.material.opacity = 0.34 * smoothstep(m.sun, 0.05, 0.6)

    const breathe = 1 + Math.sin(t * 0.7) * 0.03
    const glow = p.kit.glow.uniforms
    glow.uStrength.value = m.glow * 0.26 * breathe
    glow.uFog.value = m.fog
    p.kit.strip.color.copy(p.kit.warm).multiplyScalar(1 + m.glow * 1.25)
    p.posts.capMaterial.color.copy(p.kit.warm).multiplyScalar(1.6 + m.glow * 2.4)
    p.ring.material.color.copy(p.kit.warm).multiplyScalar(0.6 + m.glow * 1.6)
    p.ring.material.opacity = smoothstep(m.night, 0.3, 1)

    const sky = p.sky.uniforms
    p.sky.mesh.position.copy(this.eye)
    sky.uSky.value.copy(m.sky)
    sky.uNight.value = m.night
    sky.uTime.value = t
    sky.uCover.value = m.cloud
    sky.uSunDir.value.copy(this.sunDir)
    sky.uSunTint.value.copy(m.sunColor).multiplyScalar(Math.min(1, m.sun / 2.4))
    sky.uLit.value.copy(m.lit)
    sky.uShade.value.copy(m.shade)
    p.stars.points.position.copy(this.eye)
    p.stars.uniforms.uNight.value = smoothstep(m.night, 0.5, 1)
    p.stars.uniforms.uTime.value = t

    for (const f of p.floor.uniforms) {
      f.uBase.value.copy(m.floor)
      f.uSeam.value.copy(m.floor).multiplyScalar(0.8)
      f.uFogColor.value.copy(m.sky)
      f.uFog.value = m.fog
      f.uWet.value = lerp(0.78, 0.9, m.night)
    }
    p.words.color.copy(this.wordsDay).lerp(this.wordsNight, m.night)
    p.curtain.set(smoothstep(34 - this.eye.z, 0, 22), t)
    p.skyline.update(m.sky, m.night)
    p.grounding.update(m.fog, m.night, reduced ? 1 : this.opened < 0 ? 0 : smoothstep(time - this.opened, 0.9, 2.6))
    p.banners?.update(this.eye, dt, m.night, reduced)
    p.screens?.update(this.eye, time, dt, reduced)
    p.pup.update(this.eye, time, dt, m.night, reduced)

    const motes = p.motes.uniforms
    motes.uTime.value = t
    motes.uCamera.value.copy(this.eye)
    motes.uColor.value.copy(this.dustDay).lerp(this.dustNight, m.night)
    motes.uOpacity.value = lerp(0.3, 0.75, m.night)

    world.metres = clamp(this.positions.points[0].z - this.eye.z, 0, world.length)
    p.floor.reflect(this.renderer, this.scene, this.camera)
    this.post.render(t, dt)
    this.watch(dt)
  }

  /** If frames keep running slow, give up the expensive extras one at a time. */
  private watch(dt: number) {
    // Automated browsers render in software; judging quality by their frame times would be wrong.
    if (dt > 0.2 || navigator.webdriver) return
    this.sampleTime += dt
    this.sampleCount += 1
    // Judged over time, not frame count: at 10 fps, 90 frames would be nine seconds of stutter.
    if (this.sampleTime < 1.5) return
    const average = this.sampleTime / this.sampleCount
    this.sampleTime = 0
    this.sampleCount = 0
    this.slowWindows = average > 1 / 40 ? this.slowWindows + 1 : 0
    if (this.slowWindows < 2) return
    this.slowWindows = 0
    if (this.quality.dpr > 1.25) {
      this.quality = { ...this.quality, dpr: Math.max(1.25, this.quality.dpr - 0.25) }
      this.resize()
    } else if (this.parts?.floor.dropReflections()) {
      this.quality = { ...this.quality, reflections: false }
    } else if (this.quality.shadows > 0) {
      this.quality = { ...this.quality, shadows: 0 }
      this.sun.castShadow = false
      if (this.parts?.catcher) this.parts.catcher.mesh.visible = false
    } else if (this.quality.dpr > 1) {
      this.quality = { ...this.quality, dpr: 1 }
      this.resize()
    }
  }

  private onLost = (e: Event) => {
    e.preventDefault()
    this.lost = true
  }

  private onRestored = () => {
    this.lost = false
    this.resize()
  }

  dispose() {
    this.disposed = true
    this.canvas.removeEventListener('webglcontextlost', this.onLost)
    this.canvas.removeEventListener('webglcontextrestored', this.onRestored)
    this.parts?.kit.disposables.forEach((d) => d.dispose())
    this.scene.traverse((o) => {
      if (o instanceof THREE.InstancedMesh) o.dispose()
    })
    this.env?.dispose()
    this.sun.shadow.map?.dispose()
    this.post?.dispose()
    this.renderer.renderLists.dispose()
    this.renderer.dispose()
    this.renderer.forceContextLoss()
  }
}
