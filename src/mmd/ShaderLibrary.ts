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
    id: 'ue5_pbr',
    name: 'UE5 PBR',
    badge: 'Realistic · BRDF',
    summary: 'Calibrated Cook-Torrance GGX, Smith visibility, studio dome IBL & crisp cavity AO.',
    swatch: '#e2e8f0',
    realistic: true,
  },
  {
    id: 'bodycam',
    name: 'Bodycam FPS',
    badge: 'Photoreal · CMOS',
    summary: 'Co-axial chest light beam, deep CMOS shadow toe, highlight clipping, micro-grit & ISO grain.',
    swatch: '#94a3b8',
    realistic: true,
  },
  {
    id: 'wet_clearcoat',
    name: 'Wet Clearcoat',
    badge: 'Realistic · Coat',
    summary: 'Deep wet-darkened undercoat under mirror IOR 1.5 dielectric clearcoat highlights.',
    swatch: '#38bdf8',
    realistic: true,
  },
  {
    id: 'rtx_studio',
    name: 'RTX GI Studio',
    badge: 'Realistic · GI',
    summary: 'Moody sky/stage GI bounce, crevice contact AO & sharp metallic reflections.',
    swatch: '#34d399',
    realistic: true,
  },
  {
    id: 'metallic',
    name: 'Metallic',
    badge: 'PBR · Chrome',
    summary: 'GGX metallic reflections, Schlick Fresnel sheen & studio IBL.',
    swatch: '#facc15',
  },
  {
    id: 'toon',
    name: 'Toon Cel',
    badge: 'Cel · Bands',
    summary: 'Bold multi-band cel steps, readable shadow contrast & crisp ink rim.',
    swatch: '#60a5fa',
  },
  {
    id: 'simple_anime',
    name: 'Simple Anime',
    badge: 'Anime · Clean',
    summary: 'Balanced idol anime shading, warm shadow terminator & crisp hair ribbon.',
    swatch: '#f472b6',
  },
  {
    id: 'dlss5',
    name: 'DLSS5',
    badge: 'Ultra · Crisp',
    summary: 'Razor-sharp edge clarity, deep micro-contrast & focused studio highlights.',
    swatch: '#22d3ee',
  },
];

export const DEFAULT_SHADER_PARAMS: ShaderParams = {
  saturation: 1.02,
  contrast: 1.10,
  lightAzimuth: 36,
  lightElevation: 44,
  keyLightTint: '#fff5ea',
  rimIntensity: 0.34,
  glossiness: 0.60,
  specularIntensity: 1.10,
  metallic: 0.14,
  toonSteps: 3,
  toonSoftness: 0.035,
  shadowDepth: 1.15,
  animeWarmth: 0.78,
  animeHairSpec: 0.90,
  dlssSharpness: 0.92,
  dlssClarity: 0.95,
  dlssSkinGlow: 0.55,
  sssStrength: 1.05,
  clearcoat: 1.15,
  aoStrength: 1.05,
  exposure: 0.88,
  bodycamBeam: 1.15,
  bodycamGrit: 0.90,
  bodycamGrain: 0.55,
};

export const DEFAULT_PER_SHADER_PARAMS: Record<ShaderId, ShaderParams> = {
  ue5_pbr: {
    ...DEFAULT_SHADER_PARAMS,
    saturation: 1.02,
    contrast: 1.10,
    glossiness: 0.60,
    specularIntensity: 1.12,
    metallic: 0.12,
    rimIntensity: 0.32,
    aoStrength: 1.05,
    exposure: 0.88,
    lightAzimuth: 36,
    lightElevation: 44,
  },
  bodycam: {
    ...DEFAULT_SHADER_PARAMS,
    saturation: 0.90,
    contrast: 1.15,
    glossiness: 0.66,
    specularIntensity: 1.25,
    metallic: 0.10,
    rimIntensity: 0.24,
    aoStrength: 1.08,
    exposure: 1.02,
    bodycamBeam: 1.05,
    bodycamGrit: 0.75,
    bodycamGrain: 0.28,
    lightAzimuth: -26,
    lightElevation: 52,
    keyLightTint: '#f7f9ff',
  },
  wet_clearcoat: {
    ...DEFAULT_SHADER_PARAMS,
    saturation: 1.06,
    contrast: 1.14,
    glossiness: 0.86,
    specularIntensity: 1.35,
    clearcoat: 1.15,
    aoStrength: 0.95,
    rimIntensity: 0.44,
    exposure: 0.88,
    lightAzimuth: 32,
    lightElevation: 50,
    keyLightTint: '#ffffff',
  },
  rtx_studio: {
    ...DEFAULT_SHADER_PARAMS,
    saturation: 1.04,
    contrast: 1.12,
    glossiness: 0.72,
    specularIntensity: 1.22,
    metallic: 0.22,
    sssStrength: 0.48,
    aoStrength: 1.12,
    rimIntensity: 0.40,
    exposure: 0.90,
    lightAzimuth: 40,
    lightElevation: 42,
    keyLightTint: '#f5f8ff',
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
  },
  toon: {
    ...DEFAULT_SHADER_PARAMS,
    saturation: 1.08,
    contrast: 1.10,
    toonSteps: 3,
    toonSoftness: 0.035,
    shadowDepth: 1.15,
    glossiness: 0.62,
    specularIntensity: 0.85,
    rimIntensity: 0.45,
    lightAzimuth: 34,
  },
  simple_anime: {
    ...DEFAULT_SHADER_PARAMS,
    saturation: 1.06,
    contrast: 1.08,
    animeWarmth: 0.78,
    animeHairSpec: 0.90,
    glossiness: 0.56,
    specularIntensity: 0.82,
    rimIntensity: 0.34,
    lightAzimuth: 30,
  },
  dlss5: {
    ...DEFAULT_SHADER_PARAMS,
    saturation: 1.06,
    contrast: 1.14,
    dlssSharpness: 0.92,
    dlssClarity: 0.95,
    dlssSkinGlow: 0.55,
    glossiness: 0.66,
    specularIntensity: 1.10,
    rimIntensity: 0.42,
    exposure: 0.90,
    lightAzimuth: 34,
  },
};

