import * as THREE from 'three'
import type { Kit } from './kit'

/**
 * The sky dome: a horizon-to-zenith gradient under a moving deck of cloud, lit from the sun's side.
 * It follows the camera, so it never comes closer.
 */
export function buildSky(kit: Kit) {
  const uniforms = {
    uSky: { value: new THREE.Color('#a9b4bd') },
    uNight: { value: 0 },
    uTime: { value: 0 },
    uCover: { value: 0.8 },
    uSunDir: { value: new THREE.Vector3(0.6, 0.5, -0.4).normalize() },
    uSunTint: { value: new THREE.Color('#ffffff') },
    uLit: { value: new THREE.Color('#8f9ba6') },
    uShade: { value: new THREE.Color('#414b56') },
  }
  const material = kit.track(
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms,
      defines: { OCTAVES: kit.quality.octaves },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = position;
          // Pinned to the far plane: drawn behind everything, after everything.
          gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSky;
        uniform float uNight;
        uniform float uTime;
        uniform float uCover;
        uniform vec3 uSunDir;
        uniform vec3 uSunTint;
        uniform vec3 uLit;
        uniform vec3 uShade;
        varying vec3 vDir;

        float hash(vec2 p) {
          p = fract(p * vec2(234.34, 435.345));
          p += dot(p, p + 34.23);
          return fract(p.x * p.y);
        }
        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          float a = hash(i);
          float b = hash(i + vec2(1.0, 0.0));
          float c = hash(i + vec2(0.0, 1.0));
          float d = hash(i + vec2(1.0, 1.0));
          return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
        }
        // Fractal noise with a little ridging, which reads as billows rather than blur.
        float fbm(vec2 p) {
          float total = 0.0;
          float amp = 0.5;
          mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
          for (int i = 0; i < OCTAVES; i++) {
            float n = noise(p);
            total += amp * mix(n, 1.0 - abs(n * 2.0 - 1.0), 0.35);
            p = rot * p * 2.03 + 17.1;
            amp *= 0.5;
          }
          return total;
        }
        float deck(vec2 p) {
          float edge = mix(0.64, 0.24, uCover);
          return smoothstep(edge, edge + 0.2, fbm(p));
        }

        void main() {
          vec3 dir = normalize(vDir);
          float up = max(dir.y, 0.0);
          float day = 1.0 - uNight;

          // Gradient: haze at the horizon, deeper and cooler overhead.
          float h = smoothstep(0.0, 0.7, dir.y);
          vec3 sky = uSky * mix(vec3(1.0), vec3(0.8, 0.85, 0.93) * mix(1.0, 0.72, uCover), h * day);
          sky += vec3(0.01, 0.014, 0.028) * h * uNight;
          // A brighter band low down, where the light gets under a heavy sky.
          sky += uSky * 0.38 * uCover * uCover * day * exp(-up * 10.0);

          float sunward = max(dot(dir, uSunDir), 0.0);
          sky += uSunTint * (pow(sunward, 7.0) * 0.15 + pow(sunward, 48.0) * 0.28);

          // The cloud deck, a flat layer seen in perspective, drifting with the wind.
          vec2 wind = vec2(uTime * 0.012, uTime * 0.005);
          vec2 p = dir.xz / (up + 0.15) * 1.1 + wind;
          p += (vec2(noise(p * 0.7 + 2.3), noise(p * 0.7 + 8.1)) - 0.5) * 0.8;
          float d = deck(p);
          // Lit where the cloud thins towards the sun.
          float toward = deck(p + normalize(uSunDir.xz + 0.0001) * 0.18);
          float light = clamp(0.45 + (d - toward) * 1.7, 0.0, 1.0);
          light *= mix(1.0, 0.55, smoothstep(0.5, 1.0, d));
          vec3 cloud = mix(uShade, uLit, light);
          cloud += uSunTint * pow(sunward, 5.0) * 0.28 * (1.0 - d * 0.7);

          float amount = d * smoothstep(0.03, 0.24, dir.y) * 0.95;
          gl_FragColor = vec4(mix(sky, cloud, amount), 1.0);
        }
      `,
    }),
  )
  const geometry = kit.track(new THREE.SphereGeometry(380, 32, 16))
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false
  // Drawn after the solid scene: at the far plane, the depth test then skips every hidden pixel.
  mesh.renderOrder = 10
  return { mesh, uniforms }
}

/** Stars for the night end of the walk; they fade in with the dark. */
export function buildStars(kit: Kit, count: number) {
  const positions = new Float32Array(count * 3)
  const seeds = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    // Upper hemisphere, thinning towards the horizon.
    const y = Math.pow(Math.random(), 0.7) * 0.95 + 0.05
    const a = Math.random() * Math.PI * 2
    const r = Math.sqrt(1 - y * y)
    positions.set([Math.cos(a) * r * 340, y * 340, Math.sin(a) * r * 340], i * 3)
    seeds[i] = Math.random()
  }
  const geometry = kit.track(new THREE.BufferGeometry())
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
  const uniforms = { uNight: { value: 0 }, uTime: { value: 0 }, uPixel: { value: 1 } }
  const material = kit.track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms,
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform float uPixel;
        varying float vLight;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = (projectionMatrix * mv).xyww;
          float twinkle = 0.65 + 0.35 * sin(uTime * (0.6 + aSeed * 1.8) + aSeed * 40.0);
          vLight = (0.35 + aSeed * aSeed * 0.9) * twinkle;
          gl_PointSize = (1.0 + aSeed * aSeed * 1.8) * uPixel;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uNight;
        varying float vLight;
        void main() {
          vec2 c = gl_PointCoord - 0.5;
          float a = smoothstep(0.5, 0.0, length(c)) * vLight * uNight;
          gl_FragColor = vec4(vec3(0.92, 0.95, 1.0) * a, a);
        }
      `,
    }),
  )
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  points.renderOrder = -9
  return { points, uniforms }
}
