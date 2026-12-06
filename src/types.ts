import * as THREE from 'three';

export type ShaderId = 'metallic' | 'simple_anime';

export interface ShaderPresetInfo {
  id: ShaderId;
  name: string;
  badge: string;
  summary: string;
  swatch: string;
}

export interface ShaderParams {
  saturation: number;
  contrast: number;
  lightAzimuth: number;
  lightElevation: number;        // 10 to 85 degrees light height
  keyLightTint: string;          // Hex tint for key studio light
  rimIntensity: number;
  glossiness: number;
  specularIntensity: number;
  // Metallic Shader settings
  metallic: number;
  // Simple Anime Shader settings
  animeWarmth: number;           // 0.0 to 1.5 warm skin/fill lift
  animeHairSpec: number;         // 0.0 to 1.8 anime specular ribbon
  animeOutlineEnabled: boolean;  // Toggle black outlines on model ON/OFF
  animeOutlineWidth: number;     // 0.4 to 2.4 outline thickness scale
}

export type ZZZPresetId =
  | 'zzz_signature'
  | 'soft_bouncy'
  | 'athletic_tight'
  | 'heavy_gelatin'
  | 'turnaround_max';

export type ZZZPartKey =
  | 'boobs'
  | 'ass'
  | 'thighs'
  | 'belly'
  | 'hair'
  | 'skirt'
  | 'arms'
  | 'head';

export interface ZZZPartOverride {
  enabled: boolean;
  intensity: number; // 0.20 to 2.00 per-zone multiplier
  locked?: boolean;
}

export type JigglePartToggles = Record<ZZZPartKey, ZZZPartOverride>;

export type TapJiggleZone =
  | 'chest_l'
  | 'chest_r'
  | 'chest'
  | 'ass_l'
  | 'ass_r'
  | 'hips'
  | 'thigh_l'
  | 'thigh_r'
  | 'belly'
  | 'arm_l'
  | 'arm_r'
  | 'head'
  | 'all';

export interface ZZZPhysicsConfig {
  enabled: boolean;
  presetId: ZZZPresetId;
  // Group 1: Core ZZZ Solver & Motion Rails (5 properties)
  stiffness: number;       // 01: 1.0 - 8.0 spring tension / Hz rate
  damping: number;         // 02: 0.04 - 0.85 Rayleigh energy dissipation
  inertia: number;         // 03: 0.0 - 2.5 skeleton momentum transfer
  impactSnap: number;      // 04: 0.0 - 2.5 asymmetric ZZZ directional recoil punch
  railClamp: number;       // 05: 0.2 - 1.5 combat rail limiter against over-stretch/clipping
  // Group 2: Volume & Squash-Stretch Deformation (4 properties)
  squashStretch: number;   // 06: 0.0 - 2.0 axial elongation/compression
  volumePreserve: number;  // 07: 0.0 - 1.5 Poisson Jacobian bulge (1 / sqrt(S))
  gravitySag: number;      // 08: 0.0 - 1.6 downward gravity droop & teardrop weight
  softnessWave: number;    // 09: 0.0 - 2.5 secondary apex ripple phase lag
  // Group 3: Body Zone Bounce & Recoil (6 properties)
  chestBounce: number;     // 10: 0.0 - 2.5 bilateral chest bounce & cleavage compression
  chestRecoil: number;     // 11: 0.5 - 2.0 chest snapback speed multiplier
  gluteBounce: number;     // 12: 0.0 - 2.5 bilateral glute inertia & hip sway
  gluteRecoil: number;     // 13: 0.5 - 2.0 glute crisp return multiplier
  thighWave: number;       // 14: 0.0 - 2.4 step-impact thigh soft-flesh wave
  bellySquish: number;     // 15: 0.0 - 2.2 torso breathing & landing compression
  // Group 4: Hair, Cloth, Colliders & Stage Forces (5 properties)
  hairFlow: number;        // 16: 0.0 - 2.4 Kawaii-style hair & twin-tail chain swing
  skirtFlare: number;      // 17: 0.0 - 2.4 skirt, ribbon & cloth drape swing
  centrifugalWhip: number; // 18: 0.0 - 2.5 spin angular whip outward throw
  colliderMargin: number;  // 19: 0.0 - 1.5 ribcage/pelvis self-collider pushout margin
  windGust: number;        // 20: 0.0 - 2.5 stage wind gust turbulence
  // Per-Part Enable + Intensity Overrides
  parts: JigglePartToggles;
}

