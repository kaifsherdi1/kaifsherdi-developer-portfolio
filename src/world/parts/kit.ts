import * as THREE from 'three'

export type Quality = {
  tier: 'high' | 'mobile' | 'lite'
  dpr: number
  /** Shadow map size; 0 turns shadows off. */
  shadows: number
  reflections: boolean
  /** Reflection texture size relative to the drawing buffer. */
  reflectionScale: number
  bloom: boolean
  msaa: number
  motes: number
  stars: number
  octaves: number
  /** Resolution of the banner faces relative to their 640 × 1440 layout. */
  textureScale: number
}

export function pickQuality(): Quality {
  const nav = navigator as Navigator & { deviceMemory?: number }
  const memory = nav.deviceMemory ?? 8
  const cores = nav.hardwareConcurrency ?? 8
  const coarse = window.matchMedia('(pointer: coarse)').matches
  const small = Math.min(window.screen.width, window.screen.height) < 820
  const dpr = window.devicePixelRatio || 1
  if (memory <= 2 || cores <= 2) {
    return {
      tier: 'lite',
      dpr: 1,
      shadows: 0,
      reflections: false,
      reflectionScale: 0,
      bloom: false,
      msaa: 0,
      motes: 160,
      stars: 500,
      octaves: 4,
      textureScale: 0.4,
    }
  }
  if (coarse || small) {
    return {
      tier: 'mobile',
      dpr: Math.min(dpr, 1.5),
      shadows: 0,
      reflections: true,
      reflectionScale: 0.35,
      bloom: true,
      msaa: 0,
      motes: 260,
      stars: 800,
      octaves: 5,
      textureScale: 0.55,
    }
  }
  return {
    tier: 'high',
    dpr: Math.min(dpr, 1.75),
    shadows: 2048,
    reflections: true,
    reflectionScale: 0.5,
    bloom: true,
    msaa: 4,
    motes: 520,
    stars: 1400,
    octaves: 6,
    textureScale: 0.85,
  }
}

export const WARM = '#ffc98a'

/** Shared materials and geometry, plus a list of everything to dispose of at the end. */
export function createKit(quality: Quality) {
  const disposables: { dispose: () => void }[] = []
  const track = <T extends { dispose: () => void }>(thing: T) => {
    disposables.push(thing)
    return thing
  }
  const warm = new THREE.Color(WARM)
  return {
    quality,
    track,
    disposables,
    warm,
    /** The pale glazed finish of the arches. */
    ceramic: track(new THREE.MeshStandardMaterial({ color: '#e7e5df', roughness: 0.36, metalness: 0 })),
    /** Dark slats, fins and posts. */
    graphite: track(new THREE.MeshStandardMaterial({ color: '#1b1e25', roughness: 0.55, metalness: 0.3 })),
    /** Tall glossy near-black slabs that wall the hall. */
    fin: track(new THREE.MeshStandardMaterial({ color: '#0d1016', roughness: 0.3, metalness: 0.55 })),
    /** The name: a deep blue-black that holds its shape against the sky. */
    letters: track(new THREE.MeshStandardMaterial({ color: '#121419', roughness: 0.62, metalness: 0.25 })),
    /** The lit neon line on each arch; values above 1 feed the bloom. */
    strip: track(new THREE.MeshBasicMaterial({ color: warm.clone().multiplyScalar(2), side: THREE.DoubleSide })),
    glow: track(glowShell(warm)),
    box: track(new THREE.BoxGeometry(1, 1, 1)),
  }
}

export type Kit = ReturnType<typeof createKit>

// Defined here rather than imported so the kit has no circular dependency on the arch module.
function glowShell(color: THREE.Color) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: color },
      uStrength: { value: 0.6 },
      uFog: { value: 0.01 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        vUv = uv;
        vec4 world = vec4(position, 1.0);
        #ifdef USE_INSTANCING
          world = instanceMatrix * world;
        #endif
        vec4 mv = modelViewMatrix * world;
        vDepth = -mv.z;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uStrength;
      uniform float uFog;
      varying vec2 vUv;
      varying float vDepth;
      void main() {
        float d = abs(vUv.y - 0.5) * 2.0;
        // A tight bright line with a wide soft falloff around it.
        float light = exp(-d * d * 110.0) * 0.8 + exp(-d * d * 16.0) * 0.16;
        // Ends fade so the strip seems to grow out of the floor.
        light *= smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x);
        light *= uStrength * exp(-uFog * uFog * vDepth * vDepth);
        gl_FragColor = vec4(uColor * light, light);
      }
    `,
  })
}
