import * as THREE from 'three';
import {
  BodyProportions,
  LoadedMMDModel,
  ModelAnatomyBounds,
  ShaderId,
  ShaderParams,
  ShaderPresetInfo,
} from '../types';

export const SHADER_PRESETS: ShaderPresetInfo[] = [
  {
    id: 'simple_anime',
    name: 'Simple Anime',
    badge: 'Anime · Outlines',
    summary: 'Balanced idol anime shading, warm shadow terminator, hair ribbon & toggleable black ink outlines.',
    swatch: '#f472b6',
  },
  {
    id: 'metallic',
    name: 'Metallic',
    badge: 'PBR · Chrome',
    summary: 'GGX metallic reflections, Schlick Fresnel sheen & studio dome reflections.',
    swatch: '#facc15',
  },
];

export const DEFAULT_SHADER_PARAMS: ShaderParams = {
  saturation: 1.06,
  contrast: 1.08,
  lightAzimuth: 30,
  lightElevation: 42,
  keyLightTint: '#fff5ea',
  rimIntensity: 0.34,
  glossiness: 0.56,
  specularIntensity: 0.82,
  metallic: 0.0,
  animeWarmth: 0.78,
  animeHairSpec: 0.90,
  animeOutlineEnabled: true,
  animeOutlineWidth: 1.0,
};

export const DEFAULT_PER_SHADER_PARAMS: Record<ShaderId, ShaderParams> = {
  simple_anime: {
    ...DEFAULT_SHADER_PARAMS,
    saturation: 1.06,
    contrast: 1.08,
    animeWarmth: 0.78,
    animeHairSpec: 0.90,
    animeOutlineEnabled: true,
    animeOutlineWidth: 1.0,
    glossiness: 0.56,
    specularIntensity: 0.82,
    rimIntensity: 0.34,
    lightAzimuth: 30,
    lightElevation: 42,
    metallic: 0.0,
  },
  metallic: {
    ...DEFAULT_SHADER_PARAMS,
    saturation: 1.12,
    contrast: 1.10,
    metallic: 0.78,
    glossiness: 0.72,
    specularIntensity: 1.20,
    rimIntensity: 0.60,
    lightAzimuth: 35,
    lightElevation: 44,
    animeOutlineEnabled: false,
    animeOutlineWidth: 1.0,
  },
};

export function createDefaultShaderSettingsMap(): Record<ShaderId, ShaderParams> {
  return {
    simple_anime: { ...DEFAULT_PER_SHADER_PARAMS.simple_anime },
    metallic: { ...DEFAULT_PER_SHADER_PARAMS.metallic },
  };
}

export const DEFAULT_BODY_PROPORTIONS: BodyProportions = {
  boobSize: 1.0,
  assSize: 1.0,
  thighSize: 1.0,
  outfitClearance: 1.0,
  hideInnerBody: false,
};

export interface JiggleShaderUniforms {
  uChestCenter: { value: THREE.Vector3 };
  uChestOffset: { value: THREE.Vector3 };
  uChestOffsetL: { value: THREE.Vector3 };
  uChestOffsetR: { value: THREE.Vector3 };
  uChestWaveL: { value: THREE.Vector3 };
  uChestWaveR: { value: THREE.Vector3 };
  uHipCenter: { value: THREE.Vector3 };
  uHipOffset: { value: THREE.Vector3 };
  uHipOffsetL: { value: THREE.Vector3 };
  uHipOffsetR: { value: THREE.Vector3 };
  uHipWaveL: { value: THREE.Vector3 };
  uHipWaveR: { value: THREE.Vector3 };
  uThighOffsetL: { value: THREE.Vector3 };
  uThighOffsetR: { value: THREE.Vector3 };
  uBellyOffset: { value: THREE.Vector3 };
  uJiggleRadius: { value: number };
  uUseVertexChest: { value: number };
  uUseVertexHip: { value: number };
  uUseVertexThigh: { value: number };
  uUseVertexBelly: { value: number };
  uZZZSquashVolume: { value: THREE.Vector4 };

  // Body Proportions (Boob / Ass / Thigh Size & Clearance)
  uModelHeight: { value: number };
  uBoobCenter: { value: THREE.Vector3 };
  uBoobSize: { value: number };
  uAssCenter: { value: THREE.Vector3 };
  uAssSize: { value: number };
  uThighBounds: { value: THREE.Vector4 };
  uThighSize: { value: number };
  uOutfitClearance: { value: number };
  uHideInnerBody: { value: number };

  // Shader Mode & Per-Shader Controls
  uShaderMode: { value: number };
  uTime: { value: number };
  uSaturation: { value: number };
  uContrast: { value: number };
  uMetallic: { value: number };
  uGlossiness: { value: number };
  uRimIntensity: { value: number };
  uSpecularIntensity: { value: number };
  uAnimeWarmth: { value: number };
  uAnimeHairSpec: { value: number };
  uOutlineWidth: { value: number };
  uOutlineColor: { value: THREE.Color };
  uBlushIntensity: { value: number };
  uKeyLightColor: { value: THREE.Color };
  uLightDir: { value: THREE.Vector3 };
  uLightDirView: { value: THREE.Vector3 };
}