export interface ZZZCustomPreset {
  id: string;
  name: string;
  basedOn: ZZZPresetId;
  config: ZZZPhysicsConfig;
  createdAt: number;
}

export type PhysicsEngineMode = 'zzz_120fps' | 'softbody_50';

export type SecondJigglePresetId =
  | 'silk_smooth'
  | 'ultra_jelly'
  | 'anime_bounce'
  | 'heavy_realism'
  | 'dancer_tight';

export interface SecondJiggleConfig {
  enabled: boolean;
  presetId: SecondJigglePresetId;
  // Group 1: Core Spring & Solver Dynamics (8 properties)
  masterStrength: number;
  baseFrequency: number;
  dampingRatio: number;
  linearSensitivity: number;
  angularSensitivity: number;
  transientPunch: number;
  substepPrecision: number;
  maxDisplacement: number;
  // Group 2: Anisotropy & Tissue Mechanics (7 properties)
  verticalStiffnessRatio: number;
  horizontalStiffnessRatio: number;
  depthStiffnessRatio: number;
  squashStretchGain: number;
  poissonVolumeBulge: number;
  gravityWeight: number;
  reboundAsymmetry: number;
  // Group 3: Chest / Bust Multi-Axis & Phase (8 properties)
  chestBounce: number;
  chestDamping: number;
  chestSwayLateral: number;
  chestCleavagePinch: number;
  chestUpwardLiftBias: number;
  chestPhaseOffset: number;
  chestRippleAmp: number;
  chestRippleFreq: number;
  // Group 4: Glutes / Hips / Pelvis Coupling (8 properties)
  gluteBounce: number;
  gluteDamping: number;
  gluteSpreadX: number;
  gluteStepImpact: number;
  gluteRippleAmp: number;
  pelvisCounterSway: number;
  waistTwistInertia: number;
  gluteGravityPull: number;
  // Group 5: Thighs & Belly Breathing / Core (6 properties)
  thighSoftness: number;
  thighStepShock: number;
  thighVolumeBulge: number;
  bellyJiggle: number;
  bellyBreathDepth: number;
  bellyBreathRate: number;
  // Group 6: Hair, Skirt, Sleeves & Head Follow-Through (7 properties)
  hairFlow: number;
  hairChainLag: number;
  hairAirDrag: number;
  skirtFlare: number;
  skirtCentrifugal: number;
  armFollowThrough: number;
  headFollowThrough: number;
  // Group 7: Colliders, Environment & Touch Forces (6 properties)
  chestColliderCushion: number;
  hipColliderCushion: number;
  skirtLegCollision: number;
  windTurbulence: number;
  touchPokePower: number;
  cameraSwipeInertia: number;
  // Per-Part Enable + Intensity Overrides
  parts: JigglePartToggles;
}

export interface SecondJiggleCustomPreset {
  id: string;
  name: string;
  basedOn: SecondJigglePresetId;
  config: SecondJiggleConfig;
  createdAt: number;
}

export interface UserPhysicsVault {
  version: number;
  updatedAt: number;
  physicsEngineMode: PhysicsEngineMode;
  zzzPhysics: ZZZPhysicsConfig;
  secondPhysics: SecondJiggleConfig;
  zzzCustomPresets: ZZZCustomPreset[];
  secondCustomPresets: SecondJiggleCustomPreset[];
}

export type VideoResolutionOption = '720p' | '1080p' | 'native';
export type VideoFpsOption = 30 | 60;

