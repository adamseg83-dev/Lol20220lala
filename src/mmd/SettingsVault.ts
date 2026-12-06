import {
  AutoCenterMode,
  CameraPreset,
  CameraPresetConfig,
  CameraViewMode,
  CustomCameraKeyframe,
  DockTab,
  FullStudioSettingsBackup,
  PerformanceMode,
  PhysicsEngineMode,
  SecondJiggleConfig,
  SecondJiggleCustomPreset,
  ShaderId,
  ShaderParams,
  StageBackdrop,
  StudioAppSettings,
  UserPhysicsVault,
  VideoResolutionOption,
  VideoFpsOption,
  ZZZCustomPreset,
  ZZZPhysicsConfig,
  DEFAULT_STAGE_SETTINGS,
  StageSettings,
  FloorShaderMode,
  SkyboxPreset,
  NeonLineColorPreset,
  DEFAULT_VMD_CAMERA_SETTINGS,
  VmdCameraSettings,
} from '../types';
import { loadUserVaultRecord, saveUserVaultRecord } from './AssetCache';
import {
  CAMERA_PRESET_ORDER,
  DEFAULT_CAMERA_PRESETS,
  loadSavedCameraPresets,
  saveCameraPresets,
} from './CameraPresets';
import {
  createDefaultShaderSettingsMap,
  DEFAULT_PER_SHADER_PARAMS,
  SHADER_PRESETS,
} from './ShaderLibrary';
import {
  DEFAULT_ZZZ_CONFIG,
  loadSavedCustomZZZPresets,
  loadSavedZZZPhysics,
  sanitizeZZZPhysicsConfig,
  saveCustomZZZPresets,
  saveZZZPhysics,
} from './ZZZPhysicsEngine';
import {
  DEFAULT_SECOND_CONFIG,
  loadSavedCustomSecondPresets,
  loadSavedSecondPhysics,
  sanitizeSecondPhysicsConfig,
  saveCustomSecondPresets,
  saveSecondPhysics,
} from './SecondJigglePhysicsEngine';
import { DEFAULT_UI_HUD_SETTINGS, sanitizeUiHudSettings } from './UiTheme';

const VAULT_LOCAL_KEY = 'mmd_studio_user_vault_v1';
const VAULT_IDB_RECORD_ID = 'physics_vault_v1';
const ENGINE_MODE_LOCAL_KEY = 'mmd_studio_physics_engine_mode_v1';
const APP_SETTINGS_LOCAL_KEY = 'mmd_studio_app_settings_v1';
const APP_SETTINGS_IDB_RECORD_ID = 'studio_app_settings_v1';

let hadLocalVaultOnBoot: boolean | null = null;
let hadLocalStudioOnBoot: boolean | null = null;

export function loadInitialUserVault(): UserPhysicsVault {
  // Always read existing local keys so legacy setups never vanish on upgrade
  const legacyZzz = loadSavedZZZPhysics();
  const legacySecond = loadSavedSecondPhysics();
  const legacyZzzPresets = loadSavedCustomZZZPresets();
  const legacySecondPresets = loadSavedCustomSecondPresets();
  let mode: PhysicsEngineMode = 'zzz_120fps';
  try {
    const rawMode = localStorage.getItem(ENGINE_MODE_LOCAL_KEY);
    if (rawMode === 'softbody_50' || rawMode === 'zzz_120fps') {
      mode = rawMode;
    }
  } catch {
    // ignore
  }

  try {
    const raw = localStorage.getItem(VAULT_LOCAL_KEY);
    if (hadLocalVaultOnBoot === null) {
      hadLocalVaultOnBoot = Boolean(raw);
    }
    if (!raw) {
      return {
        version: 1,
        updatedAt: Date.now(),
        physicsEngineMode: mode,
        zzzPhysics: legacyZzz,
        secondPhysics: legacySecond,
        zzzCustomPresets: legacyZzzPresets,
        secondCustomPresets: legacySecondPresets,
      };
    }
    const parsed = JSON.parse(raw) as Partial<UserPhysicsVault>;
    return normalizeVault(parsed, {
      version: 1,
      updatedAt: typeof parsed.updatedAt === 'number' ? parsed.updatedAt : Date.now(),
      physicsEngineMode: mode,
      zzzPhysics: legacyZzz,
      secondPhysics: legacySecond,
      zzzCustomPresets: legacyZzzPresets,
      secondCustomPresets: legacySecondPresets,
    });
  } catch {
    if (hadLocalVaultOnBoot === null) hadLocalVaultOnBoot = false;
    return {
      version: 1,
      updatedAt: Date.now(),
      physicsEngineMode: mode,
      zzzPhysics: legacyZzz,
      secondPhysics: legacySecond,
      zzzCustomPresets: legacyZzzPresets,
      secondCustomPresets: legacySecondPresets,
    };
  }
}