export function createGlobalShaderUniforms(): JiggleShaderUniforms {
  const azRad = (DEFAULT_PER_SHADER_PARAMS.simple_anime.lightAzimuth * Math.PI) / 180;
  const elRad = (DEFAULT_PER_SHADER_PARAMS.simple_anime.lightElevation * Math.PI) / 180;
  const cosEl = Math.cos(elRad);
  const lDir = new THREE.Vector3(Math.sin(azRad) * cosEl, Math.sin(elRad), Math.cos(azRad) * cosEl).normalize();

  return {
    uChestCenter: { value: new THREE.Vector3(0, 1.18, 0.06) },
    uChestOffset: { value: new THREE.Vector3(0, 0, 0) },
    uChestOffsetL: { value: new THREE.Vector3(0, 0, 0) },
    uChestOffsetR: { value: new THREE.Vector3(0, 0, 0) },
    uChestWaveL: { value: new THREE.Vector3(0, 0, 0) },
    uChestWaveR: { value: new THREE.Vector3(0, 0, 0) },
    uHipCenter: { value: new THREE.Vector3(0, 0.84, -0.04) },
    uHipOffset: { value: new THREE.Vector3(0, 0, 0) },
    uHipOffsetL: { value: new THREE.Vector3(0, 0, 0) },
    uHipOffsetR: { value: new THREE.Vector3(0, 0, 0) },
    uHipWaveL: { value: new THREE.Vector3(0, 0, 0) },
    uHipWaveR: { value: new THREE.Vector3(0, 0, 0) },
    uThighOffsetL: { value: new THREE.Vector3(0, 0, 0) },
    uThighOffsetR: { value: new THREE.Vector3(0, 0, 0) },
    uBellyOffset: { value: new THREE.Vector3(0, 0, 0) },
    uJiggleRadius: { value: 0.24 },
    uUseVertexChest: { value: 0.0 },
    uUseVertexHip: { value: 0.0 },
    uUseVertexThigh: { value: 1.0 },
    uUseVertexBelly: { value: 1.0 },
    uZZZSquashVolume: { value: new THREE.Vector4(1.15, 1.05, 0.95, 0.78) },

    uModelHeight: { value: 1.66 },
    uBoobCenter: { value: new THREE.Vector3(0.070, 1.19, 0.072) },
    uBoobSize: { value: 1.0 },
    uAssCenter: { value: new THREE.Vector3(0.068, 0.83, -0.048) },
    uAssSize: { value: 1.0 },
    uThighBounds: { value: new THREE.Vector4(0.090, 0.81, 0.42, 0.0) },
    uThighSize: { value: 1.0 },
    uOutfitClearance: { value: 1.0 },
    uHideInnerBody: { value: 0.0 },

    uShaderMode: { value: 2.0 },
    uTime: { value: 0.0 },
    uSaturation: { value: DEFAULT_PER_SHADER_PARAMS.simple_anime.saturation },
    uContrast: { value: DEFAULT_PER_SHADER_PARAMS.simple_anime.contrast },
    uMetallic: { value: DEFAULT_PER_SHADER_PARAMS.simple_anime.metallic },
    uGlossiness: { value: DEFAULT_PER_SHADER_PARAMS.simple_anime.glossiness },
    uRimIntensity: { value: DEFAULT_PER_SHADER_PARAMS.simple_anime.rimIntensity },
    uSpecularIntensity: { value: DEFAULT_PER_SHADER_PARAMS.simple_anime.specularIntensity },
    uAnimeWarmth: { value: DEFAULT_PER_SHADER_PARAMS.simple_anime.animeWarmth },
    uAnimeHairSpec: { value: DEFAULT_PER_SHADER_PARAMS.simple_anime.animeHairSpec },
    uOutlineWidth: { value: DEFAULT_PER_SHADER_PARAMS.simple_anime.animeOutlineWidth },
    uOutlineColor: { value: new THREE.Color(0x000000) },
    uBlushIntensity: { value: 0.0 },
    uKeyLightColor: { value: new THREE.Color(DEFAULT_PER_SHADER_PARAMS.simple_anime.keyLightTint) },
    uLightDir: { value: lDir },
    uLightDirView: { value: lDir.clone() },
  };
}

export function syncAnatomyUniforms(
  uniforms: JiggleShaderUniforms,
  anatomy: ModelAnatomyBounds,
  modelHeight: number,
  proportions: BodyProportions
) {
  uniforms.uModelHeight.value = Math.max(0.4, modelHeight);
  uniforms.uBoobCenter.value.set(anatomy.chestHalfX, anatomy.chestCenterY, anatomy.chestCenterZ);
  uniforms.uBoobSize.value = proportions.boobSize;
  uniforms.uAssCenter.value.set(anatomy.hipHalfX, anatomy.hipCenterY, anatomy.hipCenterZ);
  uniforms.uAssSize.value = proportions.assSize;
  uniforms.uThighBounds.value.set(
    anatomy.thighHalfX,
    anatomy.thighTopY,
    anatomy.kneeY,
    anatomy.thighCenterZ
  );
  uniforms.uThighSize.value = proportions.thighSize;
  uniforms.uOutfitClearance.value = proportions.outfitClearance ?? 1.0;
  uniforms.uHideInnerBody.value = proportions.hideInnerBody ? 1.0 : 0.0;
}

const SHADER_MODE_MAP: Record<ShaderId, number> = {
  metallic: 0.0,
  simple_anime: 2.0,
};