export interface StudioAppSettings {
  version: number;
  updatedAt: number;
  shaderId: ShaderId;
  shaderSettings: Record<ShaderId, ShaderParams>;
  backdrop: StageBackdrop;
  showGrid: boolean;
  showAxes: boolean;
  shadowsEnabled: boolean;
  fogEnabled: boolean;
  physicsFrozen: boolean;
  cameraMode: CameraViewMode;
  cameraFov: number;
  followActiveChar: boolean;
  autoCenterMode: AutoCenterMode;
  autoOrbit360: boolean;
  cameraPresets: Record<CameraPreset, CameraPresetConfig>;
  camKeyframes: CustomCameraKeyframe[];
  perfMode: PerformanceMode;
  maxDprFpsLock: number;
  audioVolume: number;
  audioMuted: boolean;
  audioOffset: number;
  lipSync: boolean;
  studioBeatEnabled: boolean;
  eyeTracking: boolean;
  autoBlink: boolean;
  videoResolution: VideoResolutionOption;
  videoFps: VideoFpsOption;
  transparentSnapshot: boolean;
  showFreeViewHud: boolean;
  showFloatingPause: boolean;
  activeTab?: DockTab;
  dockCollapsed?: boolean;
  playbackSpeed?: number;
  loopPlayback?: boolean;
  uiSettings: UiHudSettings;
  stageSettings: StageSettings;
  vmdCameraSettings?: VmdCameraSettings;
}

export interface VmdCameraSettings {
  followChar: boolean;
  heightOffsetY: number;
  distanceScale: number;
  timeOffsetSec: number;
}

export const DEFAULT_VMD_CAMERA_SETTINGS: VmdCameraSettings = {
  followChar: true,
  heightOffsetY: 0,
  distanceScale: 1.0,
  timeOffsetSec: 0,
};

export interface FullStudioSettingsBackup extends UserPhysicsVault {
  studioSettings: StudioAppSettings;
}

export interface BonePoseOffset {
  rx: number;
  ry: number;
  rz: number;
}

export interface PMXIKLink {
  index: number;
  enabled?: boolean;
  limitation?: THREE.Vector3;
  rotationMin?: THREE.Vector3;
  rotationMax?: THREE.Vector3;
}

export interface PMXIKData {
  target: number;
  effector: number;
  iteration: number;
  maxAngle: number;
  links: PMXIKLink[];
}

export interface PMXGrantData {
  boneIndex: number;
  parentIndex: number;
  ratio: number;
  grantRotation: boolean;
  grantTranslation: boolean;
  localGrant?: boolean;
  layer?: number;
}

export interface ModelPartInfo {
  id: string;
  materialIndex: number;
  meshIndex: number;
  rawName: string;
  name: string;
  category: 'clothing' | 'hair' | 'accessory' | 'body' | 'face';
  visible: boolean;
}

export interface ModelAnatomyBounds {
  minY: number;
  chestCenterY: number;
  chestCenterZ: number;
  chestHalfX: number;
  hipCenterY: number;
  hipCenterZ: number;
  hipHalfX: number;
  thighTopY: number;
  kneeY: number;
  thighHalfX: number;
  thighCenterZ: number;
}

export interface BodyProportions {
  boobSize: number;   // 0.50 to 2.20, default 1.0
  assSize: number;    // 0.50 to 2.20, default 1.0
  thighSize: number;  // 0.50 to 2.00, default 1.0
  outfitClearance?: number; // 0.50 to 2.50, default 1.0 (Air cushion clearance)
  hideInnerBody?: boolean;  // Method 2: Mask skin under clothes (true = invisible inner body)
}

export interface SavedModelState {
  key: string; // cacheId or builtin:<variant> or name:<name>
  modelName: string;
  proportions: BodyProportions;
  partVisibility: Record<string, boolean>;
  poseOverrides: Record<string, BonePoseOffset>;
  morphOverrides: Record<string, number>;
  posX: number;
  posY?: number;
  posZ: number;
  rotationY: number;
  scale?: number;
  visible?: boolean;
  shaderId?: ShaderId;
  shaderParams?: ShaderParams;
  backdrop?: StageBackdrop;
  zzzPhysics?: ZZZPhysicsConfig;
  secondJigglePhysics?: SecondJiggleConfig;
  physicsEngineMode?: PhysicsEngineMode;
  savedAt: number;
}

