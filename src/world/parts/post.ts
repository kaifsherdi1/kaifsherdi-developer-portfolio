import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js'
import type { Quality } from './kit'

/** A last pass over the finished image: a light grade, a soft vignette and a little film grain. */
const FinishShader = {
  name: 'Finish',
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.03 },
    uResolution: { value: new THREE.Vector2(1, 1) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform vec2 uResolution;
    varying vec2 vUv;
    float hash(vec2 p) {
      vec3 q = fract(vec3(p.xyx) * 0.1031);
      q += dot(q, q.yzx + 33.33);
      return fract((q.x + q.y) * q.z);
    }
    void main() {
      vec3 c = texture2D(tDiffuse, vUv).rgb;
      float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
      // Cool shadows, warm highlights, and a gentle S-curve.
      c += mix(vec3(-0.008, 0.0, 0.014), vec3(0.012, 0.004, -0.01), smoothstep(0.1, 0.9, luma));
      c = mix(c, c * c * (3.0 - 2.0 * c), 0.16);
      vec2 d = vUv - 0.5;
      c *= 1.0 - dot(d, d) * 0.5;
      float n = hash(vUv * uResolution + fract(uTime) * 613.0) - 0.5;
      c += n * uGrain * smoothstep(0.02, 0.4, luma) * (1.0 - smoothstep(0.75, 1.0, luma) * 0.6);
      gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
    }
  `,
}

export function createComposer(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  quality: Quality,
) {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2())
  const target = new THREE.WebGLRenderTarget(size.x, size.y, {
    type: THREE.HalfFloatType,
    samples: quality.msaa,
  })
  const composer = new EffectComposer(renderer, target)
  composer.addPass(new RenderPass(scene, camera))
  let bloom: UnrealBloomPass | null = null
  if (quality.bloom) {
    // Half resolution is plenty for a glow and keeps it cheap.
    bloom = new UnrealBloomPass(new THREE.Vector2(size.x / 2, size.y / 2), 0.42, 0.42, 1.05)
    composer.addPass(bloom)
  }
  composer.addPass(new OutputPass())
  const finish = new ShaderPass(FinishShader)
  composer.addPass(finish)
  return {
    composer,
    /** The buffer the scene is drawn into: shaders must be compiled for it, not the canvas. */
    target,
    setSize: (width: number, height: number, pixelRatio: number) => {
      composer.setPixelRatio(pixelRatio)
      composer.setSize(width, height)
      finish.uniforms.uResolution.value.set(width * pixelRatio, height * pixelRatio)
    },
    render: (time: number, delta: number) => {
      finish.uniforms.uTime.value = time
      composer.render(delta)
    },
    dispose: () => {
      composer.dispose()
      bloom?.dispose()
      target.dispose()
    },
  }
}