const VERTEX_DEFORM_DECLARATIONS = `
  uniform float uClothShell;
  uniform float uOutfitClearance;
  uniform float uHideInnerBody;
  uniform vec3 uChestOffsetL;
  uniform vec3 uChestOffsetR;
  uniform vec3 uChestWaveL;
  uniform vec3 uChestWaveR;
  uniform vec3 uHipOffsetL;
  uniform vec3 uHipOffsetR;
  uniform vec3 uHipWaveL;
  uniform vec3 uHipWaveR;
  uniform vec3 uThighOffsetL;
  uniform vec3 uThighOffsetR;
  uniform vec3 uBellyOffset;
  uniform float uUseVertexChest;
  uniform float uUseVertexHip;
  uniform float uUseVertexThigh;
  uniform float uUseVertexBelly;
  uniform vec4 uZZZSquashVolume;
  uniform float uModelHeight;
  uniform vec3 uBoobCenter;
  uniform float uBoobSize;
  uniform vec3 uAssCenter;
  uniform float uAssSize;
  uniform vec4 uThighBounds;
  uniform float uThighSize;
`;

const VERTEX_DEFORM_BODY = `
  #include <begin_vertex>
  float hScale = max(0.25, uModelHeight * 0.60241);
  float coverB = 0.0;
  float coverA = 0.0;

  // --- BOOB PROPORTIONS ---
  {
    float sideSignB = transformed.x >= 0.0 ? 1.0 : -1.0;
    vec3 bCenter = vec3(sideSignB * uBoobCenter.x, uBoobCenter.y, uBoobCenter.z);
    vec3 toVertB = transformed - bCenter;
    float distB = length(toVertB);

    float rMaxB = 0.15 * hScale;
    float radialB = 1.0 - smoothstep(0.01 * hScale, rMaxB, distB);
    float frontMaskB = smoothstep(-0.04 * hScale, 0.03 * hScale, toVertB.z);

    float vertMaskB = smoothstep(uBoobCenter.y - 0.22 * hScale, uBoobCenter.y - 0.12 * hScale, transformed.y)
                    * (1.0 - smoothstep(uBoobCenter.y - 0.02 * hScale, uBoobCenter.y + 0.10 * hScale, transformed.y));

    float weightB = radialB * frontMaskB * vertMaskB;

    float cupInnerY = smoothstep(uBoobCenter.y - 0.18 * hScale, uBoobCenter.y - 0.10 * hScale, transformed.y)
                    * (1.0 - smoothstep(uBoobCenter.y - 0.04 * hScale, uBoobCenter.y - 0.01 * hScale, transformed.y));
    float cupDepth = smoothstep(0.012 * hScale, 0.038 * hScale, toVertB.z);
    coverB = radialB * cupInnerY * cupDepth;

    if (abs(uBoobSize - 1.0) > 0.005) {
      float deltaB = uBoobSize - 1.0;
      vec3 pushDirB = normalize(toVertB + vec3(0.0, 0.0, 0.02 * hScale));
      float scaleMultB = (uClothShell > 0.5 && deltaB > 0.0) ? 0.145 : 0.12;
      transformed += pushDirB * (deltaB * scaleMultB * hScale * weightB);
    }

    if (uClothShell > 0.5 && weightB > 0.01) {
      float deltaB = max(0.0, uBoobSize - 1.0);
      float clearMult = max(0.0, uOutfitClearance);
      float normalPushB = (deltaB * 0.018 + (clearMult - 1.0) * 0.012) * hScale * weightB;
      transformed += normal * normalPushB;
    }
  }

  // --- ASS PROPORTIONS ---
  {
    float sideSignA = transformed.x >= 0.0 ? 1.0 : -1.0;
    vec3 aCenter = vec3(sideSignA * uAssCenter.x, uAssCenter.y, uAssCenter.z);
    vec3 toVertA = transformed - aCenter;
    float distA = length(toVertA);

    float rMaxA = 0.16 * hScale;
    float radialA = 1.0 - smoothstep(0.015 * hScale, rMaxA, distA);
    float backMaskA = smoothstep(0.03 * hScale, -0.02 * hScale, toVertA.z);
    float vertMaskA = smoothstep(uAssCenter.y - 0.18 * hScale, uAssCenter.y - 0.08 * hScale, transformed.y)
                    * (1.0 - smoothstep(uAssCenter.y + 0.02 * hScale, uAssCenter.y + 0.18 * hScale, transformed.y));

    float weightA = radialA * backMaskA * vertMaskA;

    float gluteInnerY = smoothstep(uAssCenter.y - 0.14 * hScale, uAssCenter.y - 0.06 * hScale, transformed.y)
                      * (1.0 - smoothstep(uAssCenter.y + 0.02 * hScale, uAssCenter.y + 0.05 * hScale, transformed.y));
    float gluteDepth = smoothstep(-0.010 * hScale, -0.035 * hScale, toVertA.z);
    coverA = radialA * gluteInnerY * gluteDepth;

    if (abs(uAssSize - 1.0) > 0.005) {
      float deltaA = uAssSize - 1.0;
      vec3 pushDirA = normalize(toVertA + vec3(0.0, 0.0, -0.03 * hScale));
      float scaleMultA = (uClothShell > 0.5 && deltaA > 0.0) ? 0.155 : 0.12;
      transformed += pushDirA * (deltaA * scaleMultA * hScale * weightA);
    }

    if (uClothShell > 0.5 && weightA > 0.01) {
      float deltaA = max(0.0, uAssSize - 1.0);
      float clearMult = max(0.0, uOutfitClearance);
      float normalPushA = (deltaA * 0.018 + (clearMult - 1.0) * 0.012) * hScale * weightA;
      transformed += normal * normalPushA;
    }
  }
  float bodyCoverMask = max(coverB, coverA);

  if (uHideInnerBody > 0.5 && uClothShell < 0.5 && bodyCoverMask > 0.01) {
    transformed -= normal * (bodyCoverMask * 0.022 * hScale);
  }

  // --- THIGH PROPORTIONS ---
  {
    float sideSignT = transformed.x >= 0.0 ? 1.0 : -1.0;
    float legAxisX = sideSignT * uThighBounds.x;
    float hipTopY = uThighBounds.y;
    float kneeY = uThighBounds.z;

    float vertMaskT = smoothstep(kneeY, kneeY + 0.05 * hScale, transformed.y)
                    * (1.0 - smoothstep(hipTopY - 0.05 * hScale, hipTopY + 0.05 * hScale, transformed.y));

    vec2 toThigh = vec2(transformed.x - legAxisX, transformed.z - uThighBounds.w);
    float distT = length(toThigh);
    float rMaxT = 0.12 * hScale;
    float radialT = 1.0 - smoothstep(0.02 * hScale, rMaxT, distT);

    float weightT = vertMaskT * radialT;

    if (abs(uThighSize - 1.0) > 0.005) {
      float deltaT = uThighSize - 1.0;
      vec2 pushDirT = normalize(toThigh + vec2(0.01 * sideSignT, 0.0));
      float scaleMultT = (uClothShell > 0.5 && deltaT > 0.0) ? 0.13 : 0.09;
      transformed.x += pushDirT.x * deltaT * scaleMultT * hScale * weightT;
      transformed.z += pushDirT.y * deltaT * scaleMultT * hScale * weightT;
    }

    if (uClothShell > 0.5 && weightT > 0.01) {
      float deltaT = max(0.0, uThighSize - 1.0);
      float clearMult = max(0.0, uOutfitClearance);
      float normalPushT = (deltaT * 0.015 + (clearMult - 1.0) * 0.010) * hScale * weightT;
      transformed += normal * normalPushT;
    }
  }

  // ZZZ / Soft-Body Hybrid Deformation
  float zzzCollider = uZZZSquashVolume.z;

  if (uUseVertexChest > 0.02) {
    float isPosX = step(0.0, transformed.x);
    float sideSignC = isPosX > 0.5 ? 1.0 : -1.0;
    vec3 bJ = vec3(sideSignC * uBoobCenter.x, uBoobCenter.y, uBoobCenter.z);
    vec3 dC = transformed - bJ;
    float rC = 0.142 * hScale * mix(1.0, uBoobSize, 0.45) * (uClothShell > 0.5 ? 1.06 : 1.0);
    float frontBias = smoothstep(-0.032 * hScale, 0.030 * hScale, dC.z);
    float wC = exp2(-dot(dC, dC) * (1.442695 / max(0.0004, rC * rC))) * frontBias;

    vec3 chestOff = mix(uChestOffsetR, uChestOffsetL, isPosX) * uUseVertexChest;
    vec3 chestWave = mix(uChestWaveR, uChestWaveL, isPosX) * uUseVertexChest;

    float wallMinZ = -0.012 * hScale * max(0.25, zzzCollider);
    chestOff.z = max(wallMinZ, chestOff.z);

    float apexWeightC = smoothstep(-0.01 * hScale, 0.06 * hScale, dC.z);
    vec3 totalChest = chestOff + chestWave * apexWeightC;
    transformed += clamp(totalChest * wC, -0.075, 0.075);
    if (uClothShell > 0.5 && wC > 0.01) {
      float dynGainC = clamp(length(totalChest) * 14.0, 0.0, 1.0);
      vec3 safeDynC = dC + vec3(0.0, 0.0, 0.022 * hScale);
      transformed += normalize(safeDynC) * (0.0024 * hScale * wC * dynGainC);
    }
  }

  if (uUseVertexHip > 0.02) {
    float isPosX = step(0.0, transformed.x);
    float sideSignH = isPosX > 0.5 ? 1.0 : -1.0;
    vec3 aJ = vec3(sideSignH * uAssCenter.x, uAssCenter.y, uAssCenter.z);
    vec3 dH = transformed - aJ;
    float rH = 0.158 * hScale * mix(1.0, uAssSize, 0.45) * (uClothShell > 0.5 ? 1.06 : 1.0);
    float backBias = smoothstep(0.04 * hScale, -0.015 * hScale, dH.z);
    float wH = exp2(-dot(dH, dH) * (1.442695 / max(0.0004, rH * rH))) * backBias;

    vec3 hipOff = mix(uHipOffsetR, uHipOffsetL, isPosX) * uUseVertexHip;
    vec3 hipWave = mix(uHipWaveR, uHipWaveL, isPosX) * uUseVertexHip;

    float pelvisMaxZ = 0.013 * hScale * max(0.25, zzzCollider);
    hipOff.z = min(pelvisMaxZ, hipOff.z);

    float apexWeightH = smoothstep(0.01 * hScale, -0.065 * hScale, dH.z);
    vec3 totalHip = hipOff + hipWave * apexWeightH;
    transformed += clamp(totalHip * wH, -0.084, 0.084);
    if (uClothShell > 0.5 && wH > 0.01) {
      float dynGainH = clamp(length(totalHip) * 14.0, 0.0, 1.0);
      vec3 safeDynH = dH + vec3(0.0, 0.0, -0.022 * hScale);
      transformed += normalize(safeDynH) * (0.0022 * hScale * wH * dynGainH);
    }
  }

  if (uUseVertexThigh > 0.02) {
    float isPosX = step(0.0, transformed.x);
    float sideSign = isPosX > 0.5 ? 1.0 : -1.0;
    float legAxisX = sideSign * uThighBounds.x;
    float hipTopY = uThighBounds.y;
    float kneeY = uThighBounds.z;
    float thighSpan = max(0.08 * hScale, hipTopY - kneeY);
    float vMask = smoothstep(kneeY + thighSpan * 0.08, kneeY + thighSpan * 0.40, transformed.y)
                * (1.0 - smoothstep(hipTopY - thighSpan * 0.12, hipTopY + 0.03 * hScale, transformed.y));
    vec2 dT = vec2(transformed.x - legAxisX, transformed.z - uThighBounds.w);
    float rT = 0.115 * hScale;
    float wT = vMask * exp2(-dot(dT, dT) * (1.442695 / max(0.0004, rT * rT)));
    vec3 tOff = mix(uThighOffsetR, uThighOffsetL, isPosX) * uUseVertexThigh;
    transformed += clamp(tOff * wT, -0.044, 0.044);
  }

  if (uUseVertexBelly > 0.02) {
    float bellyY = mix(uAssCenter.y, uBoobCenter.y, 0.42);
    vec3 bellyCenter = vec3(0.0, bellyY, 0.045 * hScale);
    vec3 dBelly = transformed - bellyCenter;
    float rBelly = 0.132 * hScale;
    float frontBelly = smoothstep(-0.02 * hScale, 0.035 * hScale, dBelly.z);
    float wBelly = exp2(-dot(dBelly, dBelly) * (1.442695 / max(0.0004, rBelly * rBelly))) * frontBelly;
    vec3 bOff = uBellyOffset * uUseVertexBelly;
    transformed += clamp(bOff * wBelly, -0.038, 0.038);
  }
`;