export interface SceneCharacterSummary {
  id: string;
  name: string;
  source: 'builtin' | 'pmx' | 'pmd';
  saveKey: string;
  posX: number;
  posY: number;
  posZ: number;
  rotationY: number;
  scale: number;
  visible: boolean;
  vertexCount: number;
  triangleCount: number;
  boneCount: number;
  proportions: BodyProportions;
}

export type StageInteractionMode = 'jiggle' | 'move_xz' | 'rotate_y';

export type CastFormation = 'solo' | 'duo' | 'trio_v' | 'lineup' | 'circle';

export type ExtendedPosePreset = 'idle' | 'model_pose' | 'hip_sway' | 'sit' | 'jump' | 't_pose';

export type MorphQuickPreset = 'smile' | 'wink' | 'surprised' | 'shy' | 'neutral';

export type LightPresetTint = 'warm' | 'daylight' | 'cyan' | 'magenta' | 'sunset';

export type BuiltinMotionPreset = 'model_walk';

export interface LoadedMMDModel {
  id: string;
  name: string;
  source: 'builtin' | 'pmx' | 'pmd';
  builtinVariant?: 'aria_idol' | 'luna_cyber';
  cacheId?: string;
  root: THREE.Group;
  skinnedMeshes: THREE.SkinnedMesh[];
  bones: THREE.Bone[];
  boneNames: string[];
  morphNames: string[];
  parts: ModelPartInfo[];
  iks: PMXIKData[];
  grants: PMXGrantData[];
  movableBones: Set<THREE.Bone>;
  vertexCount: number;
  triangleCount: number;
  materialCount: number;
  chestCenterY: number;
  hipCenterY: number;
  modelHeight: number;
  baseY: number;
  anatomy: ModelAnatomyBounds;
  originalMaterials: Map<THREE.Material, {
    color: THREE.Color;
    map: THREE.Texture | null;
    emissive: THREE.Color;
    transparent: boolean;
    opacity: number;
    alphaTest: number;
    side: THREE.Side;
    roughness: number;
    metalness: number;
  }>;
}

export interface VMDBoneKeyframe {
  boneName: string;
  frame: number;
  position: [number, number, number];
  quaternion: [number, number, number, number];
}

export interface VMDMorphKeyframe {
  morphName: string;
  frame: number;
  weight: number;
}

export interface VMDCameraKeyframe {
  frame: number;
  distance: number;
  position: [number, number, number];
  rotation: [number, number, number];
  fov: number;
  perspective: boolean;
  interp?: Uint8Array;
}

export interface ParsedVMD {
  id: string;
  name: string;
  modelName: string;
  cacheId?: string;
  builtinPreset?: BuiltinMotionPreset;
  duration: number;
  boneFrames: Map<string, VMDBoneKeyframe[]>;
  morphFrames: Map<string, VMDMorphKeyframe[]>;
  cameraFrames: VMDCameraKeyframe[];
  ikEnableFrames?: Map<string, { frame: number; enabled: boolean }[]>;
  hasCamera: boolean;
  hasFootIKMotion: boolean;
}

export interface ImportedAudioTrack {
  id: string;
  name: string;
  url: string;
  duration: number;
  isProcedural?: boolean;
}

export interface LoadedMMDStage {
  id: string;
  name: string;
  source: 'builtin' | 'pmx' | 'pmd' | 'custom';
  cacheId?: string;
  root: THREE.Group;
  meshes: (THREE.Mesh | THREE.SkinnedMesh)[];
  materials: THREE.Material[];
  parts: ModelPartInfo[];
  vertexCount: number;
  triangleCount: number;
  posX: number;
  posY: number;
  posZ: number;
  rotationY: number;
  scale: number;
  visible: boolean;
  hideDefaultFloor: boolean;
  hideDefaultGrid: boolean;
  stageShadows: boolean;
  originalMaterials: Map<THREE.Material, {
    color: THREE.Color;
    map: THREE.Texture | null;
    emissive: THREE.Color;
    transparent: boolean;
    opacity: number;
    alphaTest: number;
    side: THREE.Side;
    roughness: number;
    metalness: number;
  }>;
}

export type FloorShaderMode =
  | 'default'
  | 'cyber_pulse'
  | 'mirror_gloss'
  | 'holo_grid'
  | 'velvet_matte'
  | 'disco_wave';