export function createDefaultShaderSettingsMap(): Record<ShaderId, ShaderParams> {
  return {
    ue5_pbr: { ...DEFAULT_PER_SHADER_PARAMS.ue5_pbr },
    bodycam: { ...DEFAULT_PER_SHADER_PARAMS.bodycam },
    wet_clearcoat: { ...DEFAULT_PER_SHADER_PARAMS.wet_clearcoat },
    rtx_studio: { ...DEFAULT_PER_SHADER_PARAMS.rtx_studio },
    metallic: { ...DEFAULT_PER_SHADER_PARAMS.metallic },
    toon: { ...DEFAULT_PER_SHADER_PARAMS.toon },
    simple_anime: { ...DEFAULT_PER_SHADER_PARAMS.simple_anime },
    dlss5: { ...DEFAULT_PER_SHADER_PARAMS.dlss5 },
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
  uShadowDepth: { value: number };
  uSpecularIntensity: { value: number };
  uToonSteps: { value: number };
  uToonSoftness: { value: number };
  uAnimeWarmth: { value: number };
  uAnimeHairSpec: { value: number };
  uDlssSharpness: { value: number };
  uDlssClarity: { value: number };
  uDlssSkinGlow: { value: number };
  uSssStrength: { value: number };
  uClearcoat: { value: number };
  uAoStrength: { value: number };
  uExposure: { value: number };
  uBodycamBeam: { value: number };
  uBodycamGrit: { value: number };
  uBodycamGrain: { value: number };
  uKeyLightColor: { value: THREE.Color };
  uLightDir: { value: THREE.Vector3 };
  uLightDirView: { value: THREE.Vector3 };
}

export function createGlobalShaderUniforms(): JiggleShaderUniforms {
  const azRad = (DEFAULT_PER_SHADER_PARAMS.ue5_pbr.lightAzimuth * Math.PI) / 180;
  const elRad = (DEFAULT_PER_SHADER_PARAMS.ue5_pbr.lightElevation * Math.PI) / 180;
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

    uShaderMode: { value: 4.0 },
    uTime: { value: 0.0 },
    uSaturation: { value: DEFAULT_PER_SHADER_PARAMS.ue5_pbr.saturation },
    uContrast: { value: DEFAULT_PER_SHADER_PARAMS.ue5_pbr.contrast },
    uMetallic: { value: DEFAULT_PER_SHADER_PARAMS.ue5_pbr.metallic },
    uGlossiness: { value: DEFAULT_PER_SHADER_PARAMS.ue5_pbr.glossiness },
    uRimIntensity: { value: DEFAULT_PER_SHADER_PARAMS.ue5_pbr.rimIntensity },
    uShadowDepth: { value: DEFAULT_PER_SHADER_PARAMS.toon.shadowDepth },
    uSpecularIntensity: { value: DEFAULT_PER_SHADER_PARAMS.ue5_pbr.specularIntensity },
    uToonSteps: { value: DEFAULT_PER_SHADER_PARAMS.toon.toonSteps },
    uToonSoftness: { value: DEFAULT_PER_SHADER_PARAMS.toon.toonSoftness },
    uAnimeWarmth: { value: DEFAULT_PER_SHADER_PARAMS.simple_anime.animeWarmth },
    uAnimeHairSpec: { value: DEFAULT_PER_SHADER_PARAMS.simple_anime.animeHairSpec },
    uDlssSharpness: { value: DEFAULT_PER_SHADER_PARAMS.dlss5.dlssSharpness },
    uDlssClarity: { value: DEFAULT_PER_SHADER_PARAMS.dlss5.dlssClarity },
    uDlssSkinGlow: { value: DEFAULT_PER_SHADER_PARAMS.dlss5.dlssSkinGlow },
    uSssStrength: { value: DEFAULT_PER_SHADER_PARAMS.ue5_pbr.sssStrength },
    uClearcoat: { value: DEFAULT_PER_SHADER_PARAMS.ue5_pbr.clearcoat },
    uAoStrength: { value: DEFAULT_PER_SHADER_PARAMS.ue5_pbr.aoStrength },
    uExposure: { value: DEFAULT_PER_SHADER_PARAMS.ue5_pbr.exposure },
    uBodycamBeam: { value: DEFAULT_PER_SHADER_PARAMS.bodycam.bodycamBeam },
    uBodycamGrit: { value: DEFAULT_PER_SHADER_PARAMS.bodycam.bodycamGrit },
    uBodycamGrain: { value: DEFAULT_PER_SHADER_PARAMS.bodycam.bodycamGrain },
    uKeyLightColor: { value: new THREE.Color(DEFAULT_PER_SHADER_PARAMS.ue5_pbr.keyLightTint) },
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
  toon: 1.0,
  simple_anime: 2.0,
  dlss5: 3.0,
  ue5_pbr: 4.0,
  bodycam: 6.0,
  wet_clearcoat: 7.0,
  rtx_studio: 8.0,
};

function buildFragmentKernel(shaderId: ShaderId): string {
  if (shaderId === 'ue5_pbr') {
    return `
      // Calibrated UE5 Cook-Torrance PBR in linear HDR (single ACES pass handled cleanly by renderer)
      mediump float clNdotL = max(NdotL, 0.0);
      mediump float VdotH = max(dot(V, H), 0.0);
      mediump float effRough = clamp(0.64 - uGlossiness * 0.54, 0.05, 0.85);
      mediump float metal = clamp(uMetallic, 0.0, 1.0);
      mediump vec3 F0 = mix(vec3(0.04), albedo, metal);
      mediump vec3 F = mmdFresnel(VdotH, F0);
      mediump float D = mmdGGX(NdotH, effRough);
      mediump float Vis = mmdVisSmith(clNdotL, NdotV, effRough);
      mediump vec3 directSpec = (D * Vis) * F * (1.20 * uSpecularIntensity) * clNdotL;

      mediump vec3 kD = (vec3(1.0) - F) * (1.0 - metal);
      mediump vec3 irradiance = mix(vec3(0.032, 0.040, 0.062), vec3(0.13, 0.15, 0.19), vHemiMix);
      mediump vec3 envRefl = mmdStudioEnv(reflect(-V, N), effRough);
      mediump vec3 fresnelIBL = mmdFresnel(NdotV, F0) * mix(0.24, 1.0 - effRough * 0.54, edgeSoft);
      mediump float cav = mmdCavityAO(N, NdotV, uAoStrength);

      mediump vec3 directDiff = kD * albedo * (clNdotL * 0.88) * uKeyLightColor;
      mediump vec3 indirectDiff = kD * albedo * irradiance * cav;
      mediump vec3 indirectSpec = envRefl * fresnelIBL * (0.34 + uGlossiness * 0.36) * cav;
      mediump vec3 rim = uKeyLightColor * pow(1.0 - NdotV, 3.4) * uRimIntensity * 0.28 * rimMask;

      mediump vec3 col = (directDiff + directSpec * uKeyLightColor + indirectDiff + indirectSpec + rim) * uExposure;
    `;
  }

  if (shaderId === 'bodycam') {
    return `
      // Crisp Bodycam Photorealism (NO fisheye, NO blur, NO 2x2 pixel emboss): Co-Axial Chest Beam + Fresnel IBL + Clean CMOS Contrast + Fine ISO Grain
      mediump float clNdotL = max(NdotL, 0.0);
      mediump float gritAo = clamp(uAoStrength * (0.65 + 0.45 * uBodycamGrit), 0.0, 1.8);
      mediump float cav = mmdCavityAO(N, NdotV, gritAo);
      mediump float beamRough = clamp(0.48 - uGlossiness * 0.38, 0.045, 0.68);

      // Mounted co-axial chest/camera light along V (H_cam = V => NdotH_cam = NdotV)
      mediump float beamCone = pow(NdotV, 2.0) * uBodycamBeam;
      mediump float Fbeam = mmdFresnel(NdotV, vec3(0.042)).r * mix(0.26, 1.0 - beamRough * 0.45, edgeSoft);
      mediump float beamSpec = mmdGGX(NdotV, beamRough) * Fbeam * (0.24 * uSpecularIntensity * uBodycamBeam);

      // Directional key light + tactile micro-Fresnel environment reflection (sharpens eyes, hair, leather, fabric)
      mediump float VdotH = max(dot(V, H), 0.0);
      mediump float F = mmdFresnel(VdotH, vec3(0.045)).r;
      mediump float dirSpec = mmdGGX(NdotH, beamRough) * mmdVisSmith(clNdotL, NdotV, beamRough) * F * (1.18 * uSpecularIntensity) * clNdotL;
      mediump vec3 envSheen = mmdStudioEnv(reflect(-V, N), beamRough) * Fbeam * (0.20 + 0.22 * uBodycamGrit) * cav;

      // Clean natural CMOS shadow ambient (keeps darks deep without dull grey haze)
      mediump vec3 ambCol = mix(vec3(0.024, 0.028, 0.036), vec3(0.095, 0.105, 0.122), vHemiMix);
      mediump vec3 keyCol = uKeyLightColor * (clNdotL * 0.94);
      mediump vec3 beamCol = vec3(0.98, 0.99, 1.02) * (beamCone * 0.56);
      mediump vec3 rim = vec3(0.76, 0.84, 0.94) * pow(1.0 - NdotV, 3.6) * uRimIntensity * 0.26 * rimMask;

      mediump vec3 col = (albedo * (keyCol + beamCol + ambCol) * cav + uKeyLightColor * dirSpec + vec3(0.98, 0.99, 1.02) * beamSpec + envSheen + rim) * uExposure;

      // Subtle cool-shadow / neutral-highlight sensor balance (keeps skin & clothing natural, never muddy)
      mediump float colLum = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(col * vec3(0.95, 0.99, 1.04), col * vec3(1.02, 1.01, 0.99), smoothstep(0.04, 0.35, colLum));

      // High-precision fine 1x1 CMOS sensor grain only in deep shadow (zero blocky pixel artifacts)
      highp vec2 grainCoord = mod(gl_FragCoord.xy, 256.0) * 0.037 + vec2(fract(uTime * 11.3) * 19.7, fract(uTime * 7.9) * 23.1);
      highp float gHash = fract(sin(dot(grainCoord, vec2(12.9898, 78.233))) * 4375.85453);
      mediump float isoNoise = gHash - 0.5;
      mediump float darkMask = 1.0 - smoothstep(0.03, 0.30, colLum);
      col = max(vec3(0.0), col + vec3(isoNoise * (0.010 * darkMask + 0.002) * uBodycamGrain));
    `;
  }

  if (shaderId === 'wet_clearcoat') {
    return `
      // Dual-Layer Dielectric Clearcoat BRDF in linear HDR (deep wet-darkened base + mirror IOR 1.5 topcoat)
      mediump float clNdotL = max(NdotL, 0.0);
      mediump float coatStrength = clamp(uClearcoat, 0.0, 1.5);
      mediump float cav = mmdCavityAO(N, NdotV, uAoStrength);

      mediump vec3 baseIrradiance = mix(vec3(0.028, 0.035, 0.055), vec3(0.105, 0.12, 0.155), vHemiMix);
      mediump vec3 baseDiff = albedo * (clNdotL * 0.72 * uKeyLightColor + baseIrradiance) * cav;
      mediump float baseSpec = mmdGGX(NdotH, 0.42) * 0.032 * smoothstep(-0.1, 0.3, NdotL);

      mediump float coatRough = mix(0.14, 0.032, clamp(coatStrength * 0.75 + uGlossiness * 0.25, 0.0, 1.0));
      mediump float VdotH = max(dot(V, H), 0.0);
      mediump float Fcoat = mmdFresnel(VdotH, vec3(0.04)).r * clamp(coatStrength, 0.0, 1.2);
      mediump float Dcoat = mmdGGX(NdotH, coatRough);
      mediump float VisCoat = mmdVisSmith(clNdotL, NdotV, coatRough);
      mediump float coatDirect = Dcoat * VisCoat * Fcoat * (1.45 * uSpecularIntensity) * clNdotL;

      mediump vec3 refl = reflect(-V, N);
      mediump vec3 coatEnv = mmdStudioEnv(refl, coatRough);
      mediump float Fview = mmdFresnel(NdotV, vec3(0.04)).r * coatStrength * mix(0.28, 1.0, edgeSoft);
      mediump vec3 coatRefl = coatEnv * Fview * 0.72;
      mediump vec3 rim = vec3(0.78, 0.94, 1.0) * pow(1.0 - NdotV, 3.6) * uRimIntensity * 0.42 * coatStrength * rimMask;

      mediump vec3 wetBase = baseDiff * (1.0 - Fview * 0.52) + baseDiff * albedo * 0.16 * coatStrength;
      mediump vec3 col = (wetBase + albedo * baseSpec + uKeyLightColor * coatDirect + coatRefl + rim) * uExposure;
    `;
  }

  if (shaderId === 'rtx_studio') {
    return `
      // RTX GI Studio in linear HDR: Moody Sky/Stage Floor GI Bounce + Crevice AO + Sharp GGX Mirror Reflections
      mediump float clNdotL = max(NdotL, 0.0);
      mediump float cav = mmdCavityAO(N, NdotV, uAoStrength);
      mediump float effRough = clamp(0.54 - uGlossiness * 0.48, 0.04, 0.78);
      mediump float metal = clamp(uMetallic * 0.55, 0.0, 0.95);
      mediump vec3 F0 = mix(vec3(0.042), albedo, metal);
      mediump float VdotH = max(dot(V, H), 0.0);
      mediump vec3 F = mmdFresnel(VdotH, F0);
      mediump float D = mmdGGX(NdotH, effRough);
      mediump float Vis = mmdVisSmith(clNdotL, NdotV, effRough);

      mediump float upMix = vHemiMix;
      mediump float downBounce = clamp(1.0 - upMix * 1.45, 0.0, 1.0);
      mediump vec3 skyGI = mix(vec3(0.030, 0.045, 0.075), vec3(0.135, 0.16, 0.21), upMix);
      mediump vec3 floorGI = vec3(0.075, 0.045, 0.115) * downBounce * (0.45 + 0.55 * clamp(uSssStrength * 0.6, 0.2, 1.0));
      mediump vec3 totalGI = (skyGI + floorGI) * cav;

      mediump vec3 envRefl = mmdStudioEnv(reflect(-V, N), effRough);
      mediump vec3 fresnelIBL = mmdFresnel(NdotV, F0) * mix(0.24, 1.0 - effRough * 0.50, edgeSoft);
      mediump vec3 kD = (vec3(1.0) - F) * (1.0 - metal);

      mediump vec3 direct = kD * albedo * (clNdotL * 0.92) * uKeyLightColor + (D * Vis) * F * (1.3 * uSpecularIntensity) * uKeyLightColor * clNdotL;
      mediump vec3 indirect = kD * albedo * totalGI + envRefl * fresnelIBL * (0.40 + uGlossiness * 0.42) * cav;
      mediump vec3 rim = mix(vec3(0.55, 0.88, 1.0), uKeyLightColor, 0.35) * pow(1.0 - NdotV, 3.2) * uRimIntensity * 0.34 * rimMask;

      mediump vec3 col = (direct + indirect + rim) * uExposure;
    `;
  }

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

  if (shaderId === 'toon') {
    return `
      float steps = max(2.0, floor(uToonSteps + 0.5));
      float lit = clamp(NdotL * 0.5 + 0.5, 0.0, 1.0);
      float scaled = lit * steps;
      float bandIdx = floor(scaled);
      float frac = scaled - bandIdx;
      float soft = clamp(uToonSoftness, 0.015, 0.25);
      float celT = (bandIdx + smoothstep(0.5 - soft, 0.5 + soft, frac)) / steps;

      vec3 shadowTint = mix(vec3(0.28, 0.26, 0.40), vec3(0.42, 0.25, 0.27), clamp(uShadowDepth - 0.7, 0.0, 1.0));
      vec3 shadowCol = albedo * shadowTint * clamp(1.35 - uShadowDepth * 0.42, 0.45, 1.1);
      vec3 litCol = albedo * 0.88 * uKeyLightColor;
      vec3 col = mix(shadowCol, litCol, pow(celT, 0.95));

      float specThresh = 0.88 - uGlossiness * 0.24;
      float celSpec = smoothstep(specThresh - 0.04, specThresh + 0.04, NdotH) * smoothstep(0.05, 0.35, NdotL);
      col += albedo * celSpec * 0.26 * uSpecularIntensity;

      float celRim = smoothstep(0.58, 0.68, 1.0 - NdotV) * smoothstep(-0.2, 0.4, NdotL);
      col += albedo * 0.30 * celRim * uRimIntensity;
    `;
  }

  if (shaderId === 'simple_anime') {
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

  // Default: DLSS5 Shader (crisp micro-edge clarity + deep studio fill)
  return `
    float dlssEdgeFade = smoothstep(0.05, 0.28, NdotV);
    float lumaAl = dot(albedo, vec3(0.2126, 0.7152, 0.0722));
    float lumaGrad = (abs(dFdx(lumaAl)) + abs(dFdy(lumaAl))) * dlssEdgeFade;
    float edgeSharp = clamp(lumaGrad * 3.8, 0.0, 0.22) * uDlssSharpness;
    vec3 sharpAlbedo = max(vec3(0.0), albedo * (1.0 + edgeSharp - 0.12 * edgeSharp) + (albedo - vec3(lumaAl - 0.5 * lumaGrad)) * (0.22 * uDlssSharpness * dlssEdgeFade));

    float normCurv = clamp(length(fwidth(N)) * 0.65, 0.0, 0.34) * dlssEdgeFade;
    float wrapDiff = clamp((NdotL + 0.18) * 0.84745, 0.0, 1.0);
    float shadowCurve = pow(wrapDiff, mix(0.88, 1.32, clamp(uDlssClarity * 0.65, 0.0, 1.0)));

    float termArg = (NdotL + 0.04) * 2.8;
    float termGlow = exp2(-termArg * termArg * 1.442695) * (1.0 - NdotV * 0.3);
    vec3 sssTint = vec3(0.90, 0.26, 0.16) * termGlow * uDlssSkinGlow * 0.24;
    vec3 studioFill = mix(vec3(0.032, 0.040, 0.058), vec3(0.10, 0.115, 0.145), vHemiMix);

    float specSharp = mmdGGX(NdotH, max(0.075, rough * 0.60)) * 0.034;
    float nh4 = NdotH * NdotH * NdotH * NdotH;
    float nh16 = nh4 * nh4 * nh4 * nh4;
    float specSheen = nh16 * (NdotH * NdotH) * 0.075;
    float dlssSpec = (specSharp + specSheen) * uSpecularIntensity * smoothstep(-0.10, 0.3, NdotL);

    float cavity = mix(0.76, 1.0, pow(NdotV, 0.34)) * (1.0 - normCurv * 0.22 * uDlssClarity);
    float fresnel = (1.0 - NdotV) * (1.0 - NdotV) * (1.0 - NdotV);
    vec3 dlssRim = vec3(0.72, 0.88, 1.0) * fresnel * uRimIntensity * (0.30 + 0.20 * uDlssClarity) * rimMask;

    vec3 col = sharpAlbedo * (studioFill + uKeyLightColor * shadowCurve * 0.82 + sssTint) * cavity;
    col += uKeyLightColor * dlssSpec + dlssRim;
    float cl = mix(1.0, 1.18, clamp(uDlssClarity * 0.65, 0.0, 1.0));
    col = max(vec3(0.0), (col - 0.14) * cl + 0.14) * uExposure;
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

  mat.userData.shaderId = 'ue5_pbr' as ShaderId;
  mat.customProgramCacheKey = () => `mmd-opt-v16-${(mat.userData.shaderId as ShaderId) || 'ue5_pbr'}`;

  mat.onBeforeCompile = (shader) => {
    const activeShaderId: ShaderId = (mat.userData.shaderId as ShaderId) || 'ue5_pbr';

    shader.uniforms.uClothShell = { value: mat.userData.isCloth ? 1.0 : 0.0 };
    shader.uniforms.uOutfitClearance = uniforms.uOutfitClearance;
    shader.uniforms.uHideInnerBody = uniforms.uHideInnerBody;
    shader.uniforms.uChestCenter = uniforms.uChestCenter;
    shader.uniforms.uChestOffset = uniforms.uChestOffset;
    shader.uniforms.uChestOffsetL = uniforms.uChestOffsetL;
    shader.uniforms.uChestOffsetR = uniforms.uChestOffsetR;
    shader.uniforms.uChestWaveL = uniforms.uChestWaveL;
    shader.uniforms.uChestWaveR = uniforms.uChestWaveR;
    shader.uniforms.uHipCenter = uniforms.uHipCenter;
    shader.uniforms.uHipOffset = uniforms.uHipOffset;
    shader.uniforms.uHipOffsetL = uniforms.uHipOffsetL;
    shader.uniforms.uHipOffsetR = uniforms.uHipOffsetR;
    shader.uniforms.uHipWaveL = uniforms.uHipWaveL;
    shader.uniforms.uHipWaveR = uniforms.uHipWaveR;
    shader.uniforms.uThighOffsetL = uniforms.uThighOffsetL;
    shader.uniforms.uThighOffsetR = uniforms.uThighOffsetR;
    shader.uniforms.uBellyOffset = uniforms.uBellyOffset;
    shader.uniforms.uJiggleRadius = uniforms.uJiggleRadius;
    shader.uniforms.uUseVertexChest = uniforms.uUseVertexChest;
    shader.uniforms.uUseVertexHip = uniforms.uUseVertexHip;
    shader.uniforms.uUseVertexThigh = uniforms.uUseVertexThigh;
    shader.uniforms.uUseVertexBelly = uniforms.uUseVertexBelly;
    shader.uniforms.uZZZSquashVolume = uniforms.uZZZSquashVolume;

    shader.uniforms.uModelHeight = uniforms.uModelHeight;
    shader.uniforms.uBoobCenter = uniforms.uBoobCenter;
    shader.uniforms.uBoobSize = uniforms.uBoobSize;
    shader.uniforms.uAssCenter = uniforms.uAssCenter;
    shader.uniforms.uAssSize = uniforms.uAssSize;
    shader.uniforms.uThighBounds = uniforms.uThighBounds;
    shader.uniforms.uThighSize = uniforms.uThighSize;

    shader.uniforms.uShaderMode = uniforms.uShaderMode;
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uSaturation = uniforms.uSaturation;
    shader.uniforms.uContrast = uniforms.uContrast;
    shader.uniforms.uMetallic = uniforms.uMetallic;
    shader.uniforms.uGlossiness = uniforms.uGlossiness;
    shader.uniforms.uRimIntensity = uniforms.uRimIntensity;
    shader.uniforms.uShadowDepth = uniforms.uShadowDepth;
    shader.uniforms.uSpecularIntensity = uniforms.uSpecularIntensity;
    shader.uniforms.uToonSteps = uniforms.uToonSteps;
    shader.uniforms.uToonSoftness = uniforms.uToonSoftness;
    shader.uniforms.uAnimeWarmth = uniforms.uAnimeWarmth;
    shader.uniforms.uAnimeHairSpec = uniforms.uAnimeHairSpec;
    shader.uniforms.uDlssSharpness = uniforms.uDlssSharpness;
    shader.uniforms.uDlssClarity = uniforms.uDlssClarity;
    shader.uniforms.uDlssSkinGlow = uniforms.uDlssSkinGlow;
    shader.uniforms.uSssStrength = uniforms.uSssStrength;
    shader.uniforms.uClearcoat = uniforms.uClearcoat;
    shader.uniforms.uAoStrength = uniforms.uAoStrength;
    shader.uniforms.uExposure = uniforms.uExposure;
    shader.uniforms.uBodycamBeam = uniforms.uBodycamBeam;
    shader.uniforms.uBodycamGrit = uniforms.uBodycamGrit;
    shader.uniforms.uBodycamGrain = uniforms.uBodycamGrain;
    shader.uniforms.uKeyLightColor = uniforms.uKeyLightColor;
    shader.uniforms.uLightDir = uniforms.uLightDir;
    shader.uniforms.uLightDirView = uniforms.uLightDirView;

    shader.vertexShader = `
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
      varying float vHemiMix;
      varying float vBodyCover;
    ` + shader.vertexShader;

    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `
      #include <begin_vertex>
      float hScale = max(0.25, uModelHeight * 0.60241);
      float coverB = 0.0;
      float coverA = 0.0;

      // Clean Model Size Proportions (Boob, Ass, Thigh) with Outfit Clearance
      // --- BOOB PROPORTIONS ---
      {
        float sideSignB = transformed.x >= 0.0 ? 1.0 : -1.0;
        vec3 bCenter = vec3(sideSignB * uBoobCenter.x, uBoobCenter.y, uBoobCenter.z);
        vec3 toVertB = transformed - bCenter;
        float distB = length(toVertB);
        
        float rMaxB = 0.15 * hScale;
        float radialB = 1.0 - smoothstep(0.01 * hScale, rMaxB, distB);
        float frontMaskB = smoothstep(-0.04 * hScale, 0.03 * hScale, toVertB.z);
        
        // Strict vertical height gate: keeps head, face, neck, and shoulders 100% untouched
        float vertMaskB = smoothstep(uBoobCenter.y - 0.22 * hScale, uBoobCenter.y - 0.12 * hScale, transformed.y)
                        * (1.0 - smoothstep(uBoobCenter.y - 0.02 * hScale, uBoobCenter.y + 0.10 * hScale, transformed.y));
        
        float weightB = radialB * frontMaskB * vertMaskB;

        // Mask Inner Body strictly for the deep central cup core (underneath bra), NEVER the upper cleavage or neckline
        float cupInnerY = smoothstep(uBoobCenter.y - 0.18 * hScale, uBoobCenter.y - 0.10 * hScale, transformed.y)
                        * (1.0 - smoothstep(uBoobCenter.y - 0.04 * hScale, uBoobCenter.y - 0.01 * hScale, transformed.y));
        float cupDepth = smoothstep(0.012 * hScale, 0.038 * hScale, toVertB.z);
        coverB = radialB * cupInnerY * cupDepth;

        if (abs(uBoobSize - 1.0) > 0.005) {
          float deltaB = uBoobSize - 1.0; // Positive = larger, Negative = smaller
          vec3 pushDirB = normalize(toVertB + vec3(0.0, 0.0, 0.02 * hScale));
          float scaleMultB = (uClothShell > 0.5 && deltaB > 0.0) ? 0.145 : 0.12;
          transformed += pushDirB * (deltaB * scaleMultB * hScale * weightB);
        }

        // Method 1: Auto-Push Normal with adjustable Outfit Clearance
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

        // Mask Inner Body strictly for deep glute core under shorts/skirt, never waist or lower back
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

        // Method 1: Auto-Push Normal with adjustable Outfit Clearance
        if (uClothShell > 0.5 && weightA > 0.01) {
          float deltaA = max(0.0, uAssSize - 1.0);
          float clearMult = max(0.0, uOutfitClearance);
          float normalPushA = (deltaA * 0.018 + (clearMult - 1.0) * 0.012) * hScale * weightA;
          transformed += normal * normalPushA;
        }
      }
      vBodyCover = max(coverB, coverA);

      // Method 2: Inner Body Tuck (tucks skin inward underneath clothes with ZERO holes or see-through gaps)
      if (uHideInnerBody > 0.5 && uClothShell < 0.5 && vBodyCover > 0.01) {
        transformed -= normal * (vBodyCover * 0.022 * hScale);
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

        // Method 1: Auto-Push Normal with adjustable Outfit Clearance
        if (uClothShell > 0.5 && weightT > 0.01) {
          float deltaT = max(0.0, uThighSize - 1.0);
          float clearMult = max(0.0, uOutfitClearance);
          float normalPushT = (deltaT * 0.015 + (clearMult - 1.0) * 0.010) * hScale * weightT;
          transformed += normal * normalPushT;
        }
      }

      // 2. ZZZ Hybrid Dual-Layer Deformation:
      //    Incompressible Poisson Volume Preservation (1/sqrt(S)) + SDF Capsule Colliders + Apex Phase-Lag Wave
      float zzzSquash = uZZZSquashVolume.x;
      float zzzVol = uZZZSquashVolume.y;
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

        // Ribcage SDF collision guard: smoothly clamp backward slam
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

        // Pelvis/sacrum SDF guard: clamp inward displacement against pelvis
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
      `
    );

    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      `
      #include <project_vertex>
      vHemiMix = clamp(normalize(mat3(modelMatrix) * objectNormal).y * 0.5 + 0.5, 0.0, 1.0);
      `
    );

    shader.fragmentShader = `
      uniform float uTime;
      uniform float uSaturation;
      uniform float uContrast;
      uniform float uMetallic;
      uniform float uGlossiness;
      uniform float uRimIntensity;
      uniform float uShadowDepth;
      uniform float uSpecularIntensity;
      uniform float uToonSteps;
      uniform float uToonSoftness;
      uniform float uAnimeWarmth;
      uniform float uAnimeHairSpec;
      uniform float uDlssSharpness;
      uniform float uDlssClarity;
      uniform float uDlssSkinGlow;
      uniform float uSssStrength;
      uniform float uClearcoat;
      uniform float uAoStrength;
      uniform float uExposure;
      uniform float uBodycamBeam;
      uniform float uBodycamGrit;
      uniform float uBodycamGrain;
      uniform vec3 uKeyLightColor;
      uniform vec3 uLightDirView;
      uniform float uClothShell;
      uniform float uHideInnerBody;
      varying float vHemiMix;
      varying float vBodyCover;

      mediump float mmdGGX(mediump float NdotH, mediump float rough) {
        highp float a = max(rough, 0.075);
        a = a * a;
        highp float a2 = a * a;
        highp float d = NdotH * NdotH * (a2 - 1.0) + 1.0;
        return float(min(18.0, a2 / max(0.002, 3.14159265 * d * d)));
      }

      mediump float mmdVisSmith(mediump float NdotL, mediump float NdotV, mediump float rough) {
        highp float a = max(rough, 0.075);
        a = a * a;
        highp float nv = max(NdotV, 0.04);
        highp float nl = max(NdotL, 0.0);
        highp float ggxV = nl * (nv * (1.0 - a) + a);
        highp float ggxL = nv * (nl * (1.0 - a) + a);
        return float(min(5.0, 0.5 / max(0.018, ggxV + ggxL)));
      }

      mediump vec3 mmdFresnel(mediump float cosTheta, mediump vec3 F0) {
        mediump float m = 1.0 - clamp(cosTheta, 0.0, 1.0);
        mediump float m2 = m * m;
        return F0 + (1.0 - F0) * (m2 * m2 * m);
      }

      mediump vec3 mmdACES(mediump vec3 x) {
        mediump vec3 c = max(x, vec3(0.0));
        return clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0);
      }

      mediump float mmdCavityAO(mediump vec3 N, mediump float NdotV, mediump float aoStrength) {
        mediump float derivFade = smoothstep(0.05, 0.28, NdotV);
        mediump float curv = clamp(length(fwidth(N)) * 0.58, 0.0, 0.34) * derivFade;
        mediump float grazingOcc = mix(0.76, 1.0, pow(NdotV, 0.28));
        return clamp(grazingOcc * (1.0 - curv * 0.42 * aoStrength), 0.48, 1.0);
      }

      mediump vec3 mmdStudioEnv(mediump vec3 refl, mediump float rough) {
        mediump float horizon = smoothstep(-0.32, 0.72, refl.y);
        mediump vec3 floorSky = mix(vec3(0.11, 0.14, 0.22), vec3(0.58, 0.68, 0.84), horizon);
        mediump float softbox = smoothstep(0.55 - rough * 0.25, 0.92, refl.y) * smoothstep(0.65, 0.12, abs(refl.x));
        mediump float sidePanel = smoothstep(0.35, 0.85, refl.x) * smoothstep(-0.2, 0.5, refl.y) * (1.0 - rough * 0.6);
        return floorSky + vec3(1.15, 1.08, 0.98) * softbox + vec3(0.28, 0.42, 0.62) * sidePanel;
      }
    ` + shader.fragmentShader;

    // Bypass Three.js multi-light PBR + CubeUV IBL + PCF self-shadow sampling (massive mobile GPU speedup!)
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

      mediump float edgeSoft = smoothstep(0.015, 0.16, NdotV);
      mediump float rimMask = mix(0.28, 1.0, smoothstep(0.008, 0.11, NdotV));

      mediump vec3 albedo = diffuseColor.rgb;
      mediump float rough = clamp(0.68 - uGlossiness * 0.58, 0.075, 0.88);
      ${kernelCode}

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

export function applyShaderPresetToModel(
  model: LoadedMMDModel,
  shaderId: ShaderId,
  params: ShaderParams,
  uniforms: JiggleShaderUniforms
) {
  const modeCode = SHADER_MODE_MAP[shaderId] ?? 4.0;

  const azRad = ((params.lightAzimuth ?? 32) * Math.PI) / 180;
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
  uniforms.uShadowDepth.value = params.shadowDepth;
  uniforms.uSpecularIntensity.value = params.specularIntensity;
  uniforms.uToonSteps.value = params.toonSteps;
  uniforms.uToonSoftness.value = params.toonSoftness;
  uniforms.uAnimeWarmth.value = params.animeWarmth;
  uniforms.uAnimeHairSpec.value = params.animeHairSpec;
  uniforms.uDlssSharpness.value = params.dlssSharpness;
  uniforms.uDlssClarity.value = params.dlssClarity;
  uniforms.uDlssSkinGlow.value = params.dlssSkinGlow;
  uniforms.uSssStrength.value = params.sssStrength ?? DEFAULT_SHADER_PARAMS.sssStrength;
  uniforms.uClearcoat.value = params.clearcoat ?? DEFAULT_SHADER_PARAMS.clearcoat;
  uniforms.uAoStrength.value = params.aoStrength ?? DEFAULT_SHADER_PARAMS.aoStrength;
  uniforms.uExposure.value = params.exposure ?? DEFAULT_SHADER_PARAMS.exposure;
  uniforms.uBodycamBeam.value = params.bodycamBeam ?? DEFAULT_PER_SHADER_PARAMS.bodycam.bodycamBeam;
  uniforms.uBodycamGrit.value = params.bodycamGrit ?? DEFAULT_PER_SHADER_PARAMS.bodycam.bodycamGrit;
  uniforms.uBodycamGrain.value = params.bodycamGrain ?? DEFAULT_PER_SHADER_PARAMS.bodycam.bodycamGrain;
  uniforms.uKeyLightColor.value.set(params.keyLightTint || '#fff5ea');

  const useIBL = shaderId === 'metallic' || shaderId === 'ue5_pbr' || shaderId === 'rtx_studio';

  model.originalMaterials.forEach((orig, mat) => {
    const std = mat as THREE.MeshStandardMaterial;
    if (!std.isMeshStandardMaterial) return;

    if (std.userData.shaderId !== shaderId) {
      std.userData.shaderId = shaderId;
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
}