export function normalizeVault(
  raw: Partial<UserPhysicsVault>,
  fallback: UserPhysicsVault
): UserPhysicsVault {
  const mode: PhysicsEngineMode =
    raw.physicsEngineMode === 'softbody_50' || raw.physicsEngineMode === 'zzz_120fps'
      ? raw.physicsEngineMode
      : fallback.physicsEngineMode;

  const zzzPhysics = raw.zzzPhysics
    ? sanitizeZZZPhysicsConfig(raw.zzzPhysics, DEFAULT_ZZZ_CONFIG)
    : fallback.zzzPhysics;

  const secondPhysics = raw.secondPhysics
    ? sanitizeSecondPhysicsConfig(raw.secondPhysics, DEFAULT_SECOND_CONFIG)
    : fallback.secondPhysics;

  const zzzCustomPresets: ZZZCustomPreset[] = Array.isArray(raw.zzzCustomPresets)
    ? raw.zzzCustomPresets
        .filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string' && x.config)
        .map((x) => ({
          ...x,
          config: sanitizeZZZPhysicsConfig(x.config),
        }))
    : fallback.zzzCustomPresets;

  const secondCustomPresets: SecondJiggleCustomPreset[] = Array.isArray(raw.secondCustomPresets)
    ? raw.secondCustomPresets
        .filter((x) => x && typeof x.id === 'string' && typeof x.name === 'string' && x.config)
        .map((x) => ({
          ...x,
          config: sanitizeSecondPhysicsConfig(x.config),
        }))
    : fallback.secondCustomPresets;

  return {
    version: 1,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    physicsEngineMode: mode,
    zzzPhysics,
    secondPhysics,
    zzzCustomPresets,
    secondCustomPresets,
  };
}

let pendingVaultLocalTimer: number | null = null;
let pendingVaultIdbTimer: number | null = null;
let latestPendingVault: UserPhysicsVault | null = null;
let latestVaultForIdb: UserPhysicsVault | null = null;

function flushVaultLocal(vault: UserPhysicsVault): void {
  try {
    localStorage.setItem(VAULT_LOCAL_KEY, JSON.stringify(vault));
    localStorage.setItem(ENGINE_MODE_LOCAL_KEY, vault.physicsEngineMode);
    saveZZZPhysics(vault.zzzPhysics);
    saveSecondPhysics(vault.secondPhysics);
    saveCustomZZZPresets(vault.zzzCustomPresets);
    saveCustomSecondPresets(vault.secondCustomPresets);
  } catch {
    // Ignore localStorage quota issues
  }
}

export function persistUserVault(vault: UserPhysicsVault, immediateIdb = false): void {
  ensureFlushListeners();
  const stamped: UserPhysicsVault = {
    ...vault,
    version: 1,
    updatedAt: vault.updatedAt || Date.now(),
  };

  latestPendingVault = stamped;
  latestVaultForIdb = stamped;

  if (pendingVaultLocalTimer !== null) {
    window.clearTimeout(pendingVaultLocalTimer);
    pendingVaultLocalTimer = null;
  }
  if (pendingVaultIdbTimer !== null) {
    window.clearTimeout(pendingVaultIdbTimer);
    pendingVaultIdbTimer = null;
  }

  if (immediateIdb) {
    flushVaultLocal(stamped);
    latestPendingVault = null;
    latestVaultForIdb = null;
    void saveUserVaultRecord(VAULT_IDB_RECORD_ID, stamped);
  } else {
    pendingVaultLocalTimer = window.setTimeout(() => {
      pendingVaultLocalTimer = null;
      if (latestPendingVault) {
        flushVaultLocal(latestPendingVault);
        latestPendingVault = null;
      }
    }, 60);
    pendingVaultIdbTimer = window.setTimeout(() => {
      pendingVaultIdbTimer = null;
      if (latestVaultForIdb) {
        const snap = latestVaultForIdb;
        latestVaultForIdb = null;
        void saveUserVaultRecord(VAULT_IDB_RECORD_ID, snap);
      }
    }, 180);
  }
}