export type SkyboxPreset =
  | 'auto'
  | 'cosmic_nebula'
  | 'tokyo_midnight'
  | 'sakura_twilight'
  | 'cyber_horizon'
  | 'golden_sunset'
  | 'aurora_borealis'
  | 'crimson_eclipse'
  | 'pastel_dream'
  | 'emerald_mist'
  | 'off';

export type NeonLineColorPreset =
  | 'electric_blue'
  | 'cyan'
  | 'magenta'
  | 'gold'
  | 'emerald'
  | 'rainbow';

export interface StageSettings {
  activeStageId: string | null;
  stageName: string | null;
  visible: boolean;
  posX: number;
  posY: number;
  posZ: number;
  rotationY: number;
  scale: number;
  hideDefaultFloor: boolean;
  hideDefaultGrid: boolean;
  stageShadows: boolean;
  floorShaderMode: FloorShaderMode;
  floorShaderIntensity: number;
  floorReflection: boolean;
  floorReflectionStrength: number;
  skyboxPreset: SkyboxPreset;
  skyboxBrightness: number;
  skyboxRotation: number;
  neonLinesEnabled: boolean;
  neonLinesColor: NeonLineColorPreset;
  neonLinesSpeed: number;
  neonLinesGlow: number;
  hiddenBuiltinStageIds: string[];
}

export const DEFAULT_STAGE_SETTINGS: StageSettings = {
  activeStageId: null,
  stageName: null,
  visible: true,
  posX: 0,
  posY: 0,
  posZ: 0,
  rotationY: 0,
  scale: 1.0,
  hideDefaultFloor: true,
  hideDefaultGrid: false,
  stageShadows: true,
  floorShaderMode: 'default',
  floorShaderIntensity: 1.0,
  floorReflection: true,
  floorReflectionStrength: 0.55,
  skyboxPreset: 'auto',
  skyboxBrightness: 1.0,
  skyboxRotation: 0,
  neonLinesEnabled: true,
  neonLinesColor: 'electric_blue',
  neonLinesSpeed: 1.2,
  neonLinesGlow: 1.2,
  hiddenBuiltinStageIds: [],
};

export type BuiltinStagePreset =
  | 'cyber_arena'
  | 'idol_concert'
  | 'idol_sakura_shrine'
  | 'idol_prism_crystal'
  | 'idol_starlight_rooftop'
  | 'idol_neon_shibuya'
  | 'idol_galaxy_orbit'
  | 'idol_golden_opera'
  | 'idol_candy_pop'
  | 'idol_gothic_moon'
  | 'idol_sunset_beach'
  | 'idol_matsuri_lantern'
  | 'idol_holo_matrix'
  | 'idol_arctic_aurora'
  | 'idol_cyber_mecha'
  | 'idol_angelic_cloud'
  | 'idol_velvet_jazz'
  | 'idol_bamboo_zen'
  | 'idol_steampunk_clock'
  | 'idol_ocean_aquarium'
  | 'idol_fire_volcano'
  | 'idol_pastel_carousel'
  | 'idol_mirror_labyrinth'
  | 'idol_retro_arcade'
  | 'idol_autumn_maple'
  | 'idol_winter_snowglobe'
  | 'idol_egypt_solar'
  | 'idol_cyber_train'
  | 'idol_flower_meadow'
  | 'idol_lightning_storm'
  | 'idol_royal_chess'
  | 'idol_cherry_cafeteria'
  | 'idol_samurai_dojo'
  | 'idol_space_shuttle'
  | 'idol_fairy_forest'
  | 'idol_disco_fever'
  | 'idol_pyramid_laser'
  | 'idol_pirate_galleon'
  | 'idol_butterfly_sanctuary'
  | 'idol_viking_hall'
  | 'idol_library_arcane'
  | 'idol_desert_oasis'
  | 'idol_circuit_racer'
  | 'idol_bamboo_waterfall'
  | 'idol_clocktower_night'
  | 'idol_emerald_gazebo';

export interface BuiltinStageCatalogItem {
  preset: BuiltinStagePreset;
  stageId: string;
  name: string;
  shortName: string;
  accentHex: string;
  category: 'arena' | 'idol';
}