function bindSharedDeformUniforms(
  shaderUniforms: Record<string, { value: unknown }>,
  isCloth: boolean,
  uniforms: JiggleShaderUniforms
): void {
  shaderUniforms.uClothShell = { value: isCloth ? 1.0 : 0.0 };
  shaderUniforms.uOutfitClearance = uniforms.uOutfitClearance;
  shaderUniforms.uHideInnerBody = uniforms.uHideInnerBody;
  shaderUniforms.uChestCenter = uniforms.uChestCenter;
  shaderUniforms.uChestOffset = uniforms.uChestOffset;
  shaderUniforms.uChestOffsetL = uniforms.uChestOffsetL;
  shaderUniforms.uChestOffsetR = uniforms.uChestOffsetR;
  shaderUniforms.uChestWaveL = uniforms.uChestWaveL;
  shaderUniforms.uChestWaveR = uniforms.uChestWaveR;
  shaderUniforms.uHipCenter = uniforms.uHipCenter;
  shaderUniforms.uHipOffset = uniforms.uHipOffset;
  shaderUniforms.uHipOffsetL = uniforms.uHipOffsetL;
  shaderUniforms.uHipOffsetR = uniforms.uHipOffsetR;
  shaderUniforms.uHipWaveL = uniforms.uHipWaveL;
  shaderUniforms.uHipWaveR = uniforms.uHipWaveR;
  shaderUniforms.uThighOffsetL = uniforms.uThighOffsetL;
  shaderUniforms.uThighOffsetR = uniforms.uThighOffsetR;
  shaderUniforms.uBellyOffset = uniforms.uBellyOffset;
  shaderUniforms.uJiggleRadius = uniforms.uJiggleRadius;
  shaderUniforms.uUseVertexChest = uniforms.uUseVertexChest;
  shaderUniforms.uUseVertexHip = uniforms.uUseVertexHip;
  shaderUniforms.uUseVertexThigh = uniforms.uUseVertexThigh;
  shaderUniforms.uUseVertexBelly = uniforms.uUseVertexBelly;
  shaderUniforms.uZZZSquashVolume = uniforms.uZZZSquashVolume;
  shaderUniforms.uModelHeight = uniforms.uModelHeight;
  shaderUniforms.uBoobCenter = uniforms.uBoobCenter;
  shaderUniforms.uBoobSize = uniforms.uBoobSize;
  shaderUniforms.uAssCenter = uniforms.uAssCenter;
  shaderUniforms.uAssSize = uniforms.uAssSize;
  shaderUniforms.uThighBounds = uniforms.uThighBounds;
  shaderUniforms.uThighSize = uniforms.uThighSize;
}