export async function hydrateUserVaultFromIDB(
  currentVault: UserPhysicsVault
): Promise<UserPhysicsVault | null> {
  const idbVault = await loadUserVaultRecord<Partial<UserPhysicsVault>>(VAULT_IDB_RECORD_ID);
  if (!idbVault || typeof idbVault !== 'object') {
    // Seed IndexedDB copy immediately from localStorage so future browser updates cannot lose it
    void saveUserVaultRecord(VAULT_IDB_RECORD_ID, currentVault);
    return null;
  }
  const normalizedIdb = normalizeVault(idbVault, currentVault);
  // Restore from IndexedDB if boot localStorage had no vault record or IDB copy is strictly newer
  let hasLocalVault = hadLocalVaultOnBoot ?? false;
  if (hadLocalVaultOnBoot === null) {
    try {
      hasLocalVault = Boolean(localStorage.getItem(VAULT_LOCAL_KEY));
    } catch {
      hasLocalVault = false;
    }
  }

  if (!hasLocalVault || normalizedIdb.updatedAt > currentVault.updatedAt + 500) {
    flushVaultLocal(normalizedIdb);
    return normalizedIdb;
  }
  return null;
}

export function exportFullVaultBackupJson(vault: UserPhysicsVault): string {
  return JSON.stringify(
    {
      app: 'MMD Studio Physics Vault',
      exportedAt: new Date().toISOString(),
      ...vault,
    },
    null,
    2
  );
}

export function parseFullVaultBackupJson(
  rawText: string,
  fallback: UserPhysicsVault
): UserPhysicsVault {
  const parsed = JSON.parse(rawText) as Partial<UserPhysicsVault>;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Backup file is not a valid JSON object.');
  }
  const normalized = normalizeVault(parsed, fallback);
  normalized.updatedAt = Date.now();
  return normalized;
}

const VALID_SHADER_IDS = new Set<ShaderId>(SHADER_PRESETS.map((s) => s.id));
const VALID_BACKDROPS = new Set<StageBackdrop>([
  'idol_concert',
  'cyberpunk_arena',
  'sakura_shrine',
  'obsidian',
  'studio_grid',
  'midnight_cyclorama',
  'transparent_dark',
]);

const VALID_DOCK_TABS = new Set<DockTab>([
  'import',
  'stages',
  'physics',
  'shaders',
  'fps_boost',
  'editor',
  'ui',
  'export',
]);

const VALID_FLOOR_SHADERS = new Set<FloorShaderMode>([
  'default',
  'cyber_pulse',
  'mirror_gloss',
  'holo_grid',
  'velvet_matte',
  'disco_wave',
]);

const VALID_SKYBOX_PRESETS = new Set<SkyboxPreset>([
  'auto',
  'cosmic_nebula',
  'tokyo_midnight',
  'sakura_twilight',
  'cyber_horizon',
  'golden_sunset',
  'aurora_borealis',
  'crimson_eclipse',
  'pastel_dream',
  'emerald_mist',
  'off',
]);

const VALID_NEON_LINE_COLORS = new Set<NeonLineColorPreset>([
  'electric_blue',
  'cyan',
  'magenta',
  'gold',
  'emerald',
  'rainbow',
]);

export const STUDIO_SETTINGS_SCHEMA_VERSION = 10;

