import * as THREE from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import type { Kit } from './kit'

const SIZE = 900

type DrawMirror = (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => void
const CENTRE_Z = -90

/**
 * The rain-wet stone floor: square tiles with fine seams, a mirror reflection that is sharp
 * where you look across it and fades where you look down into it, and the scene's fog.
 */
export function buildFloor(kit: Kit, width: number, height: number) {
  const uniforms = {
    color: { value: new THREE.Color() },
    tDiffuse: { value: null as THREE.Texture | null },
    textureMatrix: { value: new THREE.Matrix4() },
    uBase: { value: new THREE.Color('#c7cbd0') },
    uSeam: { value: new THREE.Color('#9da3ab') },
    uFogColor: { value: new THREE.Color() },
    uFog: { value: 0.01 },
    uWet: { value: 0.85 },
    uTexel: { value: new THREE.Vector2(1 / Math.max(width, 1), 1 / Math.max(height, 1)) },
    uReflect: { value: kit.quality.reflections ? 1 : 0 },
  }
  const shader = {
    name: 'WetFloor',
    uniforms,
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix;
      varying vec4 vProj;
      varying vec3 vWorld;
      varying float vDepth;
      void main() {
        vProj = textureMatrix * vec4(position, 1.0);
        vec4 world = modelMatrix * vec4(position, 1.0);
        vWorld = world.xyz;
        vec4 mv = viewMatrix * world;
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform vec3 uBase;
      uniform vec3 uSeam;
      uniform vec3 uFogColor;
      uniform float uFog;
      uniform float uWet;
      uniform vec2 uTexel;
      uniform float uReflect;
      varying vec4 vProj;
      varying vec3 vWorld;
      varying float vDepth;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453);
      }

      void main() {
        // Tiles: 2 m squares, seams anti-aliased with screen-space derivatives.
        vec2 g = vWorld.xz / 2.0;
        vec2 w = fwidth(g);
        vec2 f = abs(fract(g) - 0.5);
        vec2 seam = smoothstep(vec2(0.5) - w * 1.2, vec2(0.5), f);
        float line = max(seam.x, seam.y);
        // Each tile a touch lighter or darker than its neighbours.
        float tone = (hash(floor(g)) - 0.5) * 0.05;
        vec3 base = uBase * (1.0 + tone);
        base = mix(base, uSeam, line * 0.55);

        vec3 view = normalize(cameraPosition - vWorld);
        float grazing = 1.0 - clamp(view.y, 0.0, 1.0);
        float fresnel = 0.06 + 0.94 * pow(grazing, 4.0);

        vec3 colour = base;
        if (uReflect > 0.5) {
          vec2 uv = vProj.xy / vProj.w;
          // Wet stone is not a mirror: a small soft blur, wider in the distance, broken by the seams.
          vec2 spread = uTexel * (1.5 + min(vDepth * 0.04, 3.0));
          vec3 r = texture2D(tDiffuse, uv).rgb * 0.4;
          r += texture2D(tDiffuse, uv + vec2(spread.x, 0.0)).rgb * 0.15;
          r += texture2D(tDiffuse, uv - vec2(spread.x, 0.0)).rgb * 0.15;
          r += texture2D(tDiffuse, uv + vec2(0.0, spread.y * 2.0)).rgb * 0.15;
          r += texture2D(tDiffuse, uv - vec2(0.0, spread.y * 2.0)).rgb * 0.15;
          float amount = clamp(uWet * (0.42 + 0.58 * fresnel), 0.0, 0.94) * (1.0 - line * 0.5);
          colour = mix(base, r, amount);
        } else {
          colour = mix(base, uFogColor, fresnel * 0.5 * uWet);
        }

        float fog = 1.0 - exp(-uFog * uFog * vDepth * vDepth);
        gl_FragColor = vec4(mix(colour, uFogColor, fog), 1.0);
      }
    `,
  }

  const geometry = kit.track(new THREE.PlaneGeometry(SIZE, SIZE))
  const place = (mesh: THREE.Mesh) => {
    mesh.rotation.x = -Math.PI / 2
    mesh.position.z = CENTRE_Z
    mesh.renderOrder = 0
    return mesh
  }
  // The plain floor: no mirror pass. Always built, so a struggling device can fall back to it.
  const plainMaterial = kit.track(
    new THREE.ShaderMaterial({
      uniforms: { ...THREE.UniformsUtils.clone(uniforms), uReflect: { value: 0 } },
      vertexShader: shader.vertexShader,
      fragmentShader: shader.fragmentShader,
    }),
  )
  const plain = place(new THREE.Mesh(geometry, plainMaterial))
  let reflector: Reflector | null = null
  let drawMirror: DrawMirror | null = null
  if (kit.quality.reflections) {
    reflector = new Reflector(geometry, {
      textureWidth: Math.max(2, Math.round(width)),
      textureHeight: Math.max(2, Math.round(height)),
      clipBias: 0.003,
      multisample: 0,
      shader,
    })
    const r = reflector
    kit.track({ dispose: () => r.dispose() })
    place(reflector)
    // The mirror image is drawn ahead of each frame by `reflect` below, not from inside it.
    const own = reflector.onBeforeRender as unknown as DrawMirror
    drawMirror = (renderer, scene, camera) => own.call(r, renderer, scene, camera)
    reflector.onBeforeRender = () => {}
  }
  const group = new THREE.Group()
  group.add(reflector ?? plain)
  const materials = [plainMaterial, ...(reflector ? [reflector.material as THREE.ShaderMaterial] : [])]

  return {
    group,
    /** Every floor material in play: both get the mood each frame. */
    uniforms: materials.map((m) => m.uniforms as typeof uniforms),
    resize: (w: number, h: number) => {
      materials.forEach((m) => (m.uniforms as typeof uniforms).uTexel.value.set(1 / w, 1 / h))
      reflector?.getRenderTarget().setSize(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)))
    },
    /**
     * Draws this frame's mirror image. Call it before the frame, not from inside it: drawn
     * from inside the frame (three.js's way), the mirror gets light state of its own, and every
     * lit material in view then switches shader programs twice per frame, which costs more
     * than the mirror's own drawing.
     */
    reflect: (renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) => {
      if (drawMirror && reflector?.parent) drawMirror(renderer, scene, camera)
    },
    /** Drop the mirror pass (used when frames run slow). */
    dropReflections: () => {
      if (!reflector || !reflector.parent) return false
      group.remove(reflector)
      group.add(plain)
      return true
    },
  }
}

/** A transparent sheet over the floor that shows only the cast shadows (shadow-capable tiers). */
export function buildShadowCatcher(kit: Kit) {
  const material = kit.track(new THREE.ShadowMaterial({ color: '#0b1018', opacity: 0.34, depthWrite: false }))
  const mesh = new THREE.Mesh(kit.track(new THREE.PlaneGeometry(SIZE, SIZE)), material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set(0, 0.006, CENTRE_Z)
  mesh.receiveShadow = true
  mesh.renderOrder = 1
  mesh.layers.set(1)
  return { mesh, material }
}

/**
 * Soft dark patches under everything that stands on the floor, so nothing floats even
 * where real shadows are off. The patches under the name fade in as it lands.
 */
export function buildGrounding(
  kit: Kit,
  patches: { x: number; z: number; w: number; d: number; strength: number; name?: boolean }[],
) {
  const geometry = kit.track(new THREE.PlaneGeometry(1, 1))
  geometry.rotateX(-Math.PI / 2)
  const strength = new Float32Array(patches.length)
  const isName = new Float32Array(patches.length)
  patches.forEach((p, i) => {
    strength[i] = p.strength
    isName[i] = p.name ? 1 : 0
  })
  geometry.setAttribute('aStrength', new THREE.InstancedBufferAttribute(strength, 1))
  geometry.setAttribute('aName', new THREE.InstancedBufferAttribute(isName, 1))
  const uniforms = { uFog: { value: 0.01 }, uLevel: { value: 1 }, uName: { value: 0 } }
  const material = kit.track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      uniforms,
      vertexShader: /* glsl */ `
        attribute float aStrength;
        attribute float aName;
        uniform float uName;
        varying vec2 vUv;
        varying float vStrength;
        varying float vDepth;
        void main() {
          vUv = uv;
          vStrength = aStrength * mix(1.0, uName, aName);
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vDepth = -mv.z;
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uFog;
        uniform float uLevel;
        varying vec2 vUv;
        varying float vStrength;
        varying float vDepth;
        void main() {
          vec2 p = abs(vUv - 0.5) * 2.0;
          float shade = (1.0 - smoothstep(0.2, 1.0, p.x)) * (1.0 - smoothstep(0.15, 1.0, p.y));
          float haze = exp(-uFog * uFog * vDepth * vDepth);
          gl_FragColor = vec4(vec3(0.02, 0.026, 0.036), shade * shade * vStrength * uLevel * haze);
        }
      `,
    }),
  )
  const mesh = new THREE.InstancedMesh(geometry, material, patches.length)
  const m = new THREE.Matrix4()
  const p = new THREE.Vector3()
  const q = new THREE.Quaternion()
  const s = new THREE.Vector3()
  patches.forEach((patch, i) =>
    mesh.setMatrixAt(i, m.compose(p.set(patch.x, 0.014, patch.z), q, s.set(patch.w, 1, patch.d))),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  mesh.layers.set(1)
  return {
    mesh,
    update: (fog: number, night: number, name: number) => {
      uniforms.uFog.value = fog
      uniforms.uLevel.value = 1 - night * 0.45
      uniforms.uName.value = name
    },
  }
}