function buildFragmentKernel(shaderId: ShaderId): string {
  if (shaderId === 'metallic') {
    return `
      float wrap = clamp((NdotL + 0.28) * 0.78125, 0.0, 1.0);
      float D = mmdGGX(NdotH, max(0.06, rough * 0.72));
      float baseF0 = mix(0.04, 0.92, uMetallic);
      float oneMinusVdotH = 1.0 - clamp(dot(V, H), 0.0, 1.0);
      float v5 = oneMinusVdotH * oneMinusVdotH;
      v5 = v5 * v5 * oneMinusVdotH;
      float F = baseF0 + (1.0 - baseF0) * v5;
      float spec = min(2.8, D * F * 0.34) * uSpecularIntensity * smoothstep(-0.15, 0.3, NdotL);

      vec3 refl = reflect(-V, N);
      float horizon = smoothstep(-0.25, 0.80, refl.y);
      float studioBand = smoothstep(0.15, 0.65, abs(refl.x));
      vec3 studioEnv = mix(vec3(0.16, 0.20, 0.29), vec3(1.12, 1.04, 0.96), horizon) + vec3(0.14, 0.16, 0.20) * studioBand * horizon;
      vec3 metalTint = mix(vec3(1.0), albedo * 1.16, uMetallic * 0.78);
      vec3 pbrMix = albedo * (0.20 + 0.92 * wrap) * mix(vec3(1.0), studioEnv, 0.32 + uMetallic * 0.45);
      float fresnel = (1.0 - NdotV) * (1.0 - NdotV) * (1.0 - NdotV);
      vec3 rim = metalTint * fresnel * (0.22 + uRimIntensity * 0.78) * rimMask;
      vec3 col = pbrMix + metalTint * spec + rim;
    `;
  }

  // Simple Anime Shader
  return `
    float animeWrap = clamp((NdotL + 0.36) * 0.7353, 0.0, 1.0);
    float bandLift = smoothstep(0.24, 0.52, animeWrap);
    vec3 warmShadow = mix(vec3(0.22, 0.21, 0.30), vec3(0.40, 0.28, 0.31), clamp(uAnimeWarmth * 0.65, 0.0, 1.0));
    vec3 animeBase = mix(albedo * warmShadow, albedo * 0.86 * uKeyLightColor, bandLift);

    vec3 hemiLift = mix(vec3(0.018, 0.016, 0.028), vec3(0.048, 0.040, 0.045), vHemiMix) * uAnimeWarmth;
    vec3 T = normalize(cross(N, vec3(0.0, 1.0, 0.001)));
    float TdotH = dot(T, H);
    float sinTH = sqrt(max(0.0, 1.0 - TdotH * TdotH));
    float aniso = pow(sinTH, mix(10.0, 38.0, uGlossiness));
    float ndh2 = NdotH * NdotH;
    float softSpec = smoothstep(0.45, 0.85, aniso) * (ndh2 * ndh2 * ndh2) * 0.24 * uAnimeHairSpec * uSpecularIntensity;
    float invNV = 1.0 - NdotV;
    vec3 animeRim = vec3(1.0, 0.90, 0.92) * pow(invNV, 3.0) * uRimIntensity * 0.34 * rimMask;

    vec3 col = animeBase + albedo * hemiLift + vec3(1.0, 0.97, 0.95) * softSpec + animeRim;
  `;
}