export function sanitizeStageSettings(
  raw: Partial<StageSettings> | undefined,
  fallback: StageSettings = DEFAULT_STAGE_SETTINGS
): StageSettings {
  if (!raw || typeof raw !== 'object') return { ...fallback, hiddenBuiltinStageIds: [...fallback.hiddenBuiltinStageIds] };
  return {
    activeStageId: typeof raw.activeStageId === 'string' ? raw.activeStageId : fallback.activeStageId,
    stageName: typeof raw.stageName === 'string' ? raw.stageName : fallback.stageName,
    visible: typeof raw.visible === 'boolean' ? raw.visible : fallback.visible,
    posX: clampNum(raw.posX, -50, 50, fallback.posX),
    posY: clampNum(raw.posY, -50, 50, fallback.posY),
    posZ: clampNum(raw.posZ, -50, 50, fallback.posZ),
    rotationY: clampNum(raw.rotationY, -180, 180, fallback.rotationY),
    scale: clampNum(raw.scale, 0.05, 10.0, fallback.scale),
    hideDefaultFloor: typeof raw.hideDefaultFloor === 'boolean' ? raw.hideDefaultFloor : fallback.hideDefaultFloor,
    hideDefaultGrid: typeof raw.hideDefaultGrid === 'boolean' ? raw.hideDefaultGrid : fallback.hideDefaultGrid,
    stageShadows: typeof raw.stageShadows === 'boolean' ? raw.stageShadows : fallback.stageShadows,
    floorShaderMode:
      typeof raw.floorShaderMode === 'string' && VALID_FLOOR_SHADERS.has(raw.floorShaderMode as FloorShaderMode)
        ? (raw.floorShaderMode as FloorShaderMode)
        : fallback.floorShaderMode,
    floorShaderIntensity: clampNum(raw.floorShaderIntensity, 0, 2.5, fallback.floorShaderIntensity),
    floorReflection: typeof raw.floorReflection === 'boolean' ? raw.floorReflection : fallback.floorReflection,
    floorReflectionStrength: clampNum(raw.floorReflectionStrength, 0, 1.0, fallback.floorReflectionStrength),
    skyboxPreset:
      typeof raw.skyboxPreset === 'string' && VALID_SKYBOX_PRESETS.has(raw.skyboxPreset as SkyboxPreset)
        ? (raw.skyboxPreset as SkyboxPreset)
        : fallback.skyboxPreset,
    skyboxBrightness: clampNum(raw.skyboxBrightness, 0.1, 2.5, fallback.skyboxBrightness),
    skyboxRotation: clampNum(raw.skyboxRotation, 0, 360, fallback.skyboxRotation),
    neonLinesEnabled: typeof raw.neonLinesEnabled === 'boolean' ? raw.neonLinesEnabled : fallback.neonLinesEnabled,
    neonLinesColor:
      typeof raw.neonLinesColor === 'string' && VALID_NEON_LINE_COLORS.has(raw.neonLinesColor as NeonLineColorPreset)
        ? (raw.neonLinesColor as NeonLineColorPreset)
        : fallback.neonLinesColor,
    neonLinesSpeed: clampNum(raw.neonLinesSpeed, 0.1, 4.0, fallback.neonLinesSpeed),
    neonLinesGlow: clampNum(raw.neonLinesGlow, 0.1, 2.5, fallback.neonLinesGlow),
    hiddenBuiltinStageIds: Array.isArray(raw.hiddenBuiltinStageIds)
      ? raw.hiddenBuiltinStageIds.filter((x): x is string => typeof x === 'string')
      : [...fallback.hiddenBuiltinStageIds],
  };
}

export function createDefaultStudioAppSettings(): StudioAppSettings {
  return {
    version: STUDIO_SETTINGS_SCHEMA_VERSION,
    updatedAt: Date.now(),
    shaderId: 'simple_anime',
    shaderSettings: createDefaultShaderSettingsMap(),
    backdrop: 'obsidian',
    showGrid: true,
    showAxes: false,
    shadowsEnabled: true,
    fogEnabled: true,
    physicsFrozen: false,
    cameraMode: 'free360',
    cameraFov: 40,
    followActiveChar: false,
    autoCenterMode: 'active',
    autoOrbit360: false,
    cameraPresets: loadSavedCameraPresets(),
    camKeyframes: [],
    perfMode: 'helio_60fps',
    maxDprFpsLock: 45,
    audioVolume: 0.85,
    audioMuted: false,
    audioOffset: 0,
    lipSync: false,
    studioBeatEnabled: true,
    eyeTracking: true,
    autoBlink: true,
    videoResolution: '1080p',
    videoFps: 60,
    transparentSnapshot: false,
    showFreeViewHud: true,
    showFloatingPause: true,
    activeTab: 'editor',
    dockCollapsed: false,
    playbackSpeed: 1.0,
    loopPlayback: true,
    uiSettings: { ...DEFAULT_UI_HUD_SETTINGS },
    stageSettings: { ...DEFAULT_STAGE_SETTINGS },
    vmdCameraSettings: { ...DEFAULT_VMD_CAMERA_SETTINGS },
  };
}

