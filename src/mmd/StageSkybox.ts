import * as THREE from 'three';
import { SkyboxPreset } from '../types';

interface SkyboxPalette {
  zenith: THREE.Color;
  mid: THREE.Color;
  horizon: THREE.Color;
  glow: THREE.Color;
  starIntensity: number;
  nebulaStrength: number;
  horizonGrid: number;
}

const SKYBOX_PALETTES: Record<Exclude<SkyboxPreset, 'auto' | 'off'>, SkyboxPalette> = {
  cosmic_nebula: {
    zenith: new THREE.Color(0x050312),
    mid: new THREE.Color(0x160b38),
    horizon: new THREE.Color(0x2d1763),
    glow: new THREE.Color(0x9d4edd),
    starIntensity: 1.15,
    nebulaStrength: 0.85,
    horizonGrid: 0.0,
  },
  tokyo_midnight: {
    zenith: new THREE.Color(0x030712),
    mid: new THREE.Color(0x0b152b),
    horizon: new THREE.Color(0x1e293b),
    glow: new THREE.Color(0x38bdf8),
    starIntensity: 0.85,
    nebulaStrength: 0.25,
    horizonGrid: 0.35,
  },
  sakura_twilight: {
    zenith: new THREE.Color(0x1a0b1e),
    mid: new THREE.Color(0x471a3f),
    horizon: new THREE.Color(0xa63a68),
    glow: new THREE.Color(0xff9ebb),
    starIntensity: 0.55,
    nebulaStrength: 0.45,
    horizonGrid: 0.0,
  },
  cyber_horizon: {
    zenith: new THREE.Color(0x020814),
    mid: new THREE.Color(0x052038),
    horizon: new THREE.Color(0x084c6e),
    glow: new THREE.Color(0x00f5ff),
    starIntensity: 0.6,
    nebulaStrength: 0.3,
    horizonGrid: 0.85,
  },
  golden_sunset: {
    zenith: new THREE.Color(0x1d102b),
    mid: new THREE.Color(0x7a2846),
    horizon: new THREE.Color(0xff7e33),
    glow: new THREE.Color(0xffd166),
    starIntensity: 0.25,
    nebulaStrength: 0.4,
    horizonGrid: 0.0,
  },
  aurora_borealis: {
    zenith: new THREE.Color(0x040b18),
    mid: new THREE.Color(0x072638),
    horizon: new THREE.Color(0x0c4a4e),
    glow: new THREE.Color(0x34d399),
    starIntensity: 1.0,
    nebulaStrength: 0.95,
    horizonGrid: 0.0,
  },
  crimson_eclipse: {
    zenith: new THREE.Color(0x080308),
    mid: new THREE.Color(0x280812),
    horizon: new THREE.Color(0x6b1120),
    glow: new THREE.Color(0xef4444),
    starIntensity: 0.7,
    nebulaStrength: 0.6,
    horizonGrid: 0.0,
  },
  pastel_dream: {
    zenith: new THREE.Color(0x2b2459),
    mid: new THREE.Color(0x5e498e),
    horizon: new THREE.Color(0xf0a6ca),
    glow: new THREE.Color(0x9bf6ff),
    starIntensity: 0.45,
    nebulaStrength: 0.55,
    horizonGrid: 0.0,
  },
  emerald_mist: {
    zenith: new THREE.Color(0x051411),
    mid: new THREE.Color(0x0b2e25),
    horizon: new THREE.Color(0x155240),
    glow: new THREE.Color(0x4ade80),
    starIntensity: 0.65,
    nebulaStrength: 0.65,
    horizonGrid: 0.0,
  },
};

export function resolveAutoSkyboxForStage(stageId: string | null | undefined): Exclude<SkyboxPreset, 'auto' | 'off'> {
  if (!stageId) return 'tokyo_midnight';
  if (/sakura|matsuri|autumn|cherry|butterfly|flower/.test(stageId)) return 'sakura_twilight';
  if (/sunset|beach|desert|egypt|pirate|golden/.test(stageId)) return 'golden_sunset';
  if (/arctic|aurora|winter|ocean|aquarium/.test(stageId)) return 'aurora_borealis';
  if (/gothic|volcano|fire|viking|clocktower/.test(stageId)) return 'crimson_eclipse';
  if (/candy|pastel|angelic/.test(stageId)) return 'pastel_dream';
  if (/bamboo|fairy|emerald|botanical/.test(stageId)) return 'emerald_mist';
  if (/galaxy|space|prism|pyramid|library/.test(stageId)) return 'cosmic_nebula';
  if (/cyber|holo|mecha|retro|circuit|mirror|lightning/.test(stageId)) return 'cyber_horizon';
  return 'tokyo_midnight';
}

export class StageSkybox {
  readonly mesh: THREE.Mesh;
  private material: THREE.ShaderMaterial;

