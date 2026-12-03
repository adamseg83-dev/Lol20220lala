import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { CopyShader } from 'three/examples/jsm/shaders/CopyShader.js';

const SmoothMotionBlurShader = {
  uniforms: {
    tNew: { value: null as THREE.Texture | null },
    tOld: { value: null as THREE.Texture | null },
    damp: { value: 0.65 },
    texelSize: { value: new THREE.Vector2(1 / 1280, 1 / 720) },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tNew;
    uniform sampler2D tOld;
    uniform float damp;
    uniform vec2 texelSize;
    varying vec2 vUv;

    void main() {
      vec4 cur = texture2D(tNew, vUv);
      vec4 prev = texture2D(tOld, vUv);

      // 5-tap sub-pixel softening on history buffer eliminates choppy frame stepping
      vec4 prevSmooth =
        prev * 0.40 +
        texture2D(tOld, vUv + vec2(texelSize.x, 0.0)) * 0.15 +
        texture2D(tOld, vUv - vec2(texelSize.x, 0.0)) * 0.15 +
        texture2D(tOld, vUv + vec2(0.0, texelSize.y)) * 0.15 +
        texture2D(tOld, vUv - vec2(0.0, texelSize.y)) * 0.15;

      // Blend proportionally to temporal frame change so static outlines remain crisp
      // while fast movement produces smooth, streak-like blur
      float diff = length(cur.rgb - prev.rgb) + abs(cur.a - prev.a) * 0.5;
      float motionFactor = smoothstep(0.012, 0.22, diff);
      float blendW = clamp(damp * mix(0.25, 0.94, motionFactor), 0.0, 0.92);

      gl_FragColor = mix(cur, prevSmooth, blendW);
    }
  `,
};

/**
 * Zero-lag Linear-filtered HDR Temporal Motion Blur Pass.
 * Replaces Three.js AfterimagePass (which used NearestFilter + max() breaking dark outlines).
 */
export class SmoothMotionBlurPass extends Pass {
  uniforms: {
    tNew: { value: THREE.Texture | null };
    tOld: { value: THREE.Texture | null };
    damp: { value: number };
    texelSize: { value: THREE.Vector2 };
  };
  private compMaterial: THREE.ShaderMaterial;
  private copyMaterial: THREE.ShaderMaterial;
  private compQuad: FullScreenQuad;
  private copyQuad: FullScreenQuad;
  private textureComp: THREE.WebGLRenderTarget;
  private textureOld: THREE.WebGLRenderTarget;
  private needsSeed = true;

  constructor(width: number, height: number, damp = 0.65) {
    super();
    const w = Math.max(2, Math.floor(width));
    const h = Math.max(2, Math.floor(height));

    this.uniforms = {
      tNew: { value: null },
      tOld: { value: null },
      damp: { value: damp },
      texelSize: { value: new THREE.Vector2(1 / w, 1 / h) },
    };

    this.compMaterial = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      vertexShader: SmoothMotionBlurShader.vertexShader,
      fragmentShader: SmoothMotionBlurShader.fragmentShader,
      blending: THREE.NoBlending,
      depthTest: false,
      depthWrite: false,
    });

    this.copyMaterial = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.clone(CopyShader.uniforms),
      vertexShader: CopyShader.vertexShader,
      fragmentShader: CopyShader.fragmentShader,
      blending: THREE.NoBlending,
      depthTest: false,
      depthWrite: false,
    });

    const rtOpts: THREE.RenderTargetOptions = {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      type: THREE.HalfFloatType,
      depthBuffer: false,
      stencilBuffer: false,
    };

    this.textureComp = new THREE.WebGLRenderTarget(w, h, rtOpts);
    this.textureOld = new THREE.WebGLRenderTarget(w, h, rtOpts);
    this.compQuad = new FullScreenQuad(this.compMaterial);
    this.copyQuad = new FullScreenQuad(this.copyMaterial);
  }

  get damp(): number {
    return this.uniforms.damp.value;
  }

  set damp(val: number) {
    this.uniforms.damp.value = val;
  }

  reset() {
    this.needsSeed = true;
  }

  override render(
    renderer: THREE.WebGLRenderer,
    writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget
  ) {
    const oldAutoClear = renderer.autoClear;
    renderer.autoClear = false;

    if (this.needsSeed) {
      this.copyMaterial.uniforms.tDiffuse.value = readBuffer.texture;
      renderer.setRenderTarget(this.textureOld);
      renderer.clear();
      this.copyQuad.render(renderer);
      this.needsSeed = false;

      if (this.renderToScreen) {
        renderer.setRenderTarget(null);
        this.copyQuad.render(renderer);
      } else {
        renderer.setRenderTarget(writeBuffer);
        if (this.clear) renderer.clear();
        this.copyQuad.render(renderer);
      }
      renderer.autoClear = oldAutoClear;
      return;
    }

    this.uniforms.tOld.value = this.textureOld.texture;
    this.uniforms.tNew.value = readBuffer.texture;

    renderer.setRenderTarget(this.textureComp);
    renderer.clear();
    this.compQuad.render(renderer);

    this.copyMaterial.uniforms.tDiffuse.value = this.textureComp.texture;
    if (this.renderToScreen) {
      renderer.setRenderTarget(null);
      this.copyQuad.render(renderer);
    } else {
      renderer.setRenderTarget(writeBuffer);
      if (this.clear) renderer.clear();
      this.copyQuad.render(renderer);
    }

    // Ping-pong history buffers cleanly
    const tmp = this.textureOld;
    this.textureOld = this.textureComp;
    this.textureComp = tmp;
    renderer.autoClear = oldAutoClear;
  }

  override setSize(width: number, height: number) {
    const w = Math.max(2, Math.floor(width));
    const h = Math.max(2, Math.floor(height));
    this.textureComp.setSize(w, h);
    this.textureOld.setSize(w, h);
    this.uniforms.texelSize.value.set(1 / w, 1 / h);
    this.needsSeed = true;
  }

  override dispose() {
    this.textureComp.dispose();
    this.textureOld.dispose();
    this.compMaterial.dispose();
    this.copyMaterial.dispose();
    this.compQuad.dispose();
    this.copyQuad.dispose();
  }
}