function sanitizeVmdCameraSettings(
  raw: Partial<VmdCameraSettings> | undefined,
  fallback: VmdCameraSettings = DEFAULT_VMD_CAMERA_SETTINGS
): VmdCameraSettings {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  return {
    followChar: typeof raw.followChar === 'boolean' ? raw.followChar : fallback.followChar,
    heightOffsetY: clampNum(raw.heightOffsetY, -1.5, 1.5, fallback.heightOffsetY),
    distanceScale: clampNum(raw.distanceScale, 0.3, 2.5, fallback.distanceScale),
    timeOffsetSec: clampNum(raw.timeOffsetSec, -2.5, 2.5, fallback.timeOffsetSec),
  };
}

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : fallback;
}

export function normalizeStudioAppSettings(
  raw: Partial<StudioAppSettings> & { exportQuality?: string },
  fallback: StudioAppSettings
): StudioAppSettings {
  const shaderId: ShaderId =
    typeof raw.shaderId === 'string' && VALID_SHADER_IDS.has(raw.shaderId as ShaderId)
      ? (raw.shaderId as ShaderId)
      : fallback.shaderId;

  // NEVER discard or wipe existing user shader values across schema updates; always preserve & merge
  const shaderSettings = createDefaultShaderSettingsMap();
  for (const preset of SHADER_PRESETS) {
    const id = preset.id;
    const base = fallback.shaderSettings[id] ?? DEFAULT_PER_SHADER_PARAMS[id];
    const incoming = raw.shaderSettings?.[id];
    if (incoming && typeof incoming === 'object') {
      const cleaned: ShaderParams = { ...base };
      (Object.keys(DEFAULT_PER_SHADER_PARAMS[id]) as (keyof ShaderParams)[]).forEach((k) => {
        const v = incoming[k];
        if (k === 'keyLightTint') {
          if (typeof v === 'string' && v.trim()) cleaned.keyLightTint = v.trim();
        } else if (k === 'animeOutlineEnabled') {
          if (typeof v === 'boolean') cleaned.animeOutlineEnabled = v;
        } else if (typeof v === 'number' && Number.isFinite(v)) {
          if (k === 'animeOutlineWidth') {
            cleaned.animeOutlineWidth = clampNum(v, 0.4, 2.4, base.animeOutlineWidth);
          } else {
            (cleaned[k] as number) = v;
          }
        }
      });
      shaderSettings[id] = cleaned;
    } else {
      shaderSettings[id] = { ...base };
    }
  }

  const backdrop: StageBackdrop =
    typeof raw.backdrop === 'string' && VALID_BACKDROPS.has(raw.backdrop as StageBackdrop)
      ? (raw.backdrop as StageBackdrop)
      : fallback.backdrop;

  const cameraMode: CameraViewMode =
    raw.cameraMode === 'free360' || raw.cameraMode === 'vmd' ? raw.cameraMode : fallback.cameraMode;
  const autoCenterMode: AutoCenterMode =
    raw.autoCenterMode === 'off' || raw.autoCenterMode === 'active' || raw.autoCenterMode === 'all'
      ? raw.autoCenterMode
      : fallback.autoCenterMode;
  const perfMode: PerformanceMode =
    raw.perfMode === 'helio_60fps' || raw.perfMode === 'native_max' ? raw.perfMode : fallback.perfMode;

  let videoResolution: VideoResolutionOption = fallback.videoResolution ?? '1080p';
  if (raw.videoResolution === '720p' || raw.videoResolution === '1080p' || raw.videoResolution === 'native') {
    videoResolution = raw.videoResolution;
  } else if (raw.exportQuality === 'mobile_720p_60') {
    videoResolution = '720p';
  } else if (raw.exportQuality === 'native_60') {
    videoResolution = '1080p';
  } else if (raw.exportQuality === 'lite_30') {
    videoResolution = '720p';
  }

  let videoFps: VideoFpsOption = fallback.videoFps ?? 60;
  if (raw.videoFps === 30 || raw.videoFps === 60) {
    videoFps = raw.videoFps;
  } else if (raw.exportQuality === 'lite_30') {
    videoFps = 30;
  }

  const cameraPresets = {} as Record<CameraPreset, CameraPresetConfig>;
  for (const id of CAMERA_PRESET_ORDER) {
    const fbPreset = fallback.cameraPresets[id] ?? DEFAULT_CAMERA_PRESETS[id];
    const inc = raw.cameraPresets?.[id];
    cameraPresets[id] =
      inc && typeof inc === 'object'
        ? {
            ...fbPreset,
            yawDeg: clampNum(inc.yawDeg, -180, 180, fbPreset.yawDeg),
            pitchDeg: clampNum(inc.pitchDeg, -88, 88, fbPreset.pitchDeg),
            distance: clampNum(inc.distance, 0.35, 7.0, fbPreset.distance),
            targetYFrac: clampNum(inc.targetYFrac, -0.2, 1.3, fbPreset.targetYFrac),
            targetOffsetX: clampNum(inc.targetOffsetX, -1.5, 1.5, fbPreset.targetOffsetX),
            fov: clampNum(inc.fov, 16, 85, fbPreset.fov),
          }
        : { ...fbPreset };
  }

  const camKeyframes: CustomCameraKeyframe[] = Array.isArray(raw.camKeyframes)
    ? raw.camKeyframes.filter(
        (k) =>
          k &&
          typeof k.id === 'string' &&
          typeof k.frame === 'number' &&
          typeof k.yawDeg === 'number' &&
          typeof k.distance === 'number'
      )
    : fallback.camKeyframes;

  return {
    version: STUDIO_SETTINGS_SCHEMA_VERSION,
    updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    shaderId,
    shaderSettings,
    backdrop,
    showGrid: typeof raw.showGrid === 'boolean' ? raw.showGrid : fallback.showGrid,
    showAxes: typeof raw.showAxes === 'boolean' ? raw.showAxes : fallback.showAxes,
    shadowsEnabled: typeof raw.shadowsEnabled === 'boolean' ? raw.shadowsEnabled : fallback.shadowsEnabled,
    fogEnabled: typeof raw.fogEnabled === 'boolean' ? raw.fogEnabled : fallback.fogEnabled,
    physicsFrozen: typeof raw.physicsFrozen === 'boolean' ? raw.physicsFrozen : fallback.physicsFrozen,
    cameraMode,
    cameraFov: clampNum(raw.cameraFov, 16, 85, fallback.cameraFov),
    followActiveChar: typeof raw.followActiveChar === 'boolean' ? raw.followActiveChar : fallback.followActiveChar,
    autoCenterMode,
    autoOrbit360: typeof raw.autoOrbit360 === 'boolean' ? raw.autoOrbit360 : fallback.autoOrbit360,
    cameraPresets,
    camKeyframes,
    perfMode,
    maxDprFpsLock:
      raw.maxDprFpsLock === 0
        ? 0
        : Math.round(clampNum(raw.maxDprFpsLock, 15, 60, fallback.maxDprFpsLock ?? 45)),
    audioVolume: clampNum(raw.audioVolume, 0, 1, fallback.audioVolume),
    audioMuted: typeof raw.audioMuted === 'boolean' ? raw.audioMuted : fallback.audioMuted,
    audioOffset: clampNum(raw.audioOffset, -0.5, 0.5, fallback.audioOffset),
    lipSync: typeof raw.lipSync === 'boolean' ? raw.lipSync : fallback.lipSync,
    studioBeatEnabled: typeof raw.studioBeatEnabled === 'boolean' ? raw.studioBeatEnabled : fallback.studioBeatEnabled,
    eyeTracking: typeof raw.eyeTracking === 'boolean' ? raw.eyeTracking : fallback.eyeTracking,
    autoBlink: typeof raw.autoBlink === 'boolean' ? raw.autoBlink : fallback.autoBlink,
    videoResolution,
    videoFps,
    transparentSnapshot:
      typeof raw.transparentSnapshot === 'boolean' ? raw.transparentSnapshot : fallback.transparentSnapshot,
    showFreeViewHud:
      typeof raw.showFreeViewHud === 'boolean' ? raw.showFreeViewHud : fallback.showFreeViewHud,
    showFloatingPause:
      typeof raw.showFloatingPause === 'boolean' ? raw.showFloatingPause : fallback.showFloatingPause,
    activeTab:
      typeof raw.activeTab === 'string' && VALID_DOCK_TABS.has(raw.activeTab as DockTab)
        ? (raw.activeTab as DockTab)
        : fallback.activeTab,
    dockCollapsed:
      typeof raw.dockCollapsed === 'boolean' ? raw.dockCollapsed : fallback.dockCollapsed,
    playbackSpeed: clampNum(raw.playbackSpeed, 0.25, 2.0, fallback.playbackSpeed ?? 1.0),
    loopPlayback:
      typeof raw.loopPlayback === 'boolean' ? raw.loopPlayback : (fallback.loopPlayback ?? true),
    uiSettings: sanitizeUiHudSettings(raw.uiSettings, fallback.uiSettings),
    stageSettings: sanitizeStageSettings(raw.stageSettings, fallback.stageSettings),
    vmdCameraSettings: sanitizeVmdCameraSettings(
      raw.vmdCameraSettings,
      fallback.vmdCameraSettings ?? DEFAULT_VMD_CAMERA_SETTINGS
    ),
  };
}

