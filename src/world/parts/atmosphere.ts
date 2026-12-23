import * as THREE from 'three'
import type { Kit } from './kit'

/** Dust in the air around the walker: dark specks by day, warm sparks by night. */
export function buildMotes(kit: Kit, count: number) {
  const box = new THREE.Vector3(36, 12, 44)
  const positions = new Float32Array(count * 3)
  const seeds = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    positions.set([Math.random() * box.x, Math.random() * box.y, Math.random() * box.z], i * 3)
    seeds[i] = Math.random()
  }
  const geometry = kit.track(new THREE.BufferGeometry())
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1))
  const uniforms = {
    uTime: { value: 0 },
    uCamera: { value: new THREE.Vector3() },
    uBox: { value: box },
    uColor: { value: new THREE.Color('#17191d') },
    uOpacity: { value: 0.3 },
    uPixel: { value: 1 },
  }
  const material = kit.track(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms,
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform vec3 uCamera;
        uniform vec3 uBox;
        uniform float uPixel;
        varying float vFade;
        void main() {
          // Drift, then wrap inside a box that travels with the camera, so the air never runs out.
          vec3 drift = vec3(sin(uTime * 0.13 + aSeed * 31.0) * 0.6, uTime * (0.04 + aSeed * 0.05), -uTime * 0.18);
          vec3 p = mod(position + drift - uCamera + uBox * 0.5, uBox) - uBox * 0.5 + uCamera;
          p.y = mod(position.y + drift.y, uBox.y);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          float depth = -mv.z;
          // Fade near the box edges and very close to the lens.
          vec3 rel = abs(p - uCamera) / (uBox * 0.5);
          vFade = (1.0 - smoothstep(0.7, 1.0, max(rel.x, rel.z))) * smoothstep(0.6, 2.4, depth);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = (0.8 + aSeed * 1.6) * uPixel * (20.0 / max(depth, 1.0));
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying float vFade;
        void main() {
          float a = smoothstep(0.5, 0.1, length(gl_PointCoord - 0.5)) * vFade * uOpacity;
          gl_FragColor = vec4(uColor, a);
        }
      `,
    }),
  )
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  points.layers.set(1)
  return { points, uniforms }
}

/** Distant blocks of a city on the horizon, there mostly as shapes in the haze. */
export function buildSkyline(kit: Kit) {
  // Unlit and just darker than the sky behind them: silhouettes in the haze, never solid blocks.
  const material = kit.track(new THREE.MeshBasicMaterial({ color: '#9aa3ad' }))
  const count = 56
  const mesh = new THREE.InstancedMesh(kit.box, material, count)
  const m = new THREE.Matrix4()
  const q = new THREE.Quaternion()
  const p = new THREE.Vector3()
  const s = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  let seed = 7
  const rand = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  for (let i = 0; i < count; i++) {
    // A ring around the plaza, kept clear of the line of the walk.
    let a = rand() * Math.PI * 2
    if (Math.abs(Math.sin(a)) > 0.92 && Math.cos(a) < 0.3) a += 0.6
    const r = 230 + rand() * 110
    const w = 12 + rand() * 30
    const h = 8 + rand() * rand() * 46
    q.setFromAxisAngle(up, rand() * Math.PI)
    m.compose(p.set(Math.cos(a) * r, h / 2, -40 + Math.sin(a) * r), q, s.set(w, h, 8 + rand() * 22))
    mesh.setMatrixAt(i, m)
  }
  mesh.frustumCulled = false
  return {
    mesh,
    update: (sky: THREE.Color, night: number) => {
      material.color.copy(sky).multiplyScalar(THREE.MathUtils.lerp(0.84, 0.55, night))
    },
  }
}

/** Short posts with lit caps, lining the approach to the gate and the last court. */
export function buildPosts(kit: Kit, spots: { x: number; z: number }[]) {
  const postGeometry = kit.track(new THREE.CylinderGeometry(0.06, 0.08, 0.9, 10))
  postGeometry.translate(0, 0.45, 0)
  const capGeometry = kit.track(new THREE.CylinderGeometry(0.07, 0.07, 0.12, 10))
  capGeometry.translate(0, 0.96, 0)
  const capMaterial = kit.track(new THREE.MeshBasicMaterial({ color: kit.warm.clone().multiplyScalar(3) }))
  const posts = new THREE.InstancedMesh(postGeometry, kit.graphite, spots.length)
  const caps = new THREE.InstancedMesh(capGeometry, capMaterial, spots.length)
  const m = new THREE.Matrix4()
  spots.forEach((s, i) => {
    m.makeTranslation(s.x, 0, s.z)
    posts.setMatrixAt(i, m)
    caps.setMatrixAt(i, m)
  })
  posts.castShadow = true
  const group = new THREE.Group()
  group.add(posts, caps)
  return { group, capMaterial }
}

/** A warm ring laid into the floor of the last court, in front of the great arch. */
export function buildRing(kit: Kit, z: number, radius: number) {
  const geometry = kit.track(
    new THREE.RingGeometry(radius - 0.06, radius + 0.06, 128, 1, Math.PI * 0.08, Math.PI * 0.84),
  )
  geometry.rotateX(-Math.PI / 2)
  const material = kit.track(
    new THREE.MeshBasicMaterial({ color: kit.warm.clone().multiplyScalar(2.2), transparent: true }),
  )
  const mesh = new THREE.Mesh(geometry, material)
  mesh.position.set(0, 0.016, z)
  mesh.rotation.y = Math.PI
  return { mesh, material }
}