export function createMMDShaderMaterial(
  baseColor: THREE.Color,
  map: THREE.Texture | null,
  transparent: boolean,
  opacity: number,
  alphaTest: number,
  side: THREE.Side,
  baseRoughness: number,
  baseMetalness: number,
  uniforms: JiggleShaderUniforms
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color: baseColor.clone(),
    map: map || null,
    transparent,
    opacity,
    alphaTest,
    side,
    roughness: baseRoughness,
    metalness: baseMetalness,
    envMapIntensity: 0.0,
  });

  if (map) {
    map.colorSpace = THREE.SRGBColorSpace;
  }

  mat.userData.shaderId = 'simple_anime' as ShaderId;
  mat.customProgramCacheKey = () => `mmd-opt-v17-${(mat.userData.shaderId as ShaderId) || 'simple_anime'}`;

  mat.onBeforeCompile = (shader) => {
    const rawId = mat.userData.shaderId as ShaderId;
    const activeShaderId: ShaderId = rawId === 'metallic' ? 'metallic' : 'simple_anime';

    bindSharedDeformUniforms(shader.uniforms, Boolean(mat.userData.isCloth), uniforms);
    shader.uniforms.uShaderMode = uniforms.uShaderMode;
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uSaturation = uniforms.uSaturation;
    shader.uniforms.uContrast = uniforms.uContrast;
    shader.uniforms.uMetallic = uniforms.uMetallic;
    shader.uniforms.uGlossiness = uniforms.uGlossiness;
    shader.uniforms.uRimIntensity = uniforms.uRimIntensity;
    shader.uniforms.uSpecularIntensity = uniforms.uSpecularIntensity;
    shader.uniforms.uAnimeWarmth = uniforms.uAnimeWarmth;
    shader.uniforms.uAnimeHairSpec = uniforms.uAnimeHairSpec;
    shader.uniforms.uBlushIntensity = uniforms.uBlushIntensity;
    shader.uniforms.uKeyLightColor = uniforms.uKeyLightColor;
    shader.uniforms.uLightDir = uniforms.uLightDir;
    shader.uniforms.uLightDirView = uniforms.uLightDirView;

    shader.vertexShader =
      VERTEX_DEFORM_DECLARATIONS +
      `
      varying float vHemiMix;
      ` +
      shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', VERTEX_DEFORM_BODY);

    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      #include <project_vertex>
      vHemiMix = clamp(normalize(mat3(modelMatrix) * objectNormal).y * 0.5 + 0.5, 0.0, 1.0);
      `
    );

    shader.fragmentShader =
      `
      uniform float uTime;
      uniform float uSaturation;
      uniform float uContrast;
      uniform float uMetallic;
      uniform float uGlossiness;
      uniform float uRimIntensity;
      uniform float uSpecularIntensity;
      uniform float uAnimeWarmth;
      uniform float uAnimeHairSpec;
      uniform float uBlushIntensity;
      uniform vec3 uKeyLightColor;
      uniform vec3 uLightDirView;
      varying float vHemiMix;

      mediump float mmdGGX(mediump float NdotH, mediump float rough) {
        highp float a = max(rough, 0.075);
        a = a * a;
        highp float a2 = a * a;
        highp float d = NdotH * NdotH * (a2 - 1.0) + 1.0;
        return float(min(18.0, a2 / max(0.002, 3.14159265 * d * d)));
      }
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_physical_fragment>', '')
      .replace('#include <lights_fragment_begin>', '')
      .replace('#include <lights_fragment_maps>', '')
      .replace('#include <lights_fragment_end>', '')
      .replace('#include <aomap_fragment>', '')
      .replace('#include <transmission_fragment>', '');

    const kernelCode = buildFragmentKernel(activeShaderId);
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      #include <opaque_fragment>
      mediump vec3 N = normalize(normal);
      mediump vec3 V = normalize(vViewPosition);
      mediump vec3 L = uLightDirView;
      mediump vec3 H = normalize(L + V);

      mediump float NdotV = clamp(dot(N, V), 0.008, 1.0);
      mediump float NdotL = dot(N, L);
      mediump float NdotH = max(dot(N, H), 0.0);

      mediump float rimMask = mix(0.28, 1.0, smoothstep(0.008, 0.11, NdotV));

      mediump vec3 albedo = diffuseColor.rgb;
      mediump float rough = clamp(0.68 - uGlossiness * 0.58, 0.075, 0.88);
      ${kernelCode}

      // Realistic blushing on face/cheeks when tapped
      if (uBlushIntensity > 0.01) {
        #ifdef USE_UV
          vec2 cheekL = abs(vUv - vec2(0.36, 0.54));
          vec2 cheekR = abs(vUv - vec2(0.64, 0.54));
          float blushL = exp2(-dot(cheekL, cheekL) * 36.0);
          float blushR = exp2(-dot(cheekR, cheekR) * 36.0);
          float blushMask = (blushL + blushR) * uBlushIntensity;
          vec3 blushColor = vec3(1.0, 0.42, 0.62);
          col = mix(col, blushColor, blushMask * 0.65);
        #endif
      }

      // Linear Saturation & Filmic Contrast with HDR firefly guard
      mediump float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(luma), col, uSaturation);
      col = max(vec3(0.0), (col - 0.18) * uContrast + 0.18);
      gl_FragColor.rgb = min(col, vec3(3.0));
      `
    );
  };

  return mat;
}

function createMMDOutlineMaterial(
  srcMat: THREE.Material,
  uniforms: JiggleShaderUniforms
): THREE.MeshStandardMaterial {
  const stdSrc = srcMat as THREE.MeshStandardMaterial;
  const isTranslucentOverlay = Boolean(stdSrc.transparent);
  const useAlphaCutout = Boolean(!isTranslucentOverlay && stdSrc.map && (stdSrc.alphaTest ?? 0) > 0);

  const outlineMat = new THREE.MeshStandardMaterial({
    color: 0x000000,
    map: useAlphaCutout ? stdSrc.map : null,
    alphaTest: useAlphaCutout ? stdSrc.alphaTest : 0.0,
    side: THREE.BackSide,
    roughness: 1.0,
    metalness: 0.0,
    envMapIntensity: 0.0,
    transparent: false,
    depthWrite: true,
    polygonOffset: false,
  });

  outlineMat.userData.isCloth = Boolean(stdSrc.userData?.isCloth);
  outlineMat.userData.skipOutline = isTranslucentOverlay;
  outlineMat.visible = !isTranslucentOverlay && Boolean(srcMat.visible);
  outlineMat.customProgramCacheKey = () => 'mmd-anime-outline-v1';

  outlineMat.onBeforeCompile = (shader) => {
    bindSharedDeformUniforms(shader.uniforms, Boolean(outlineMat.userData.isCloth), uniforms);
    shader.uniforms.uOutlineWidth = uniforms.uOutlineWidth;
    shader.uniforms.uOutlineColor = uniforms.uOutlineColor;

    shader.vertexShader =
      VERTEX_DEFORM_DECLARATIONS +
      `
      uniform float uOutlineWidth;
      ` +
      shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', VERTEX_DEFORM_BODY);

    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      vec4 mvPosition = vec4( transformed, 1.0 );
      #ifdef USE_BATCHING
        mvPosition = batchingMatrix * mvPosition;
      #endif
      #ifdef USE_INSTANCING
        mvPosition = instanceMatrix * mvPosition;
      #endif
      mvPosition = modelViewMatrix * mvPosition;

      #ifdef FLIP_SIDED
        vec3 outDirRaw = -transformedNormal;
      #else
        vec3 outDirRaw = transformedNormal;
      #endif
      float outlineNormLen = length(outDirRaw);
      vec3 outlineViewN = outlineNormLen > 0.0001 ? (outDirRaw / outlineNormLen) : vec3(0.0, 0.0, 1.0);
      float outlineViewDist = max(0.35, -mvPosition.z);
      float outlineOffset = uOutlineWidth * mix(0.0016, 0.0042, clamp((outlineViewDist - 0.5) * 0.25, 0.0, 1.0));
      mvPosition.xyz += outlineViewN * outlineOffset;
      gl_Position = projectionMatrix * mvPosition;
      `
    );

    shader.fragmentShader =
      `
      uniform vec3 uOutlineColor;
      ` + shader.fragmentShader;

    shader.fragmentShader = shader.fragmentShader
      .replace('#include <lights_physical_fragment>', '')
      .replace('#include <lights_fragment_begin>', '')
      .replace('#include <lights_fragment_maps>', '')
      .replace('#include <lights_fragment_end>', '')
      .replace('#include <aomap_fragment>', '')
      .replace('#include <transmission_fragment>', '');

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      #include <opaque_fragment>
      gl_FragColor = vec4(uOutlineColor, diffuseColor.a);
      `
    );
  };

  return outlineMat;
}

export function createMMDOutlineMeshes(
  model: LoadedMMDModel,
  uniforms: JiggleShaderUniforms
): THREE.SkinnedMesh[] {
  const outlineMeshes: THREE.SkinnedMesh[] = [];

  for (const srcMesh of model.skinnedMeshes) {
    const srcMaterials = Array.isArray(srcMesh.material) ? srcMesh.material : [srcMesh.material];
    const outMaterials = srcMaterials.map((m) => createMMDOutlineMaterial(m, uniforms));

    const outlineMesh = new THREE.SkinnedMesh(
      srcMesh.geometry,
      Array.isArray(srcMesh.material) ? outMaterials : outMaterials[0]
    );
    outlineMesh.name = `${srcMesh.name || 'mmd'}_outline`;
    outlineMesh.castShadow = false;
    outlineMesh.receiveShadow = false;
    outlineMesh.frustumCulled = srcMesh.frustumCulled;
    outlineMesh.visible = false;
    outlineMesh.bind(srcMesh.skeleton, srcMesh.bindMatrix);

    if (srcMesh.morphTargetInfluences) {
      outlineMesh.morphTargetInfluences = srcMesh.morphTargetInfluences;
      outlineMesh.morphTargetDictionary = srcMesh.morphTargetDictionary;
    }

    const parent = srcMesh.parent || model.root;
    parent.add(outlineMesh);
    outlineMeshes.push(outlineMesh);
  }

  return outlineMeshes;
}

export function syncModelOutlineVisibility(
  model: LoadedMMDModel,
  outlineMeshes: THREE.SkinnedMesh[],
  shaderId: ShaderId,
  outlineEnabled: boolean
): void {
  const showOutlines = shaderId === 'simple_anime' && outlineEnabled;
  for (let i = 0; i < outlineMeshes.length; i++) {
    const outlineMesh = outlineMeshes[i];
    const srcMesh = model.skinnedMeshes[i];
    outlineMesh.visible = showOutlines;
    if (!showOutlines || !srcMesh) continue;

    const srcMats = Array.isArray(srcMesh.material) ? srcMesh.material : [srcMesh.material];
    const outMats = Array.isArray(outlineMesh.material) ? outlineMesh.material : [outlineMesh.material];
    const len = Math.min(srcMats.length, outMats.length);
    for (let m = 0; m < len; m++) {
      const sMat = srcMats[m];
      const oMat = outMats[m];
      if (!sMat || !oMat) continue;
      oMat.visible = Boolean(sMat.visible) && !oMat.userData?.skipOutline;
    }
  }
}

export function disposeOutlineMeshes(outlineMeshes: THREE.SkinnedMesh[]): void {
  for (const mesh of outlineMeshes) {
    mesh.removeFromParent();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      mat?.dispose();
    }
  }
}

export function applyShaderPresetToModel(
  model: LoadedMMDModel,
  shaderId: ShaderId,
  params: ShaderParams,
  uniforms: JiggleShaderUniforms,
  outlineMeshes?: THREE.SkinnedMesh[]
) {
  const safeId: ShaderId = shaderId === 'metallic' ? 'metallic' : 'simple_anime';
  const modeCode = SHADER_MODE_MAP[safeId] ?? 2.0;

  const azRad = ((params.lightAzimuth ?? 30) * Math.PI) / 180;
  const elRad = ((params.lightElevation ?? 42) * Math.PI) / 180;
  const cosEl = Math.cos(elRad);
  uniforms.uLightDir.value.set(
    Math.sin(azRad) * cosEl,
    Math.sin(elRad),
    Math.cos(azRad) * cosEl
  ).normalize();

  uniforms.uShaderMode.value = modeCode;
  uniforms.uSaturation.value = params.saturation;
  uniforms.uContrast.value = params.contrast;
  uniforms.uMetallic.value = params.metallic;
  uniforms.uGlossiness.value = params.glossiness;
  uniforms.uRimIntensity.value = params.rimIntensity;
  uniforms.uSpecularIntensity.value = params.specularIntensity;
  uniforms.uAnimeWarmth.value = params.animeWarmth;
  uniforms.uAnimeHairSpec.value = params.animeHairSpec;
  uniforms.uOutlineWidth.value = Math.max(0.25, Math.min(2.6, params.animeOutlineWidth ?? 1.0));
  uniforms.uKeyLightColor.value.set(params.keyLightTint || '#fff5ea');

  const useIBL = safeId === 'metallic';

  model.originalMaterials.forEach((orig, mat) => {
    const std = mat as THREE.MeshStandardMaterial;
    if (!std.isMeshStandardMaterial) return;

    if (std.userData.shaderId !== safeId) {
      std.userData.shaderId = safeId;
      std.needsUpdate = true;
    }

    if (useIBL) {
      std.metalness = Math.max(orig.metalness, params.metallic);
      std.roughness = Math.max(0.06, 0.50 - params.glossiness * 0.42);
      std.envMapIntensity = 0.0;
    } else {
      std.metalness = 0.0;
      std.roughness = Math.max(0.16, 0.64 - params.glossiness * 0.38);
      std.envMapIntensity = 0.0;
    }
  });

  if (outlineMeshes && outlineMeshes.length > 0) {
    syncModelOutlineVisibility(
      model,
      outlineMeshes,
      safeId,
      Boolean(params.animeOutlineEnabled)
    );
  }
}