export function loadInitialStudioAppSettings(): StudioAppSettings {
  const defaults = createDefaultStudioAppSettings();
  try {
    const raw = localStorage.getItem(APP_SETTINGS_LOCAL_KEY);
    if (hadLocalStudioOnBoot === null) {
      hadLocalStudioOnBoot = Boolean(raw);
    }
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<StudioAppSettings>;
    return normalizeStudioAppSettings(parsed, defaults);
  } catch {
    if (hadLocalStudioOnBoot === null) hadLocalStudioOnBoot = false;
    return defaults;
  }
}

let pendingAppSettingsLocalTimer: number | null = null;
let pendingAppSettingsIdbTimer: number | null = null;
let latestPendingAppSettings: StudioAppSettings | null = null;
let latestStudioForIdb: StudioAppSettings | null = null;
let flushListenersAttached = false;

function flushStudioSettingsLocal(settings: StudioAppSettings): void {
  try {
    localStorage.setItem(APP_SETTINGS_LOCAL_KEY, JSON.stringify(settings));
    saveCameraPresets(settings.cameraPresets);
  } catch {
    // ignore quota issues
  }
}

function flushAllPendingSettings(): void {
  if (pendingVaultLocalTimer !== null) {
    window.clearTimeout(pendingVaultLocalTimer);
    pendingVaultLocalTimer = null;
  }
  if (pendingVaultIdbTimer !== null) {
    window.clearTimeout(pendingVaultIdbTimer);
    pendingVaultIdbTimer = null;
  }
  if (pendingAppSettingsLocalTimer !== null) {
    window.clearTimeout(pendingAppSettingsLocalTimer);
    pendingAppSettingsLocalTimer = null;
  }
  if (pendingAppSettingsIdbTimer !== null) {
    window.clearTimeout(pendingAppSettingsIdbTimer);
    pendingAppSettingsIdbTimer = null;
  }
  if (latestPendingVault) {
    flushVaultLocal(latestPendingVault);
    latestPendingVault = null;
  }
  if (latestVaultForIdb) {
    const vaultSnap = latestVaultForIdb;
    latestVaultForIdb = null;
    void saveUserVaultRecord(VAULT_IDB_RECORD_ID, vaultSnap);
  }
  if (latestPendingAppSettings) {
    flushStudioSettingsLocal(latestPendingAppSettings);
    latestPendingAppSettings = null;
  }
  if (latestStudioForIdb) {
    const studioSnap = latestStudioForIdb;
    latestStudioForIdb = null;
    void saveUserVaultRecord(APP_SETTINGS_IDB_RECORD_ID, studioSnap);
  }
}

