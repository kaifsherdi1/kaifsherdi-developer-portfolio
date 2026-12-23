import * as THREE from 'three'

/**
 * The light along the walk, keyed by the camera's z: an overcast plaza, a bright hall,
 * sunset over the middle, then night with the arches glowing for the last stretch.
 */
export type Mood = {
  z: number
  sky: string
  fog: number
  env: number
  sun: number
  sunColor: string
  elevation: number
  /** How strongly the neon on the arches glows. */
  glow: number
  night: number
  cloud: number
  lit: string
  shade: string
  floor: string
}

export const MOODS: Mood[] = [
  {
    z: 80,
    sky: '#a9b4bd',
    fog: 0.0024,
    env: 0.42,
    sun: 1.15,
    sunColor: '#e2ebf2',
    elevation: 28,
    glow: 0.5,
    night: 0,
    cloud: 0.86,
    lit: '#7e8b97',
    shade: '#353f4a',
    floor: '#8e98a2',
  },
  {
    z: 14,
    sky: '#b3bdc6',
    fog: 0.0068,
    env: 0.46,
    sun: 1.4,
    sunColor: '#e9eef2',
    elevation: 32,
    glow: 0.4,
    night: 0,
    cloud: 0.82,
    lit: '#8f9ba6',
    shade: '#414b56',
    floor: '#a3abb4',
  },
  {
    z: -8,
    sky: '#dde1e8',
    fog: 0.0105,
    env: 0.56,
    sun: 2.5,
    sunColor: '#fff3e2',
    elevation: 40,
    glow: 0.05,
    night: 0,
    cloud: 0.52,
    lit: '#ffffff',
    shade: '#a4adba',
    floor: '#d3d6da',
  },
  {
    z: -30,
    sky: '#dedcdc',
    fog: 0.0115,
    env: 0.54,
    sun: 2.4,
    sunColor: '#ffe9c8',
    elevation: 32,
    glow: 0.1,
    night: 0,
    cloud: 0.44,
    lit: '#fff7ea',
    shade: '#aeadb5',
    floor: '#d2cfcc',
  },
  {
    z: -41,
    sky: '#e3c4a6',
    fog: 0.0135,
    env: 0.4,
    sun: 2.1,
    sunColor: '#ff9c55',
    elevation: 13,
    glow: 0.4,
    night: 0.25,
    cloud: 0.5,
    lit: '#ffd3a0',
    shade: '#a17f88',
    floor: '#bfa996',
  },
  {
    z: -50,
    sky: '#4c5169',
    fog: 0.017,
    env: 0.24,
    sun: 0.3,
    sunColor: '#ff8448',
    elevation: 5,
    glow: 0.8,
    night: 0.72,
    cloud: 0.5,
    lit: '#d98a72',
    shade: '#35384f',
    floor: '#3f4250',
  },
  {
    z: -58,
    sky: '#12141b',
    fog: 0.019,
    env: 0.14,
    sun: 0,
    sunColor: '#ff8448',
    elevation: 5,
    glow: 1,
    night: 1,
    cloud: 0.42,
    lit: '#262b3a',
    shade: '#0c0e14',
    floor: '#14161c',
  },
  {
    z: -160,
    sky: '#0b0c11',
    fog: 0.018,
    env: 0.12,
    sun: 0,
    sunColor: '#ff8448',
    elevation: 5,
    glow: 1.1,
    night: 1,
    cloud: 0.4,
    lit: '#1c2130',
    shade: '#07080c',
    floor: '#0f1116',
  },
  {
    z: -176,
    sky: '#07080c',
    fog: 0.008,
    env: 0.1,
    sun: 0,
    sunColor: '#ff8448',
    elevation: 5,
    glow: 1.4,
    night: 1,
    cloud: 0.36,
    lit: '#191e2d',
    shade: '#040507',
    floor: '#0b0c11',
  },
]

export type MoodNow = {
  sky: THREE.Color
  sunColor: THREE.Color
  lit: THREE.Color
  shade: THREE.Color
  floor: THREE.Color
  fog: number
  env: number
  sun: number
  elevation: number
  glow: number
  night: number
  cloud: number
}

const a = new THREE.Color()
const b = new THREE.Color()
const lerp = THREE.MathUtils.lerp

export function createMood(): MoodNow {
  return {
    sky: new THREE.Color(),
    sunColor: new THREE.Color(),
    lit: new THREE.Color(),
    shade: new THREE.Color(),
    floor: new THREE.Color(),
    fog: 0,
    env: 0,
    sun: 0,
    elevation: 0,
    glow: 0,
    night: 0,
    cloud: 0,
  }
}

/** Blend the two stops either side of `z` into `out`. */
export function moodAt(z: number, out: MoodNow) {
  let from = MOODS[0]
  let to = MOODS[MOODS.length - 1]
  if (z >= MOODS[0].z) to = from
  else if (z <= to.z) from = to
  else {
    for (let i = 0; i < MOODS.length - 1; i++) {
      if (z <= MOODS[i].z && z >= MOODS[i + 1].z) {
        from = MOODS[i]
        to = MOODS[i + 1]
        break
      }
    }
  }
  const t = from === to ? 0 : THREE.MathUtils.clamp((from.z - z) / (from.z - to.z), 0, 1)
  const color = (target: THREE.Color, x: string, y: string) => target.copy(a.set(x)).lerp(b.set(y), t)
  color(out.sky, from.sky, to.sky)
  color(out.sunColor, from.sunColor, to.sunColor)
  color(out.lit, from.lit, to.lit)
  color(out.shade, from.shade, to.shade)
  color(out.floor, from.floor, to.floor)
  out.fog = lerp(from.fog, to.fog, t)
  out.env = lerp(from.env, to.env, t)
  out.sun = lerp(from.sun, to.sun, t)
  out.elevation = lerp(from.elevation, to.elevation, t)
  out.glow = lerp(from.glow, to.glow, t)
  out.night = lerp(from.night, to.night, t)
  out.cloud = lerp(from.cloud, to.cloud, t)
  return out
}