  constructor() {
    const geo = new THREE.SphereGeometry(140, 24, 16);
    const p = SKYBOX_PALETTES.tokyo_midnight;

    this.material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      depthTest: true,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uBrightness: { value: 1.0 },
        uZenith: { value: p.zenith.clone() },
        uMid: { value: p.mid.clone() },
        uHorizon: { value: p.horizon.clone() },
        uGlow: { value: p.glow.clone() },
        uStarIntensity: { value: p.starIntensity },
        uNebulaStrength: { value: p.nebulaStrength },
        uHorizonGrid: { value: p.horizonGrid },
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldDir;
        void main() {
          vWorldDir = normalize(position);
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uBrightness;
        uniform vec3 uZenith;
        uniform vec3 uMid;
        uniform vec3 uHorizon;
        uniform vec3 uGlow;
        uniform float uStarIntensity;
        uniform float uNebulaStrength;
        uniform float uHorizonGrid;
        varying vec3 vWorldDir;

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        void main() {
          vec3 dir = normalize(vWorldDir);
          float h = clamp(dir.y, -0.35, 1.0);
          float t1 = smoothstep(-0.08, 0.28, h);
          float t2 = smoothstep(0.22, 0.92, h);

          vec3 col = mix(uHorizon, uMid, t1);
          col = mix(col, uZenith, t2);

          // Soft atmospheric horizon halo
          float horizonBand = exp(-abs(h - 0.02) * 8.5);
          col += uGlow * (horizonBand * 0.38);

          // Procedural wispy nebula / aurora bands (0 texture memory)
          float az = atan(dir.z, dir.x);
          float wave1 = sin(az * 3.0 + uTime * 0.18 + dir.y * 4.5);
          float wave2 = cos(az * 5.0 - uTime * 0.12 + dir.y * 7.0);
          float nebula = smoothstep(0.05, 0.9, (wave1 * 0.5 + wave2 * 0.5) * 0.5 + 0.5);
          float skyMask = smoothstep(-0.02, 0.45, h) * (1.0 - smoothstep(0.65, 0.98, h));
          col += uGlow * (nebula * skyMask * 0.24 * uNebulaStrength);

          // Optional synth/cyber horizon ring lines
          if (uHorizonGrid > 0.01) {
            float ring = smoothstep(0.92, 0.99, sin(dir.y * 55.0));
            float azLine = smoothstep(0.96, 0.995, sin(az * 24.0));
            float gridMask = smoothstep(0.18, -0.05, abs(dir.y - 0.03));
            col += uGlow * ((ring + azLine) * gridMask * 0.25 * uHorizonGrid);
          }

          // Twinkling procedural starfield in upper hemisphere
          if (uStarIntensity > 0.01 && h > 0.02) {
            vec2 starUv = dir.xz / (dir.y + 0.45) * 34.0;
            vec2 cell = floor(starUv);
            vec2 f = fract(starUv) - 0.5;
            float rnd = hash21(cell);
            if (rnd > 0.925) {
              float d = length(f);
              float twinkle = 0.65 + 0.35 * sin(uTime * 2.4 + rnd * 40.0);
              float star = smoothstep(0.24, 0.02, d) * twinkle * smoothstep(0.02, 0.25, h);
              col += mix(vec3(1.0), uGlow, 0.35) * (star * uStarIntensity * 1.15);
            }
          }

          gl_FragColor = vec4(col * uBrightness, 1.0);
        }
      `,
    });

    this.mesh = new THREE.Mesh(geo, this.material);
    this.mesh.name = 'StageSkybox';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -1000;
    this.mesh.layers.set(1);
  }

  configure(preset: SkyboxPreset, activeStageId: string | null | undefined, brightness: number, rotationDeg: number) {
    if (preset === 'off') {
      this.mesh.visible = false;
      return;
    }
    this.mesh.visible = true;
    const resolved = preset === 'auto' ? resolveAutoSkyboxForStage(activeStageId) : preset;
    const p = SKYBOX_PALETTES[resolved];
    this.material.uniforms.uZenith.value.copy(p.zenith);
    this.material.uniforms.uMid.value.copy(p.mid);
    this.material.uniforms.uHorizon.value.copy(p.horizon);
    this.material.uniforms.uGlow.value.copy(p.glow);
    this.material.uniforms.uStarIntensity.value = p.starIntensity;
    this.material.uniforms.uNebulaStrength.value = p.nebulaStrength;
    this.material.uniforms.uHorizonGrid.value = p.horizonGrid;
    this.material.uniforms.uBrightness.value = THREE.MathUtils.clamp(brightness, 0.1, 2.5);
    this.mesh.rotation.y = (rotationDeg * Math.PI) / 180;
  }

  update(timeSec: number, cameraPos: THREE.Vector3) {
    if (!this.mesh.visible) return;
    this.material.uniforms.uTime.value = timeSec;
    this.mesh.position.copy(cameraPos);
  }

  dispose() {
    this.mesh.geometry.dispose();
    this.material.dispose();
  }
}