function ensureFlushListeners(): void {
  if (flushListenersAttached || typeof window === 'undefined') return;
  flushListenersAttached = true;
  window.addEventListener('pagehide', flushAllPendingSettings);
  window.addEventListener('beforeunload', flushAllPendingSettings);
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushAllPendingSettings();
      }
    });
  }
}

export function persistStudioAppSettings(settings: StudioAppSettings, immediateIdb = false): void {
  ensureFlushListeners();
  const stamped: StudioAppSettings = {
    ...settings,
    version: STUDIO_SETTINGS_SCHEMA_VERSION,
    updatedAt: settings.updatedAt || Date.now(),
  };

  latestPendingAppSettings = stamped;
  latestStudioForIdb = stamped;

  if (pendingAppSettingsLocalTimer !== null) {
    window.clearTimeout(pendingAppSettingsLocalTimer);
    pendingAppSettingsLocalTimer = null;
  }
  if (pendingAppSettingsIdbTimer !== null) {
    window.clearTimeout(pendingAppSettingsIdbTimer);
    pendingAppSettingsIdbTimer = null;
  }

  if (immediateIdb) {
    flushStudioSettingsLocal(stamped);
    latestPendingAppSettings = null;
    latestStudioForIdb = null;
    void saveUserVaultRecord(APP_SETTINGS_IDB_RECORD_ID, stamped);
  } else {
    pendingAppSettingsLocalTimer = window.setTimeout(() => {
      pendingAppSettingsLocalTimer = null;
      if (latestPendingAppSettings) {
        flushStudioSettingsLocal(latestPendingAppSettings);
        latestPendingAppSettings = null;
      }
    }, 60);
    pendingAppSettingsIdbTimer = window.setTimeout(() => {
      pendingAppSettingsIdbTimer = null;
      if (latestStudioForIdb) {
        const snap = latestStudioForIdb;
        latestStudioForIdb = null;
        void saveUserVaultRecord(APP_SETTINGS_IDB_RECORD_ID, snap);
      }
    }, 180);
  }
}