export interface CachedAssetEntry {
  id: string;
  name: string;
  kind: 'model' | 'motion' | 'audio' | 'stage';
  sizeBytes: number;
  createdAt: number;
}

export type DockTab = 'import' | 'stages' | 'physics' | 'shaders' | 'fps_boost' | 'editor' | 'ui' | 'export';

export type UiThemePresetId =
  | 'cyber_neon'
  | 'crystal_clear'
  | 'obsidian_glass'
  | 'sakura_glow'
  | 'stealth_minimal';

export interface UiHudSettings {
  presetId: UiThemePresetId;
  textColor: string;
  accentColor: string;
  secondaryColor: string;
  textGlow: number;
  textShadowDepth: number;
  neonStrength: number;
  panelBgOpacity: number;
  panelBgColor: string;
  panelBlur: number;
  borderOpacity: number;
  panelRadius: number;
  hudScale: number;
  floatingPauseOpacity: number;
  neonPulseEnabled: boolean;
  neonPulseSpeed: number;
  rgbEnabled: boolean;
  rgbUseCustom: boolean;
  rgbCustomColors: string[];
  rgbSpeed: number;
  rgbTextEnabled: boolean;
  showTopStats: boolean;
}

export type StageBackdrop =
  | 'idol_concert'
  | 'cyberpunk_arena'
  | 'sakura_shrine'
  | 'obsidian'
  | 'studio_grid'
  | 'midnight_cyclorama'
  | 'transparent_dark';

export type StageParticleMode = 'sakura' | 'neon_embers' | 'confetti' | 'none';

export interface StageEnvironmentSettings {
  backdrop: StageBackdrop;
  particles: StageParticleMode;
  audioReactiveLights: boolean;
  floorMirror: boolean;
  windStrength: number;
  windDirection: number;
  autoDirectorCamera: boolean;
}

export interface GazeAndExpressionSettings {
  eyeTracking: boolean;
  autoBlink: boolean;
  spontaneousSmile: boolean;
  manualSmileWeight: number;
  manualWink: boolean;
  manualBlush: number;
}

export type CameraViewMode = 'free360' | 'vmd';

export type CameraParentBone = 'off' | 'head' | 'chest' | 'hips' | 'hand_l' | 'hand_r';

export type CameraPreset =
  | 'front'
  | 'back'
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'ass'
  | 'boob'
  | 'under';

export interface CameraPresetConfig {
  id: CameraPreset;
  label: string;
  yawDeg: number;
  pitchDeg: number;
  distance: number;
  targetYFrac: number;
  targetOffsetX: number;
  fov: number;
}

export type CameraCreatorMode = 'simple' | 'advanced';

export type CameraKeyframeCurve = 'smooth' | 'linear' | 'ease_in_out' | 'snap';

export interface CustomCameraKeyframe {
  id: string;
  frame: number;
  yawDeg: number;
  pitchDeg: number;
  rollDeg: number;
  distance: number;
  targetYFrac: number;
  targetOffsetX: number;
  fov: number;
  curve: CameraKeyframeCurve;
  presetTag?: CameraPreset;
}

export type AutoCenterMode = 'off' | 'active' | 'all';

export type PerformanceMode = 'helio_60fps' | 'native_max';

export interface StageRenderStats {
  fps: number;
  activeModelName: string;
  activeVertices: number;
  activeTriangles: number;
  sceneVertices: number;
  sceneTriangles: number;
  renderedTriangles: number;
  drawCalls: number;
  visibleModelCount: number;
  totalModelCount: number;
  activeBones: number;
  totalCastBones: number;
  springBones: number;
  ikChains: number;
  ikIterations: number;
  grantBones: number;
  movableBones: number;
  materialCount: number;
  morphCount: number;
  pixelRatio: number;
  isSoftwareGl: boolean;
  shadowsEnabled: boolean;
  showSkeleton: boolean;
  physicsFrozen: boolean;
  physicsEngineMode: PhysicsEngineMode;
  shaderId: ShaderId;
  perfMode: PerformanceMode;
}