export async function hydrateStudioAppSettingsFromIDB(
  currentSettings: StudioAppSettings
): Promise<StudioAppSettings | null> {
  const idbSettings = await loadUserVaultRecord<Partial<StudioAppSettings>>(APP_SETTINGS_IDB_RECORD_ID);
  if (!idbSettings || typeof idbSettings !== 'object') {
    void saveUserVaultRecord(APP_SETTINGS_IDB_RECORD_ID, currentSettings);
    return null;
  }
  const normalizedIdb = normalizeStudioAppSettings(idbSettings, currentSettings);
  let hasLocal = hadLocalStudioOnBoot ?? false;
  if (hadLocalStudioOnBoot === null) {
    try {
      hasLocal = Boolean(localStorage.getItem(APP_SETTINGS_LOCAL_KEY));
    } catch {
      hasLocal = false;
    }
  }
  if (!hasLocal || normalizedIdb.updatedAt > currentSettings.updatedAt + 500) {
    flushStudioSettingsLocal(normalizedIdb);
    return normalizedIdb;
  }
  return null;
}

export function exportFullSettingsBackupJson(backup: FullStudioSettingsBackup): string {
  return JSON.stringify(
    {
      app: 'MMD Studio Full Settings',
      formatVersion: 2,
      exportedAt: new Date().toISOString(),
      ...backup,
    },
    null,
    2
  );
}

export function parseFullSettingsBackupJson(
  rawText: string,
  fallback: FullStudioSettingsBackup
): { backup: FullStudioSettingsBackup; hasStudioSettings: boolean } {
  const parsed = JSON.parse(rawText) as Partial<FullStudioSettingsBackup>;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Settings file is not a valid JSON object.');
  }

  const now = Date.now();
  const normalizedVault = normalizeVault(parsed, fallback);
  normalizedVault.updatedAt = now;

  const hasStudioSettings = Boolean(
    parsed.studioSettings && typeof parsed.studioSettings === 'object' && !Array.isArray(parsed.studioSettings)
  );

  const normalizedStudio = hasStudioSettings
    ? normalizeStudioAppSettings(parsed.studioSettings!, fallback.studioSettings)
    : { ...fallback.studioSettings };
  normalizedStudio.updatedAt = now;

  return {
    backup: {
      ...normalizedVault,
      studioSettings: normalizedStudio,
    },
    hasStudioSettings,
  };
}
