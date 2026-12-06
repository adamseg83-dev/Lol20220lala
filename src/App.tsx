import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, FolderOpen, X } from 'lucide-react';
import {
  AutoCenterMode,
  BodyProportions,
  BonePoseOffset,
  BuiltinMotionPreset,
  CachedAssetEntry,
  CameraCreatorMode,
  CameraKeyframeCurve,
  CameraParentBone,
  CameraPreset,
  CameraPresetConfig,
  CameraViewMode,
  CastFormation,
  CustomCameraKeyframe,
  DockTab,
  ExtendedPosePreset,
  FullStudioSettingsBackup,
  ImportedAudioTrack,
  LoadedMMDModel,
  ModelPartInfo,
  MorphQuickPreset,
  ParsedVMD,
  PerformanceMode,
  PhysicsEngineMode,
  SavedModelState,
  SceneCharacterSummary,
  SecondJiggleConfig,
  SecondJiggleCustomPreset,
  ShaderId,
  ShaderParams,
  StageBackdrop,
  StageInteractionMode,
  StageRenderStats,
  StudioAppSettings,
  TapJiggleZone,
  UiHudSettings,
  UserPhysicsVault,
  VideoResolutionOption,
  VideoFpsOption,
  ZZZCustomPreset,
  ZZZPhysicsConfig,
  StageSettings,
  DEFAULT_STAGE_SETTINGS,
  BuiltinStagePreset,
  VmdCameraSettings,
  DEFAULT_VMD_CAMERA_SETTINGS,
} from './types';
import { BUILTIN_STAGE_CATALOG, resolveBuiltinStagePreset } from './mmd/StagePresets';
import { DEFAULT_UI_HUD_SETTINGS, stopUiRgbLoop, syncUiThemeEffects } from './mmd/UiTheme';
import { MMDStageEngine } from './mmd/MMDStageEngine';
import {
  DEFAULT_BODY_PROPORTIONS,
  DEFAULT_PER_SHADER_PARAMS,
} from './mmd/ShaderLibrary';
import {
  buildKeyframesFromPresetChain,
  createSimpleRecipeKeyframes,
  DEFAULT_CAMERA_PRESETS,
  saveCameraPresets,
  SimpleCameraRecipe,
} from './mmd/CameraPresets';
import { clonePartOverrides } from './mmd/ZZZPhysicsEngine';
import {
  exportFullSettingsBackupJson,
  exportFullVaultBackupJson,
  hydrateStudioAppSettingsFromIDB,
  hydrateUserVaultFromIDB,
  loadInitialStudioAppSettings,
  loadInitialUserVault,
  parseFullSettingsBackupJson,
  parseFullVaultBackupJson,
  persistStudioAppSettings,
  persistUserVault,
  STUDIO_SETTINGS_SCHEMA_VERSION,
} from './mmd/SettingsVault';
import { StudioDock } from './components/StudioDock';
import { BonesLagModal } from './components/BonesLagModal';
import { FloatingPauseButton } from './components/FloatingPauseButton';
import { decodeTexturesFromCache, processImportedFiles } from './mmd/AssetImporter';
import {
  deleteCachedAsset,
  deleteSavedModelChanges,
  getCachedAsset,
  getSavedModelChanges,
  listCachedAssets,
  listSavedModelChanges,
  saveModelChanges,
} from './mmd/AssetCache';
import { createBuiltinDanceVMD, parseVMD } from './mmd/VMDParser';
import { audioSyncManager } from './mmd/AudioSyncManager';
import { downloadFreeWebToAPKBundle, downloadFullSourceZip } from './mmd/ZipExporter';
import { isShirtPartName, isSkirtPartName } from './mmd/AutoTranslator';

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const EMPTY_BONE_OFFSET: BonePoseOffset = { rx: 0, ry: 0, rz: 0 };

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<MMDStageEngine | null>(null);
  const stopRecordingRef = useRef<(() => void) | null>(null);
  const fpsTextRef = useRef<HTMLSpanElement>(null);
  const timeTextRef = useRef<HTMLSpanElement>(null);
  const durationTextRef = useRef<HTMLSpanElement>(null);
  const frameTextRef = useRef<HTMLSpanElement>(null);
  const timeRangeRef = useRef<HTMLInputElement>(null);
  const timelineVisibleRef = useRef(true);

  const initialStudioRef = useRef<StudioAppSettings | null>(null);
  if (!initialStudioRef.current) {
    initialStudioRef.current = loadInitialStudioAppSettings();
  }

  const [zenMode, setZenMode] = useState(false);
  const [dockCollapsed, setDockCollapsed] = useState(() => initialStudioRef.current!.dockCollapsed ?? false);
  const [activeTab, setActiveTab] = useState<DockTab>(() => initialStudioRef.current!.activeTab ?? 'editor');
  const [dragActive, setDragActive] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Playback & Camera state
  const [isPlaying, setIsPlaying] = useState(true);
  const [loopPlayback, setLoopPlayback] = useState(() => initialStudioRef.current!.loopPlayback ?? true);
  const [playbackSpeed, setPlaybackSpeed] = useState(() => initialStudioRef.current!.playbackSpeed ?? 1.0);
  const [cameraMode, setCameraMode] = useState<CameraViewMode>(() => initialStudioRef.current!.cameraMode);
  const [cameraFov, setCameraFov] = useState(() => initialStudioRef.current!.cameraFov);
  const [followActiveChar, setFollowActiveChar] = useState(() => initialStudioRef.current!.followActiveChar);
  const [autoCenterMode, setAutoCenterMode] = useState<AutoCenterMode>(() => initialStudioRef.current!.autoCenterMode);
  const [cameraPresets, setCameraPresets] = useState<Record<CameraPreset, CameraPresetConfig>>(
    () => initialStudioRef.current!.cameraPresets
  );
  const cameraPresetsRef = useRef(cameraPresets);
  cameraPresetsRef.current = cameraPresets;
  const [camCreatorEnabled, setCamCreatorEnabled] = useState(false);
  const [camCreatorMode, setCamCreatorMode] = useState<CameraCreatorMode>('simple');
  const [camCreatorPlaying, setCamCreatorPlaying] = useState(false);
  const [camKeyframes, setCamKeyframes] = useState<CustomCameraKeyframe[]>(
    () => initialStudioRef.current!.camKeyframes
  );
  const [autoOrbit360, setAutoOrbit360] = useState(() => initialStudioRef.current!.autoOrbit360);
  const [canUndoCamera, setCanUndoCamera] = useState(false);
  const [canRedoCamera, setCanRedoCamera] = useState(false);
  const [cameraParentBone, setCameraParentBone] = useState<CameraParentBone>('off');
  const [cameraParentFollowRot, setCameraParentFollowRot] = useState(true);

  // Multi-Model Cast, Interaction Mode & Motion state
  const [model, setModel] = useState<LoadedMMDModel | null>(null);
  const [cast, setCast] = useState<SceneCharacterSummary[]>([]);
  const [activeCharacterId, setActiveCharacterId] = useState('');
  const [importMode, setImportMode] = useState<'replace' | 'add'>('replace');
  const [stageInteractionMode, setStageInteractionMode] = useState<StageInteractionMode>('jiggle');
  const [modelParts, setModelParts] = useState<ModelPartInfo[]>([]);
  const [activeBuiltinModel, setActiveBuiltinModel] = useState<'aria_idol' | 'luna_cyber' | 'custom'>('aria_idol');
  const [stageSettings, setStageSettings] = useState<StageSettings>(
    () => initialStudioRef.current!.stageSettings ?? { ...DEFAULT_STAGE_SETTINGS }
  );
  const [activeStageInfo, setActiveStageInfo] = useState<{
    id: string;
    name: string;
    vertexCount: number;
    triangleCount: number;
    visible: boolean;
  } | null>(null);
  const [activeVMD, setActiveVMD] = useState<ParsedVMD | null>(null);
  const [activeCameraVMD, setActiveCameraVMD] = useState<ParsedVMD | null>(null);
  const [vmdCameraSettings, setVmdCameraSettings] = useState<VmdCameraSettings>(
    () => initialStudioRef.current!.vmdCameraSettings ?? { ...DEFAULT_VMD_CAMERA_SETTINGS }
  );
  const [importStatus, setImportStatus] = useState('');
  const [cachedAssets, setCachedAssets] = useState<CachedAssetEntry[]>([]);

  // Saved Model Changes state
  const [savedModels, setSavedModels] = useState<SavedModelState[]>([]);
  const [saveStatus, setSaveStatus] = useState('');

  // Audio & LipSync state
  const [audioTrack, setAudioTrack] = useState<ImportedAudioTrack | null>(null);
  const [audioMuted, setAudioMuted] = useState(() => initialStudioRef.current!.audioMuted);
  const [audioVolume, setAudioVolume] = useState(() => initialStudioRef.current!.audioVolume);
  const [audioOffset, setAudioOffset] = useState(() => initialStudioRef.current!.audioOffset);
  const [lipSync, setLipSync] = useState(() => initialStudioRef.current!.lipSync);
  const [studioBeatEnabled, setStudioBeatEnabled] = useState(() => initialStudioRef.current!.studioBeatEnabled);

  // Dual Separated Physics Engines + Update-Safe Settings Vault
  const initialVaultRef = useRef<UserPhysicsVault | null>(null);
  if (!initialVaultRef.current) {
    initialVaultRef.current = loadInitialUserVault();
  }
  const [physicsEngineMode, setPhysicsEngineMode] = useState<PhysicsEngineMode>(
    () => initialVaultRef.current!.physicsEngineMode
  );
  const [zzzPhysics, setZzzPhysics] = useState<ZZZPhysicsConfig>(
    () => initialVaultRef.current!.zzzPhysics
  );
  const [secondPhysics, setSecondPhysics] = useState<SecondJiggleConfig>(
    () => initialVaultRef.current!.secondPhysics
  );
  const [zzzCustomPresets, setZzzCustomPresets] = useState<ZZZCustomPreset[]>(
    () => initialVaultRef.current!.zzzCustomPresets
  );
  const [secondCustomPresets, setSecondCustomPresets] = useState<SecondJiggleCustomPreset[]>(
    () => initialVaultRef.current!.secondCustomPresets
  );
  const [vaultUpdatedAt, setVaultUpdatedAt] = useState<number>(
    () => initialVaultRef.current!.updatedAt
  );
  const [physicsFrozen, setPhysicsFrozen] = useState(() => initialStudioRef.current!.physicsFrozen);

  // Diagnostics Modal & Live Stage Polygon / Bone Telemetry
  const [diagnosticsOpen, setDiagnosticsOpen] = useState(false);
  const [renderStats, setRenderStats] = useState<StageRenderStats>({
    fps: 60,
    activeModelName: 'Aria',
    activeVertices: 0,
    activeTriangles: 0,
    sceneVertices: 0,
    sceneTriangles: 0,
    renderedTriangles: 0,
    drawCalls: 0,
    visibleModelCount: 1,
    totalModelCount: 1,
    activeBones: 0,
    totalCastBones: 0,
    springBones: 0,
    ikChains: 0,
    ikIterations: 0,
    grantBones: 0,
    movableBones: 0,
    materialCount: 0,
    morphCount: 0,
    pixelRatio: 1,
    isSoftwareGl: false,
    shadowsEnabled: initialStudioRef.current!.shadowsEnabled,
    showSkeleton: false,
    physicsFrozen: initialStudioRef.current!.physicsFrozen,
    physicsEngineMode: initialVaultRef.current!.physicsEngineMode,
    shaderId: initialStudioRef.current!.shaderId,
    perfMode: initialStudioRef.current!.perfMode,
  });

  // Shaders (each with independent settings) & Stage Environment
  const [shaderId, setShaderId] = useState<ShaderId>(() => initialStudioRef.current!.shaderId);
  const [shaderSettings, setShaderSettings] = useState<Record<ShaderId, ShaderParams>>(
    () => initialStudioRef.current!.shaderSettings
  );
  const [backdrop, setBackdrop] = useState<StageBackdrop>(() => initialStudioRef.current!.backdrop);
  const [showGrid, setShowGrid] = useState(() => initialStudioRef.current!.showGrid);
  const [showAxes, setShowAxes] = useState(() => initialStudioRef.current!.showAxes);
  const [shadowsEnabled, setShadowsEnabled] = useState(() => initialStudioRef.current!.shadowsEnabled);
  const [fogEnabled, setFogEnabled] = useState(() => initialStudioRef.current!.fogEnabled);

  // Bone & Morph Editor
  const [showSkeleton, setShowSkeleton] = useState(false);
  const [eyeTracking, setEyeTracking] = useState(() => initialStudioRef.current!.eyeTracking);
  const [autoBlink, setAutoBlink] = useState(() => initialStudioRef.current!.autoBlink);
  const [selectedBone, setSelectedBone] = useState('腰');
  const [boneOffsets, setBoneOffsets] = useState<Record<string, BonePoseOffset>>({});
  const [hasCopiedPose, setHasCopiedPose] = useState(false);
  const [morphValues, setMorphValues] = useState<Record<string, number>>({});

  // Export & APK
  const [videoResolution, setVideoResolution] = useState<VideoResolutionOption>(() => initialStudioRef.current!.videoResolution);
  const [videoFps, setVideoFps] = useState<VideoFpsOption>(() => initialStudioRef.current!.videoFps);
  const [perfMode, setPerfMode] = useState<PerformanceMode>(() => initialStudioRef.current!.perfMode);
  const [maxDprFpsLock, setMaxDprFpsLock] = useState<number>(() => initialStudioRef.current!.maxDprFpsLock ?? 40);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [transparentSnapshot, setTransparentSnapshot] = useState(() => initialStudioRef.current!.transparentSnapshot);
  const [showFreeViewHud, setShowFreeViewHud] = useState(() => initialStudioRef.current!.showFreeViewHud);
  const [showFloatingPause, setShowFloatingPause] = useState(() => initialStudioRef.current!.showFloatingPause);
  const [uiSettings, setUiSettings] = useState<UiHudSettings>(() => initialStudioRef.current!.uiSettings);
  const [pauseResetTrigger, setPauseResetTrigger] = useState(0);
  const [exportStatus, setExportStatus] = useState('');

  useEffect(() => {
    syncUiThemeEffects(uiSettings);
  }, [uiSettings]);

  useEffect(() => {
    return () => stopUiRgbLoop();
  }, []);

  const syncTimelineDOM = useCallback((t: number, d: number) => {
    if (timeTextRef.current) timeTextRef.current.textContent = formatTime(t);
    if (durationTextRef.current) durationTextRef.current.textContent = formatTime(d);
    if (frameTextRef.current) frameTextRef.current.textContent = `F${Math.round(t * 30)}`;
    if (timeRangeRef.current) {
      timeRangeRef.current.max = String(Math.max(0.1, d));
      timeRangeRef.current.value = String(Math.min(t, d));
    }
  }, []);

  useEffect(() => {
    timelineVisibleRef.current = !zenMode && !dockCollapsed;
    if (!zenMode && engineRef.current) {
      const dur =
        Math.max(
          engineRef.current.activeVMD?.duration || 0,
          engineRef.current.activeCameraVMD?.duration || 0,
          audioSyncManager.getActiveTrackDuration() || 0
        ) || 8.0;
      syncTimelineDOM(engineRef.current.currentTime, dur);
    }
  }, [zenMode, dockCollapsed, syncTimelineDOM]);

  const refreshCachedLibrary = useCallback(async () => {
    const items = await listCachedAssets();
    setCachedAssets(items);
  }, []);

  const refreshSavedModels = useCallback(async () => {
    const saves = await listSavedModelChanges();
    setSavedModels(saves);
  }, []);

  const syncFromSlot = useCallback((loaded: LoadedMMDModel | null, nextCast: SceneCharacterSummary[], activeId: string) => {
    setModel(loaded);
    setCast(nextCast);
    setActiveCharacterId(activeId);
    setModelParts(loaded ? loaded.parts.map((p) => ({ ...p })) : []);
    if (loaded) {
      setSelectedBone(loaded.boneNames.find((n) => n === '腰' || n.toLowerCase().includes('hip')) || loaded.boneNames[0] || '');
    }
    const slot = engineRef.current?.activeCharacter;
    if (slot) {
      const po: Record<string, BonePoseOffset> = {};
      slot.poseOverrides.forEach((v, k) => {
        po[k] = v;
      });
      setBoneOffsets(po);
      const mo: Record<string, number> = {};
      slot.morphOverrides.forEach((v, k) => {
        mo[k] = v;
      });
      setMorphValues(mo);
    } else {
      setBoneOffsets({});
      setMorphValues({});
    }
  }, []);

  const tryAutoApplySavedForSlot = useCallback(async (charId: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    const slot = engine.characters.find((c) => c.id === charId);
    if (!slot) return;
    const key = engine.getSaveKey(slot);
    const saved = await getSavedModelChanges(key);
    if (!saved) return;
    engine.applySavedModelState(saved, slot.id);
    // IMPORTANT: Never overwrite live real-time shaders, backdrop, or jiggle physics sliders
    // when refreshing the page or loading a model so real-time user settings always persist.
    setSaveStatus(`Loaded saved shape/pose for ${saved.modelName}`);
  }, []);

  useEffect(() => {
    if (!canvasMountRef.current) return;

    const engine = new MMDStageEngine(canvasMountRef.current, {
      onTimeUpdate: (t, d) => {
        if (!timelineVisibleRef.current) return;
        syncTimelineDOM(t, d);
      },
      onFpsUpdate: (measured) => {
        if (fpsTextRef.current) {
          fpsTextRef.current.textContent = `${measured} FPS`;
        }
      },
      onStatsUpdate: (stats) => {
        setRenderStats(stats);
      },
      onModelLoaded: (loaded, nextCast, activeId) => {
        syncFromSlot(loaded, nextCast, activeId);
        if (engineRef.current) {
          setRenderStats(engineRef.current.getRenderStats());
        }
      },
      onCastChanged: (nextCast, activeId, activeModel) => {
        syncFromSlot(activeModel, nextCast, activeId);
        if (engineRef.current) {
          setRenderStats(engineRef.current.getRenderStats());
        }
      },

      onCameraHistoryChange: (undoAvail, redoAvail, fov, camMode) => {
        setCanUndoCamera(undoAvail);
        setCanRedoCamera(redoAvail);
        if (typeof fov === 'number') setCameraFov(Math.round(fov));
        if (camMode) setCameraMode(camMode);
      },
      onStageChanged: (info) => {
        setActiveStageInfo(info);
      },
      onContextLost: (lost) => setContextLost(lost),
    });

    const s0 = initialStudioRef.current!;
    engineRef.current = engine;
    engine.setCameraPresetConfigs(s0.cameraPresets);
    engine.zzzPhysics = zzzPhysicsRef.current;
    engine.secondPhysics = secondPhysicsRef.current;
    engine.setPhysicsEngineMode(physicsEngineModeRef.current);
    engine.setShader(s0.shaderId, s0.shaderSettings[s0.shaderId] ?? DEFAULT_PER_SHADER_PARAMS[s0.shaderId]);
    engine.setBackdrop(s0.backdrop);
    engine.setShowGrid(s0.showGrid);
    engine.setShowAxes(s0.showAxes);
    engine.setShadowsEnabled(s0.shadowsEnabled);
    engine.setFogEnabled(s0.fogEnabled);
    engine.setPhysicsFrozen(s0.physicsFrozen);
    engine.setCameraFov(s0.cameraFov, true);
    engine.setCameraFollowActive(s0.followActiveChar);
    engine.setAutoCenterMode(s0.autoCenterMode);
    engine.setAutoOrbit360(s0.autoOrbit360);
    engine.setMaxDprFpsLock(s0.maxDprFpsLock ?? 45);
    engine.setPerformanceMode(s0.perfMode);
    engine.setEyeTracking(s0.eyeTracking);
    engine.setAutoBlink(s0.autoBlink);
    engine.setLipSyncEnabled(s0.lipSync);
    engine.setAudioOffset(s0.audioOffset);
    engine.playbackSpeed = s0.playbackSpeed ?? 1.0;
    engine.setLoopPlayback(s0.loopPlayback ?? true);
    engine.setVmdCameraSettings(s0.vmdCameraSettings ?? { ...DEFAULT_VMD_CAMERA_SETTINGS });
    const s0Stage = s0.stageSettings ?? { ...DEFAULT_STAGE_SETTINGS };
    const s0BuiltinPreset = resolveBuiltinStagePreset(s0Stage.activeStageId);
    if (s0BuiltinPreset) {
      engine.loadBuiltinStage(s0BuiltinPreset);
      engine.updateStageSettings(s0Stage);
    } else {
      engine.updateStageSettings(s0Stage);
      if (s0Stage.activeStageId?.startsWith('stage_')) {
        getCachedAsset(s0Stage.activeStageId).then(async (payload) => {
          if (!payload || payload.kind !== 'stage' || !payload.buffer || !engineRef.current) return;
          const texMap = await decodeTexturesFromCache(payload.textures || []);
          if (!engineRef.current) return;
          engineRef.current.loadBinaryStage(payload.buffer, payload.name, texMap, s0Stage.activeStageId!);
          engineRef.current.updateStageSettings(s0Stage);
        });
      }
    }
    audioSyncManager.setVolume(s0.audioVolume);
    audioSyncManager.setMuted(s0.audioMuted);
    audioSyncManager.setProceduralBeatEnabled(s0.studioBeatEnabled);

    syncFromSlot(engine.model, engine.getCastSummaries(), engine.activeCharacterId || '');
    setRenderStats(engine.getRenderStats());
    setActiveVMD(engine.activeVMD);
    setActiveCameraVMD(engine.activeCameraVMD);
    refreshCachedLibrary();
    refreshSavedModels();
    if (engine.activeCharacterId) {
      tryAutoApplySavedForSlot(engine.activeCharacterId);
    }

    // Hydrate from IndexedDB vault if browser update wiped localStorage or IDB is newer
    hydrateUserVaultFromIDB({
      version: 1,
      updatedAt: vaultUpdatedAtRef.current,
      physicsEngineMode: physicsEngineModeRef.current,
      zzzPhysics: zzzPhysicsRef.current,
      secondPhysics: secondPhysicsRef.current,
      zzzCustomPresets: zzzCustomPresetsRef.current,
      secondCustomPresets: secondCustomPresetsRef.current,
    }).then((restored) => {
      if (!restored) return;
      setPhysicsEngineMode(restored.physicsEngineMode);
      setZzzPhysics(restored.zzzPhysics);
      setSecondPhysics(restored.secondPhysics);
      setZzzCustomPresets(restored.zzzCustomPresets);
      setSecondCustomPresets(restored.secondCustomPresets);
      setVaultUpdatedAt(restored.updatedAt);
      if (engineRef.current) {
        engineRef.current.zzzPhysics = restored.zzzPhysics;
        engineRef.current.secondPhysics = restored.secondPhysics;
        engineRef.current.setPhysicsEngineMode(restored.physicsEngineMode);
      }
    });

    hydrateStudioAppSettingsFromIDB(s0).then((restoredStudio) => {
      if (!restoredStudio) return;
      setShaderId(restoredStudio.shaderId);
      setShaderSettings(restoredStudio.shaderSettings);
      setBackdrop(restoredStudio.backdrop);
      setShowGrid(restoredStudio.showGrid);
      setShowAxes(restoredStudio.showAxes);
      setShadowsEnabled(restoredStudio.shadowsEnabled);
      setFogEnabled(restoredStudio.fogEnabled);
      setPhysicsFrozen(restoredStudio.physicsFrozen);
      setCameraMode(restoredStudio.cameraMode);
      setCameraFov(restoredStudio.cameraFov);
      setFollowActiveChar(restoredStudio.followActiveChar);
      setAutoCenterMode(restoredStudio.autoCenterMode);
      setAutoOrbit360(restoredStudio.autoOrbit360);
      setCameraPresets(restoredStudio.cameraPresets);
      setCamKeyframes(restoredStudio.camKeyframes);
      setPerfMode(restoredStudio.perfMode);
      setMaxDprFpsLock(restoredStudio.maxDprFpsLock ?? 40);
      setAudioVolume(restoredStudio.audioVolume);
      setAudioMuted(restoredStudio.audioMuted);
      setAudioOffset(restoredStudio.audioOffset);
      setLipSync(restoredStudio.lipSync);
      setStudioBeatEnabled(restoredStudio.studioBeatEnabled);
      setEyeTracking(restoredStudio.eyeTracking);
      setAutoBlink(restoredStudio.autoBlink);
      if (restoredStudio.videoResolution) setVideoResolution(restoredStudio.videoResolution);
      if (restoredStudio.videoFps) setVideoFps(restoredStudio.videoFps);
      setTransparentSnapshot(restoredStudio.transparentSnapshot);
      setShowFreeViewHud(restoredStudio.showFreeViewHud);
      setShowFloatingPause(restoredStudio.showFloatingPause);
      if (restoredStudio.activeTab) setActiveTab(restoredStudio.activeTab);
      if (typeof restoredStudio.dockCollapsed === 'boolean') setDockCollapsed(restoredStudio.dockCollapsed);
      if (typeof restoredStudio.playbackSpeed === 'number') setPlaybackSpeed(restoredStudio.playbackSpeed);
      if (typeof restoredStudio.loopPlayback === 'boolean') setLoopPlayback(restoredStudio.loopPlayback);
      setUiSettings(restoredStudio.uiSettings);
      setStageSettings(restoredStudio.stageSettings);
      if (restoredStudio.vmdCameraSettings) {
        setVmdCameraSettings(restoredStudio.vmdCameraSettings);
      }

      audioSyncManager.setVolume(restoredStudio.audioVolume);
      audioSyncManager.setMuted(restoredStudio.audioMuted);
      audioSyncManager.setProceduralBeatEnabled(restoredStudio.studioBeatEnabled);

      const eng = engineRef.current;
      if (eng) {
        eng.setShader(
          restoredStudio.shaderId,
          restoredStudio.shaderSettings[restoredStudio.shaderId] ??
            DEFAULT_PER_SHADER_PARAMS[restoredStudio.shaderId]
        );
        eng.setBackdrop(restoredStudio.backdrop);
        eng.setShowGrid(restoredStudio.showGrid);
        eng.setShowAxes(restoredStudio.showAxes);
        eng.setShadowsEnabled(restoredStudio.shadowsEnabled);
        eng.setFogEnabled(restoredStudio.fogEnabled);
        eng.setPhysicsFrozen(restoredStudio.physicsFrozen);
        eng.setCameraFov(restoredStudio.cameraFov);
        eng.setCameraFollowActive(restoredStudio.followActiveChar);
        eng.setAutoCenterMode(restoredStudio.autoCenterMode);
        eng.setAutoOrbit360(restoredStudio.autoOrbit360);
        eng.setCameraPresetConfigs(restoredStudio.cameraPresets);
        eng.setMaxDprFpsLock(restoredStudio.maxDprFpsLock ?? 40);
        eng.setPerformanceMode(restoredStudio.perfMode);
        eng.setEyeTracking(restoredStudio.eyeTracking);
        eng.setAutoBlink(restoredStudio.autoBlink);
        eng.setLipSyncEnabled(restoredStudio.lipSync);
        eng.setAudioOffset(restoredStudio.audioOffset);
        eng.playbackSpeed = restoredStudio.playbackSpeed ?? 1.0;
        eng.setLoopPlayback(restoredStudio.loopPlayback ?? true);
        if (restoredStudio.vmdCameraSettings) {
          eng.setVmdCameraSettings(restoredStudio.vmdCameraSettings);
        }
        const stCfg = restoredStudio.stageSettings;
        if (stCfg.activeStageId !== eng.stageSettings.activeStageId) {
          const restoredPreset = resolveBuiltinStagePreset(stCfg.activeStageId);
          if (restoredPreset) {
            eng.loadBuiltinStage(restoredPreset);
          } else if (!stCfg.activeStageId) {
            eng.clearStage();
          }
        }
        eng.updateStageSettings(stCfg);
      }
    });

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [refreshCachedLibrary, refreshSavedModels, syncFromSlot, syncTimelineDOM, tryAutoApplySavedForSlot]);

  const didMountStudioSaveRef = useRef(false);
  useEffect(() => {
    if (!didMountStudioSaveRef.current) {
      didMountStudioSaveRef.current = true;
      return;
    }
    const snapshot: StudioAppSettings = {
      version: STUDIO_SETTINGS_SCHEMA_VERSION,
      updatedAt: Date.now(),
      shaderId,
      shaderSettings,
      backdrop,
      showGrid,
      showAxes,
      shadowsEnabled,
      fogEnabled,
      physicsFrozen,
      cameraMode,
      cameraFov,
      followActiveChar,
      autoCenterMode,
      autoOrbit360,
      cameraPresets,
      camKeyframes,
      perfMode,
      maxDprFpsLock,
      audioVolume,
      audioMuted,
      audioOffset,
      lipSync,
      studioBeatEnabled,
      eyeTracking,
      autoBlink,
      videoResolution,
     videoFps,
      transparentSnapshot,
      showFreeViewHud,
      showFloatingPause,
      activeTab,
      dockCollapsed,
      playbackSpeed,
      loopPlayback,
      uiSettings,
      stageSettings,
      vmdCameraSettings,
    };
    persistStudioAppSettings(snapshot, false);
  }, [
    activeTab,
    audioMuted,
    audioOffset,
    audioVolume,
    autoBlink,
    autoCenterMode,
    autoOrbit360,
    backdrop,
    camKeyframes,
    cameraFov,
    cameraMode,
    cameraPresets,
    dockCollapsed,
    videoResolution,
    videoFps,
    eyeTracking,
    fogEnabled,
    followActiveChar,
    lipSync,
    loopPlayback,
    maxDprFpsLock,
    perfMode,
    physicsFrozen,
    playbackSpeed,
    shaderId,
    shaderSettings,
    shadowsEnabled,
    showAxes,
    showFloatingPause,
    showFreeViewHud,
    showGrid,
    stageSettings,
    studioBeatEnabled,
    transparentSnapshot,
    uiSettings,
    vmdCameraSettings,
  ]);

  useEffect(() => {
    engineRef.current?.setCustomCameraTrack(camCreatorEnabled, camCreatorPlaying, camKeyframes);
  }, [camCreatorEnabled, camCreatorPlaying, camKeyframes]);

  useEffect(() => {
    if (!isRecording) {
      setRecordingSeconds(0);
      return;
    }
    const id = window.setInterval(() => setRecordingSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [isRecording]);

  const activeSummary = useMemo(
    () => cast.find((c) => c.id === activeCharacterId) ?? cast[0] ?? null,
    [cast, activeCharacterId]
  );

  const activeBodyProportions: BodyProportions = activeSummary?.proportions ?? DEFAULT_BODY_PROPORTIONS;
  const activeCharacterTransform = useMemo(
    () => ({
      posX: activeSummary?.posX ?? 0,
      posY: activeSummary?.posY ?? 0,
      posZ: activeSummary?.posZ ?? 0,
      rotationY: activeSummary?.rotationY ?? 0,
      scale: activeSummary?.scale ?? 1.0,
      visible: activeSummary?.visible ?? true,
    }),
    [activeSummary]
  );

  const handleUploadFiles = useCallback(
    async (
      files: FileList | File[],
      forceMode?: 'replace' | 'add',
      importTarget: 'model' | 'stage' | 'camera' = 'model'
    ) => {
      const engine = engineRef.current;
      if (!engine) return;
      setImportStatus(
        importTarget === 'stage'
          ? 'Parsing MMD stage...'
          : importTarget === 'camera'
          ? 'Parsing VMD camera motion...'
          : 'Parsing MMD assets...'
      );

      try {
        const res = await processImportedFiles(files, importTarget);
        const loadMode = forceMode ?? importMode;

        if (res.modelFiles.length > 0) {
          for (let idx = 0; idx < res.modelFiles.length; idx++) {
            const mf = res.modelFiles[idx];
            const mode = idx === 0 ? loadMode : 'add';
            const loaded = engine.loadBinaryModel(mf.buffer, mf.name, mf.textures, mode, mf.cacheId);
            await tryAutoApplySavedForSlot(loaded.id);
          }
          setActiveBuiltinModel('custom');
        }

        if (res.stageFiles.length > 0) {
          const sf = res.stageFiles[0];
          engine.loadBinaryStage(sf.buffer, sf.name, sf.textures, sf.cacheId);
          setStageSettings({ ...engine.stageSettings });
        }

        if (res.vmdFiles.length > 0 && importTarget === 'camera') {
          let camVmd: ParsedVMD | null = null;
          for (let i = 0; i < res.vmdFiles.length; i++) {
            const parsed = parseVMD(res.vmdFiles[i].buffer, res.vmdFiles[i].name);
            parsed.cacheId = res.vmdFiles[i].cacheId;
            if (parsed.hasCamera) {
              camVmd = parsed;
              break;
            }
          }
          if (!camVmd) {
            setImportStatus('Selected VMD has no camera keyframes.');
            await refreshCachedLibrary();
            return;
          }
          engine.setCameraVMD(camVmd);
          setActiveCameraVMD(camVmd);
          setCameraMode('vmd');
          engine.isPlaying = true;
          setIsPlaying(true);
          const dur =
            Math.max(
              engine.activeVMD?.duration || 0,
              camVmd.duration,
              audioSyncManager.getActiveTrackDuration() || 0
            ) || 8.0;
          syncTimelineDOM(engine.currentTime, dur);
        } else if (res.vmdFiles.length > 0 && importTarget !== 'stage') {
          let danceVmd: ParsedVMD | null = null;
          let camVmd: ParsedVMD | null = null;
          for (let i = 0; i < res.vmdFiles.length; i++) {
            const parsed = parseVMD(res.vmdFiles[i].buffer, res.vmdFiles[i].name);
            parsed.cacheId = res.vmdFiles[i].cacheId;
            if (parsed.boneFrames.size > 0 && !danceVmd) danceVmd = parsed;
            if (parsed.hasCamera && !camVmd) camVmd = parsed;
          }

          const hasStageOnlyVmd = res.stageFiles.length > 0 && !danceVmd;
          if (!hasStageOnlyVmd) {
            if (danceVmd) {
              engine.setVMDMotion(danceVmd);
              setActiveVMD(danceVmd);
            }
            if (camVmd) {
              engine.setCameraVMD(camVmd);
              setActiveCameraVMD(camVmd);
              setCameraMode('vmd');
            } else {
              setActiveCameraVMD(engine.activeCameraVMD);
            }
            if (danceVmd || camVmd) {
              engine.isPlaying = true;
              setIsPlaying(true);
              const dur =
                Math.max(
                  engine.activeVMD?.duration || 0,
                  engine.activeCameraVMD?.duration || 0,
                  audioSyncManager.getActiveTrackDuration() || 0
                ) || 8.0;
              syncTimelineDOM(danceVmd ? 0 : engine.currentTime, dur);
            }
          }
        }

        if (res.audioFiles.length > 0) {
          const af = res.audioFiles[0];
          const source = af.file ?? af.buffer;
          if (source) {
            const track = await audioSyncManager.loadAudioFile(source, af.name, af.mimeType);
            af.buffer = undefined;
            setAudioTrack(track);
            if (audioMuted) {
              audioSyncManager.setMuted(false);
              setAudioMuted(false);
            }
            engine.currentTime = 0;
            engine.isPlaying = true;
            setIsPlaying(true);
            const dur =
              Math.max(
                engine.activeVMD?.duration || 0,
                engine.activeCameraVMD?.duration || 0,
                track.duration || 0
              ) || 8.0;
            syncTimelineDOM(0, dur);
          }
        }

        setImportStatus(res.summary);
        await refreshCachedLibrary();
      } catch (err) {
        setImportStatus(err instanceof Error ? err.message : 'Failed to parse MMD file.');
      }
    },
    [audioMuted, importMode, refreshCachedLibrary, syncTimelineDOM, tryAutoApplySavedForSlot]
  );

  const activeCharIdRef = useRef(activeCharacterId);
  activeCharIdRef.current = activeCharacterId;
  const shaderSettingsRef = useRef(shaderSettings);
  shaderSettingsRef.current = shaderSettings;
  const backdropRef = useRef(backdrop);
  backdropRef.current = backdrop;
  const shaderIdRef = useRef(shaderId);
  shaderIdRef.current = shaderId;
  const physicsEngineModeRef = useRef(physicsEngineMode);
  physicsEngineModeRef.current = physicsEngineMode;
  const zzzPhysicsRef = useRef(zzzPhysics);
  zzzPhysicsRef.current = zzzPhysics;
  const secondPhysicsRef = useRef(secondPhysics);
  secondPhysicsRef.current = secondPhysics;
  const zzzCustomPresetsRef = useRef(zzzCustomPresets);
  zzzCustomPresetsRef.current = zzzCustomPresets;
  const secondCustomPresetsRef = useRef(secondCustomPresets);
  secondCustomPresetsRef.current = secondCustomPresets;
  const vaultUpdatedAtRef = useRef(vaultUpdatedAt);
  vaultUpdatedAtRef.current = vaultUpdatedAt;
  const importModeRef = useRef(importMode);
  importModeRef.current = importMode;
  const videoResolutionRef = useRef(videoResolution);
  videoResolutionRef.current = videoResolution;
  const videoFpsRef = useRef(videoFps);
  videoFpsRef.current = videoFps;
  const transparentSnapshotRef = useRef(transparentSnapshot);
  transparentSnapshotRef.current = transparentSnapshot;
  const isRecordingRef = useRef(isRecording);
  isRecordingRef.current = isRecording;

  const commitVault = useCallback(
    (patch: Partial<UserPhysicsVault>, immediateIdb = false) => {
      const nextTs = Date.now();
      setVaultUpdatedAt(nextTs);
      const nextVault: UserPhysicsVault = {
        version: 1,
        updatedAt: nextTs,
        physicsEngineMode: patch.physicsEngineMode ?? physicsEngineModeRef.current,
        zzzPhysics: patch.zzzPhysics ?? zzzPhysicsRef.current,
        secondPhysics: patch.secondPhysics ?? secondPhysicsRef.current,
        zzzCustomPresets: patch.zzzCustomPresets ?? zzzCustomPresetsRef.current,
        secondCustomPresets: patch.secondCustomPresets ?? secondCustomPresetsRef.current,
      };
      persistUserVault(nextVault, immediateIdb);
    },
    []
  );

  const handleLoadCachedAsset = useCallback(
    async (entry: CachedAssetEntry) => {
      const engine = engineRef.current;
      if (!engine) return;
      const payload = await getCachedAsset(entry.id);
      if (!payload) return;

      const mode = importModeRef.current;
      if (payload.kind === 'model') {
        if (!payload.buffer) return;
        const texMap = await decodeTexturesFromCache(payload.textures || []);
        const loaded = engine.loadBinaryModel(payload.buffer, payload.name, texMap, mode, entry.id);
        setActiveBuiltinModel('custom');
        await tryAutoApplySavedForSlot(loaded.id);
        setImportStatus(`${mode === 'add' ? 'Added' : 'Loaded'} cached model: ${payload.name}`);
      } else if (payload.kind === 'stage') {
        if (!payload.buffer) return;
        const texMap = await decodeTexturesFromCache(payload.textures || []);
        engine.loadBinaryStage(payload.buffer, payload.name, texMap, entry.id);
        setStageSettings({ ...engine.stageSettings });
        setImportStatus(`Loaded cached stage: ${payload.name}`);
      } else if (payload.kind === 'motion') {
        if (!payload.buffer) return;
        const vmd = parseVMD(payload.buffer, payload.name);
        vmd.cacheId = entry.id;
        if (vmd.boneFrames.size === 0 && vmd.hasCamera) {
          engine.setCameraVMD(vmd);
          setActiveCameraVMD(vmd);
          setCameraMode('vmd');
          engine.isPlaying = true;
          setIsPlaying(true);
          const dur =
            Math.max(
              engine.activeVMD?.duration || 0,
              vmd.duration,
              audioSyncManager.getActiveTrackDuration() || 0
            ) || 8.0;
          syncTimelineDOM(engine.currentTime, dur);
          setImportStatus(`Loaded cached camera: ${payload.name}`);
        } else {
          engine.setVMDMotion(vmd);
          setActiveVMD(vmd);
          setActiveCameraVMD(engine.activeCameraVMD);
          if (vmd.hasCamera) {
            engine.setCameraMode('vmd');
            setCameraMode('vmd');
          }
          engine.isPlaying = true;
          setIsPlaying(true);
          const dur =
            Math.max(
              vmd.duration,
              engine.activeCameraVMD?.duration || 0,
              audioSyncManager.getActiveTrackDuration() || 0
            ) || 8.0;
          syncTimelineDOM(0, dur);
          setImportStatus(`Loaded cached motion: ${payload.name}`);
        }
      } else if (payload.kind === 'audio') {
        const audioSource = payload.blob ?? payload.buffer;
        if (!audioSource) return;
        const track = await audioSyncManager.loadAudioFile(audioSource, payload.name, payload.mimeType);
        setAudioTrack(track);
        if (audioMuted) {
          audioSyncManager.setMuted(false);
          setAudioMuted(false);
        }
        engine.currentTime = 0;
        engine.isPlaying = true;
        setIsPlaying(true);
        const dur =
          Math.max(
            engine.activeVMD?.duration || 0,
            engine.activeCameraVMD?.duration || 0,
            track.duration || 0
          ) || 8.0;
        syncTimelineDOM(0, dur);
        setImportStatus(`Synced cached audio: ${payload.name}`);
      }
    },
    [audioMuted, syncTimelineDOM, tryAutoApplySavedForSlot]
  );

  const handleDeleteCachedAsset = useCallback(
    async (id: string) => {
      await deleteCachedAsset(id);
      await refreshCachedLibrary();
    },
    [refreshCachedLibrary]
  );

  const handleSaveModelChanges = useCallback(async () => {
    const engine = engineRef.current;
    if (!engine) return;
    const state = engine.exportCharacterSaveState(activeCharIdRef.current);
    if (!state) return;
    state.backdrop = backdropRef.current;
    await saveModelChanges(state);
    await refreshSavedModels();
    setSaveStatus(`Saved changes for ${state.modelName}`);
  }, [refreshSavedModels]);

  const handleExportPMX = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const state = engine.exportCharacterSaveState(activeCharIdRef.current);
    if (!state) return;
    const curShaderId = shaderIdRef.current;
    state.backdrop = backdropRef.current;
    state.shaderId = curShaderId;
    state.shaderParams = shaderSettingsRef.current[curShaderId];
    state.physicsEngineMode = physicsEngineModeRef.current;
    state.zzzPhysics = zzzPhysicsRef.current;
    state.secondJigglePhysics = secondPhysicsRef.current;
    const jsonStr = JSON.stringify(state, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${state.modelName || 'mmd-model'}-modified-export.pmx.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setSaveStatus(`Exported modified PMX model package for ${state.modelName}`);
  }, []);

  const handleApplySavedChanges = useCallback(async (key: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    const saved = await getSavedModelChanges(key);
    if (!saved) return;
    engine.applySavedModelState(saved, activeCharIdRef.current);
    if (saved.shaderId && saved.shaderId in DEFAULT_PER_SHADER_PARAMS) {
      const safeId = saved.shaderId;
      const base = DEFAULT_PER_SHADER_PARAMS[safeId];
      const incoming = saved.shaderParams;
      const mergedParams: ShaderParams = {
        ...base,
        ...(incoming || {}),
        animeOutlineEnabled:
          typeof incoming?.animeOutlineEnabled === 'boolean'
            ? incoming.animeOutlineEnabled
            : base.animeOutlineEnabled,
        animeOutlineWidth:
          typeof incoming?.animeOutlineWidth === 'number' && Number.isFinite(incoming.animeOutlineWidth)
            ? Math.max(0.4, Math.min(2.4, incoming.animeOutlineWidth))
            : base.animeOutlineWidth,
      };
      setShaderId(safeId);
      setShaderSettings((prev) => ({ ...prev, [safeId]: mergedParams }));
      engine.setShader(safeId, mergedParams);
    }
    if (saved.backdrop) {
      setBackdrop(saved.backdrop);
      engine.setBackdrop(saved.backdrop);
    }
    setSaveStatus(`Applied saved shape/pose preset: ${saved.modelName}`);
  }, []);

  const handleDeleteSavedChanges = useCallback(
    async (key: string) => {
      await deleteSavedModelChanges(key);
      await refreshSavedModels();
      setSaveStatus('Removed saved model preset.');
    },
    [refreshSavedModels]
  );

  const handleTogglePlay = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.isPlaying = !engine.isPlaying;
    setIsPlaying(engine.isPlaying);
  }, []);

  const handleToggleLoop = useCallback(() => {
    setLoopPlayback((prev) => {
      const next = !prev;
      engineRef.current?.setLoopPlayback(next);
      return next;
    });
  }, []);

  const handleStepFrame = useCallback((deltaFrames: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.isPlaying = false;
    setIsPlaying(false);
    engine.stepFrame(deltaFrames);
  }, []);

  const handleSeek = useCallback(
    (t: number) => {
      const engine = engineRef.current;
      if (!engine) return;
      engine.currentTime = t;
      const dur =
        Math.max(
          engine.activeVMD?.duration || 0,
          engine.activeCameraVMD?.duration || 0,
          audioSyncManager.getActiveTrackDuration() || 0
        ) || 8.0;
      syncTimelineDOM(t, dur);
    },
    [syncTimelineDOM]
  );

  const handleSpeedChange = useCallback((s: number) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.playbackSpeed = s;
    setPlaybackSpeed(s);
  }, []);

  const handleCameraModeChange = useCallback((mode: CameraViewMode) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setCameraMode(mode);
    setCameraMode(mode);
  }, []);

  const handleCameraFovChange = useCallback((fov: number) => {
    setCameraFov(fov);
    engineRef.current?.setCameraFov(fov);
  }, []);

  const handleToggleFollowActiveChar = useCallback(() => {
    setFollowActiveChar((prev) => {
      const next = !prev;
      engineRef.current?.setCameraFollowActive(next);
      return next;
    });
  }, []);

  const handleCycleAutoCenterMode = useCallback(() => {
    setAutoCenterMode((prev) => {
      const next: AutoCenterMode = prev === 'active' ? 'all' : prev === 'all' ? 'off' : 'active';
      engineRef.current?.setAutoCenterMode(next);
      return next;
    });
  }, []);

  const handleUpdateCameraPreset = useCallback((id: CameraPreset, next: CameraPresetConfig) => {
    setCameraPresets((prev) => {
      const updated = { ...prev, [id]: next };
      saveCameraPresets(updated);
      engineRef.current?.setCameraPresetConfigs(updated);
      engineRef.current?.setCameraPreset(id);
      return updated;
    });
  }, []);

  const handleCaptureCurrentAsPreset = useCallback((id: CameraPreset) => {
    const engine = engineRef.current;
    if (!engine) return;
    const captured = engine.captureCurrentViewAsPreset(id);
    setCameraPresets((prev) => {
      const updated = { ...prev, [id]: captured };
      saveCameraPresets(updated);
      engine.setCameraPresetConfigs(updated);
      return updated;
    });
  }, []);

  const handleResetCameraPreset = useCallback((id: CameraPreset) => {
    const def = { ...DEFAULT_CAMERA_PRESETS[id] };
    setCameraPresets((prev) => {
      const updated = { ...prev, [id]: def };
      saveCameraPresets(updated);
      engineRef.current?.setCameraPresetConfigs(updated);
      engineRef.current?.setCameraPreset(id);
      return updated;
    });
  }, []);

  const handleToggleCamCreatorEnabled = useCallback(() => {
    setCamCreatorEnabled((prev) => {
      const next = !prev;
      if (!next) setCamCreatorPlaying(false);
      return next;
    });
  }, []);

  const handleToggleCamCreatorPlaying = useCallback(() => {
    setCamCreatorPlaying((prev) => !prev);
  }, []);

  const handleApplySimpleCamRecipe = useCallback(
    (recipe: SimpleCameraRecipe, zoomScale: number, cycles: number, curve: CameraKeyframeCurve) => {
      const dur = activeVMD?.duration || 8.0;
      const kfs = createSimpleRecipeKeyframes(
        recipe,
        cameraPresetsRef.current,
        dur,
        zoomScale,
        cycles,
        curve
      );
      setCamKeyframes(kfs);
      setCamCreatorPlaying(true);
    },
    [activeVMD]
  );

  const handleApplySimpleCamChain = useCallback(
    (chain: CameraPreset[], zoomScale: number, cycles: number, curve: CameraKeyframeCurve) => {
      const dur = activeVMD?.duration || 8.0;
      const kfs = buildKeyframesFromPresetChain(chain, cameraPresetsRef.current, dur, {
        zoomScale,
        speedCycles: cycles,
        curve,
      });
      setCamKeyframes(kfs);
      setCamCreatorPlaying(true);
    },
    [activeVMD]
  );

  const handleAddCamKeyframeAtNow = useCallback((presetTag?: CameraPreset) => {
    const engine = engineRef.current;
    if (!engine) return;
    const frame = Math.round((engine.currentTime || 0) * 30);
    let kf: CustomCameraKeyframe;
    if (presetTag) {
      const p = cameraPresetsRef.current[presetTag];
      kf = {
        id: `ckf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        frame,
        yawDeg: p.yawDeg,
        pitchDeg: p.pitchDeg,
        rollDeg: 0,
        distance: p.distance,
        targetYFrac: p.targetYFrac,
        targetOffsetX: p.targetOffsetX,
        fov: p.fov,
        curve: 'smooth',
        presetTag,
      };
      engine.previewCustomKeyframe(kf);
    } else {
      kf = engine.captureCurrentViewAsKeyframe(frame, 'smooth');
    }
    setCamKeyframes((prev) => {
      const filtered = prev.filter((item) => item.frame !== kf.frame);
      return [...filtered, kf].sort((a, b) => a.frame - b.frame);
    });
  }, []);

  const handleUpdateCamKeyframeFromNow = useCallback((id: string) => {
    const engine = engineRef.current;
    if (!engine) return;
    setCamKeyframes((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const snap = engine.captureCurrentViewAsKeyframe(item.frame, item.curve, item.presetTag);
        return { ...snap, id: item.id, rollDeg: item.rollDeg };
      })
    );
  }, []);

  const handleUpdateCamKeyframeFields = useCallback(
    (id: string, patch: Partial<CustomCameraKeyframe>) => {
      setCamKeyframes((prev) => {
        const next = prev
          .map((item) => (item.id === id ? { ...item, ...patch } : item))
          .sort((a, b) => a.frame - b.frame);
        const updated = next.find((item) => item.id === id);
        if (updated && !camCreatorPlaying) {
          engineRef.current?.previewCustomKeyframe(updated);
        }
        return next;
      });
    },
    [camCreatorPlaying]
  );

  const handleDuplicateCamKeyframe = useCallback((id: string) => {
    setCamKeyframes((prev) => {
      const src = prev.find((item) => item.id === id);
      if (!src) return prev;
      const dup: CustomCameraKeyframe = {
        ...src,
        id: `ckf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        frame: src.frame + 30,
      };
      return [...prev, dup].sort((a, b) => a.frame - b.frame);
    });
  }, []);

  const handleDeleteCamKeyframe = useCallback((id: string) => {
    setCamKeyframes((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const handleClearCamKeyframes = useCallback(() => {
    setCamCreatorPlaying(false);
    setCamKeyframes([]);
  }, []);

  const handlePreviewCamKeyframe = useCallback((kf: CustomCameraKeyframe) => {
    setCamCreatorPlaying(false);
    const engine = engineRef.current;
    if (!engine) return;
    engine.currentTime = kf.frame / 30;
    syncTimelineDOM(engine.currentTime, engine.activeVMD?.duration || 8.0);
    engine.previewCustomKeyframe(kf);
  }, [syncTimelineDOM]);

  const handleFocusFace = useCallback(() => {
    engineRef.current?.focusCharacterFace(activeCharIdRef.current || undefined);
    setCameraMode('free360');
  }, []);

  const handleToggleAutoOrbit360 = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    setAutoOrbit360((prev) => {
      const next = !prev;
      engine.setAutoOrbit360(next);
      if (next && engine.cameraMode === 'vmd') {
        engine.setCameraMode(engine.freeViewMode);
        setCameraMode(engine.freeViewMode);
      }
      return next;
    });
  }, []);

  const handleSelectCameraPreset = useCallback((preset: CameraPreset) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setCameraPreset(preset);
    setCameraMode(engine.cameraMode);
  }, []);

  const handleResetCamera = useCallback(() => {
    engineRef.current?.resetCameraView();
    setCameraMode(engineRef.current?.cameraMode || 'free360');
  }, []);

  const handleUndoCamera = useCallback(() => {
    const res = engineRef.current?.undoCamera();
    if (res) {
      setCameraFov(Math.round(res.fov));
      setCameraMode(res.cameraMode);
    }
  }, []);

  const handleRedoCamera = useCallback(() => {
    const res = engineRef.current?.redoCamera();
    if (res) {
      setCameraFov(Math.round(res.fov));
      setCameraMode(res.cameraMode);
    }
  }, []);

  const handleCameraParentBoneChange = useCallback((bone: CameraParentBone) => {
    setCameraParentBone(bone);
    engineRef.current?.setCameraParentBone(bone);
  }, []);

  const handleToggleCameraParentFollowRot = useCallback(() => {
    setCameraParentFollowRot((prev) => {
      const next = !prev;
      engineRef.current?.setCameraParentFollowRot(next);
      return next;
    });
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const target = e.target as HTMLElement | null;
      if (target && /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)) return;
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        if (engineRef.current?.canUndoCamera()) {
          e.preventDefault();
          handleUndoCamera();
        }
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        if (engineRef.current?.canRedoCamera()) {
          e.preventDefault();
          handleRedoCamera();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndoCamera, handleRedoCamera]);

  const handlePhysicsEngineModeChange = useCallback(
    (mode: PhysicsEngineMode) => {
      setPhysicsEngineMode(mode);
      engineRef.current?.setPhysicsEngineMode(mode);
      commitVault({ physicsEngineMode: mode }, true);
    },
    [commitVault]
  );

  const handleZzzPhysicsChange = useCallback(
    (cfg: ZZZPhysicsConfig) => {
      setZzzPhysics(cfg);
      if (engineRef.current) {
        engineRef.current.zzzPhysics = cfg;
      }
      commitVault({ zzzPhysics: cfg });
    },
    [commitVault]
  );

  const handleSecondPhysicsChange = useCallback(
    (cfg: SecondJiggleConfig) => {
      setSecondPhysics(cfg);
      if (engineRef.current) {
        engineRef.current.secondPhysics = cfg;
      }
      commitVault({ secondPhysics: cfg });
    },
    [commitVault]
  );

  const handleZzzCustomPresetsChange = useCallback(
    (list: ZZZCustomPreset[]) => {
      setZzzCustomPresets(list);
      commitVault({ zzzCustomPresets: list }, true);
    },
    [commitVault]
  );

  const handleSecondCustomPresetsChange = useCallback(
    (list: SecondJiggleCustomPreset[]) => {
      setSecondCustomPresets(list);
      commitVault({ secondCustomPresets: list }, true);
    },
    [commitVault]
  );

  const handleExportVaultBackup = useCallback(() => {
    const vault: UserPhysicsVault = {
      version: 1,
      updatedAt: vaultUpdatedAtRef.current,
      physicsEngineMode: physicsEngineModeRef.current,
      zzzPhysics: zzzPhysicsRef.current,
      secondPhysics: secondPhysicsRef.current,
      zzzCustomPresets: zzzCustomPresetsRef.current,
      secondCustomPresets: secondCustomPresetsRef.current,
    };
    const json = exportFullVaultBackupJson(vault);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mmd-studio-physics-vault-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }, []);

  const buildCurrentFullBackup = useCallback((): FullStudioSettingsBackup => {
    const now = Date.now();
    return {
      version: 1,
      updatedAt: vaultUpdatedAtRef.current || now,
      physicsEngineMode: physicsEngineModeRef.current,
      zzzPhysics: zzzPhysicsRef.current,
      secondPhysics: secondPhysicsRef.current,
      zzzCustomPresets: zzzCustomPresetsRef.current,
      secondCustomPresets: secondCustomPresetsRef.current,
      studioSettings: {
        version: STUDIO_SETTINGS_SCHEMA_VERSION,
        updatedAt: now,
        shaderId: shaderIdRef.current,
        shaderSettings: shaderSettingsRef.current,
        backdrop: backdropRef.current,
        showGrid,
        showAxes,
        shadowsEnabled,
        fogEnabled,
        physicsFrozen,
        cameraMode,
        cameraFov,
        followActiveChar,
        autoCenterMode,
        autoOrbit360,
        cameraPresets: cameraPresetsRef.current,
        camKeyframes,
        perfMode,
        maxDprFpsLock,
        audioVolume,
        audioMuted,
        audioOffset,
        lipSync,
        studioBeatEnabled,
        eyeTracking,
        autoBlink,
        videoResolution: videoResolutionRef.current,
        videoFps: videoFpsRef.current,
        transparentSnapshot: transparentSnapshotRef.current,
        showFreeViewHud,
        showFloatingPause,
        activeTab,
        dockCollapsed,
        playbackSpeed,
        loopPlayback,
        uiSettings,
        stageSettings,
        vmdCameraSettings,
      },
    };
  }, [
    activeTab,
    audioMuted,
    audioOffset,
    audioVolume,
    autoBlink,
    autoCenterMode,
    autoOrbit360,
    camKeyframes,
    cameraFov,
    cameraMode,
    dockCollapsed,
    eyeTracking,
    fogEnabled,
    followActiveChar,
    lipSync,
    loopPlayback,
    maxDprFpsLock,
    perfMode,
    physicsFrozen,
    playbackSpeed,
    shadowsEnabled,
    showAxes,
    showFloatingPause,
    showFreeViewHud,
    showGrid,
    studioBeatEnabled,
    uiSettings,
    stageSettings,
    vmdCameraSettings,
  ]);



  const handleSaveAllSettingsNow = useCallback(() => {
    const full = buildCurrentFullBackup();
    const now = Date.now();
    full.updatedAt = now;
    full.studioSettings.updatedAt = now;
    setVaultUpdatedAt(now);
    persistUserVault(full, true);
    persistStudioAppSettings(full.studioSettings, true);
    setExportStatus('Saved all physics, shader, camera & stage settings to browser & IndexedDB storage.');
  }, [buildCurrentFullBackup]);

  const handleExportSettingsBackup = useCallback(() => {
    const full = buildCurrentFullBackup();
    const json = exportFullSettingsBackupJson(full);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dayTag = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `mmd-studio-settings-${dayTag}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    setExportStatus(`Exported settings to device storage (mmd-studio-settings-${dayTag}.json).`);
  }, [buildCurrentFullBackup]);

  const handleImportSettingsBackup = useCallback(
    async (file: File) => {
      const text = await file.text();
      const currentBackup = buildCurrentFullBackup();
      const { backup: restored, hasStudioSettings } = parseFullSettingsBackupJson(text, currentBackup);

      setPhysicsEngineMode(restored.physicsEngineMode);
      setZzzPhysics(restored.zzzPhysics);
      setSecondPhysics(restored.secondPhysics);
      setZzzCustomPresets(restored.zzzCustomPresets);
      setSecondCustomPresets(restored.secondCustomPresets);
      setVaultUpdatedAt(restored.updatedAt);
      persistUserVault(restored, true);

      const eng = engineRef.current;
      if (eng) {
        eng.zzzPhysics = restored.zzzPhysics;
        eng.secondPhysics = restored.secondPhysics;
        eng.setPhysicsEngineMode(restored.physicsEngineMode);
      }

      if (hasStudioSettings) {
        const s = restored.studioSettings;
        setShaderId(s.shaderId);
        setShaderSettings(s.shaderSettings);
        setBackdrop(s.backdrop);
        setShowGrid(s.showGrid);
        setShowAxes(s.showAxes);
        setShadowsEnabled(s.shadowsEnabled);
        setFogEnabled(s.fogEnabled);
        setPhysicsFrozen(s.physicsFrozen);
        setCameraMode(s.cameraMode);
        setCameraFov(s.cameraFov);
        setFollowActiveChar(s.followActiveChar);
        setAutoCenterMode(s.autoCenterMode);
        setAutoOrbit360(s.autoOrbit360);
        setCameraPresets(s.cameraPresets);
        setCamKeyframes(s.camKeyframes);
        setPerfMode(s.perfMode);
        setMaxDprFpsLock(s.maxDprFpsLock ?? 40);
        setAudioVolume(s.audioVolume);
        setAudioMuted(s.audioMuted);
        setAudioOffset(s.audioOffset);
        setLipSync(s.lipSync);
        setStudioBeatEnabled(s.studioBeatEnabled);
        setEyeTracking(s.eyeTracking);
        setAutoBlink(s.autoBlink);
        if (s.videoResolution) setVideoResolution(s.videoResolution);
        if (s.videoFps) setVideoFps(s.videoFps);
        setTransparentSnapshot(s.transparentSnapshot);
        setShowFreeViewHud(s.showFreeViewHud);
        setShowFloatingPause(s.showFloatingPause);
        if (s.activeTab) setActiveTab(s.activeTab);
        if (typeof s.dockCollapsed === 'boolean') setDockCollapsed(s.dockCollapsed);
        if (typeof s.playbackSpeed === 'number') setPlaybackSpeed(s.playbackSpeed);
        if (typeof s.loopPlayback === 'boolean') setLoopPlayback(s.loopPlayback);
        setUiSettings(s.uiSettings);
        setStageSettings(s.stageSettings);
        if (s.vmdCameraSettings) {
          setVmdCameraSettings(s.vmdCameraSettings);
        }

        audioSyncManager.setVolume(s.audioVolume);
        audioSyncManager.setMuted(s.audioMuted);
        audioSyncManager.setProceduralBeatEnabled(s.studioBeatEnabled);
        persistStudioAppSettings(s, true);

        if (eng) {
          eng.setShader(s.shaderId, s.shaderSettings[s.shaderId] ?? DEFAULT_PER_SHADER_PARAMS[s.shaderId]);
          eng.setBackdrop(s.backdrop);
          eng.setShowGrid(s.showGrid);
          eng.setShowAxes(s.showAxes);
          eng.setShadowsEnabled(s.shadowsEnabled);
          eng.setFogEnabled(s.fogEnabled);
          eng.setPhysicsFrozen(s.physicsFrozen);
          eng.setCameraMode(s.cameraMode);
          eng.setCameraFov(s.cameraFov);
          eng.setCameraFollowActive(s.followActiveChar);
          eng.setAutoCenterMode(s.autoCenterMode);
          eng.setAutoOrbit360(s.autoOrbit360);
          eng.setCameraPresetConfigs(s.cameraPresets);
          eng.setMaxDprFpsLock(s.maxDprFpsLock ?? 40);
          eng.setPerformanceMode(s.perfMode);
          eng.setEyeTracking(s.eyeTracking);
          eng.setAutoBlink(s.autoBlink);
          eng.setLipSyncEnabled(s.lipSync);
          eng.setAudioOffset(s.audioOffset);
          eng.playbackSpeed = s.playbackSpeed ?? 1.0;
          eng.setLoopPlayback(s.loopPlayback ?? true);
          if (s.vmdCameraSettings) {
            eng.setVmdCameraSettings(s.vmdCameraSettings);
          }
          const importedPreset = resolveBuiltinStagePreset(s.stageSettings.activeStageId);
          if (importedPreset) {
            eng.loadBuiltinStage(importedPreset);
          } else if (!s.stageSettings.activeStageId) {
            eng.clearStage();
          }
          eng.updateStageSettings(s.stageSettings);
        }
      }

      setExportStatus(`Imported & saved settings from ${file.name}.`);
    },
    [buildCurrentFullBackup]
  );

  const handleImportVaultBackup = useCallback(
    async (file: File) => {
      const text = await file.text();
      const currentVault: UserPhysicsVault = {
        version: 1,
        updatedAt: vaultUpdatedAtRef.current,
        physicsEngineMode: physicsEngineModeRef.current,
        zzzPhysics: zzzPhysicsRef.current,
        secondPhysics: secondPhysicsRef.current,
        zzzCustomPresets: zzzCustomPresetsRef.current,
        secondCustomPresets: secondCustomPresetsRef.current,
      };
      const restored = parseFullVaultBackupJson(text, currentVault);
      setPhysicsEngineMode(restored.physicsEngineMode);
      setZzzPhysics(restored.zzzPhysics);
      setSecondPhysics(restored.secondPhysics);
      setZzzCustomPresets(restored.zzzCustomPresets);
      setSecondCustomPresets(restored.secondCustomPresets);
      setVaultUpdatedAt(restored.updatedAt);
      if (engineRef.current) {
        engineRef.current.zzzPhysics = restored.zzzPhysics;
        engineRef.current.secondPhysics = restored.secondPhysics;
        engineRef.current.setPhysicsEngineMode(restored.physicsEngineMode);
      }
      persistUserVault(restored, true);
    },
    []
  );

  const handleTogglePhysicsFrozen = useCallback(() => {
    setPhysicsFrozen((prev) => {
      const next = !prev;
      engineRef.current?.setPhysicsFrozen(next);
      return next;
    });
  }, []);

  const handleSelectShader = useCallback((id: ShaderId) => {
    const nextParams = shaderSettingsRef.current[id] ?? DEFAULT_PER_SHADER_PARAMS[id];
    setShaderId(id);
    engineRef.current?.setShader(id, nextParams);
  }, []);

  const handleShaderChange = useCallback((id: ShaderId, params: ShaderParams) => {
    setShaderId(id);
    setShaderSettings((prev) => ({ ...prev, [id]: params }));
    engineRef.current?.setShader(id, params);
  }, []);

  const handleResetShader = useCallback((id: ShaderId) => {
    const resetParams = { ...DEFAULT_PER_SHADER_PARAMS[id] };
    setShaderId(id);
    setShaderSettings((prev) => ({ ...prev, [id]: resetParams }));
    engineRef.current?.setShader(id, resetParams);
  }, []);

  const handleBackdropChange = useCallback((b: StageBackdrop) => {
    setBackdrop(b);
    engineRef.current?.setBackdrop(b);
  }, []);

  const handleToggleGrid = useCallback(() => {
    setShowGrid((prev) => {
      const next = !prev;
      engineRef.current?.setShowGrid(next);
      return next;
    });
  }, []);

  const handleToggleAxes = useCallback(() => {
    setShowAxes((prev) => {
      const next = !prev;
      engineRef.current?.setShowAxes(next);
      return next;
    });
  }, []);

  const handleToggleShadows = useCallback(() => {
    setShadowsEnabled((prev) => {
      const next = !prev;
      engineRef.current?.setShadowsEnabled(next);
      return next;
    });
  }, []);

  const handleToggleFog = useCallback(() => {
    setFogEnabled((prev) => {
      const next = !prev;
      engineRef.current?.setFogEnabled(next);
      return next;
    });
  }, []);

  const handleBoneOffsetChange = useCallback((boneName: string, offset: BonePoseOffset) => {
    if (!boneName) return;
    setBoneOffsets((prev) => ({ ...prev, [boneName]: offset }));
    engineRef.current?.setBonePoseOffset(boneName, offset);
  }, []);

  const handleResetSingleBone = useCallback((boneName: string) => {
    if (!boneName) return;
    engineRef.current?.resetSingleBoneOffset(boneName);
    setBoneOffsets((prev) => {
      const next = { ...prev };
      delete next[boneName];
      return next;
    });
  }, []);

  const handleMirrorPose = useCallback(() => {
    const next = engineRef.current?.mirrorActivePose();
    if (next) setBoneOffsets(next);
  }, []);

  const handleCopyPose = useCallback(() => {
    const ok = engineRef.current?.copyActivePose();
    if (ok) setHasCopiedPose(true);
  }, []);

  const handlePastePose = useCallback(() => {
    const pasted = engineRef.current?.pastePoseToActive();
    if (pasted) setBoneOffsets(pasted);
  }, []);

  const handleApplyPosePreset = useCallback((preset: ExtendedPosePreset) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setVMDMotion(null);
    engine.isPlaying = false;
    setActiveVMD(null);
    setActiveCameraVMD(engine.activeCameraVMD);
    setCameraMode(engine.cameraMode);
    setIsPlaying(false);
    engine.applyPosePreset(preset);
    setBoneOffsets({});
  }, []);

  const handleResetPose = useCallback(() => {
    engineRef.current?.clearPoseOverrides();
    setBoneOffsets({});
  }, []);

  const handleTogglePart = useCallback((partId: string, visible: boolean) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setPartVisibility(partId, visible);
    setModelParts((prev) => prev.map((p) => (p.id === partId ? { ...p, visible } : p)));
  }, []);

  const handleTogglePartKeyword = useCallback((keyword: 'skirt' | 'shirt', visible: boolean) => {
    const engine = engineRef.current;
    if (!engine) return;
    const matcher = keyword === 'skirt' ? isSkirtPartName : isShirtPartName;
    const slotParts = engine.activeCharacter?.model.parts || [];
    for (const p of slotParts) {
      if (matcher(p.rawName, p.name)) {
        engine.setPartVisibility(p.id, visible);
      }
    }
    setModelParts((prev) => prev.map((p) => (matcher(p.rawName, p.name) ? { ...p, visible } : p)));
  }, []);

  const handleRestoreAllParts = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setAllPartsVisible(true);
    setModelParts((prev) => prev.map((p) => ({ ...p, visible: true })));
  }, []);

  const handleToggleRecording = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;

    if (isRecordingRef.current) {
      stopRecordingRef.current?.();
      stopRecordingRef.current = null;
      setIsRecording(false);
      return;
    }

    const res = videoResolutionRef.current;
    const fps = videoFpsRef.current;
    const label = `${res.toUpperCase()} ${fps}FPS`;
    setExportStatus(`Recording ${label} video + synced audio...`);
    setIsRecording(true);
    stopRecordingRef.current = engine.start60FPSRecording(
      res,
      fps,
      (blob, ext) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `mmd-studio-${res}-${fps}fps-${Date.now()}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        setExportStatus(`Saved ${label} ${ext.toUpperCase()} (${(blob.size / (1024 * 1024)).toFixed(2)} MB)`);
      },
      (msg) => {
        setIsRecording(false);
        setExportStatus(msg);
      }
    );
  }, []);

  const handleCapturePNG = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    const dataUrl = engine.capturePNG(transparentSnapshotRef.current);
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `mmd-studio-render-${Date.now()}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setExportStatus('Saved PNG snapshot to device.');
  }, []);

  const handleDownloadAPKBundle = useCallback(async () => {
    setExportStatus('Compiling offline FreeWebToAPK HTML5 bundle...');
    try {
      const { fileCount } = await downloadFreeWebToAPKBundle();
      setExportStatus(`FreeWebToAPK .ZIP ready (${fileCount} compiled files) — upload directly to FreeWebToAPK.`);
    } catch (err) {
      setExportStatus(err instanceof Error ? err.message : 'Failed to package FreeWebToAPK bundle.');
    }
  }, []);

  const handleDownloadSourceZip = useCallback(async () => {
    setExportStatus('Packaging WebFreeAPK-ready .zip + source/ folder...');
    try {
      const { fileCount } = await downloadFullSourceZip();
      setExportStatus(`Source .ZIP ready (${fileCount} files, compiled index.html at root + source/).`);
    } catch {
      setExportStatus('Failed to package source zip.');
    }
  }, []);

  const handleTabChange = useCallback((tab: DockTab) => {
    setActiveTab(tab);
    setDockCollapsed(false);
  }, []);

  const handleToggleCollapse = useCallback(() => setDockCollapsed((c) => !c), []);

  const handleToggleMute = useCallback(() => {
    setAudioMuted((prev) => {
      const next = !prev;
      audioSyncManager.setMuted(next);
      return next;
    });
  }, []);

  const handleVolumeChange = useCallback((v: number) => {
    setAudioVolume(v);
    audioSyncManager.setVolume(v);
  }, []);

  const handleAudioOffsetChange = useCallback((sec: number) => {
    setAudioOffset(sec);
    engineRef.current?.setAudioOffset(sec);
  }, []);

  const handleToggleLipSync = useCallback(() => {
    setLipSync((prev) => {
      const next = !prev;
      engineRef.current?.setLipSyncEnabled(next);
      return next;
    });
  }, []);

  const handleRemoveAudio = useCallback(() => {
    audioSyncManager.clearExternalTrack(true);
    setAudioTrack(null);
    setStudioBeatEnabled(false);
    setImportStatus('Audio removed.');
  }, []);

  const handleToggleStudioBeat = useCallback(() => {
    setStudioBeatEnabled((prev) => {
      const next = !prev;
      audioSyncManager.setProceduralBeatEnabled(next);
      return next;
    });
  }, []);

  const handleSelectCharacter = useCallback((id: string) => {
    engineRef.current?.selectCharacter(id);
  }, []);

  const handleCloneCharacter = useCallback((id: string) => {
    engineRef.current?.cloneCharacter(id);
  }, []);

  const handleToggleCharacterVisible = useCallback((id: string, visible: boolean) => {
    engineRef.current?.setCharacterVisibility(id, visible);
  }, []);

  const handleRemoveCharacter = useCallback((id: string) => {
    engineRef.current?.removeCharacter(id);
  }, []);

  const handleApplyFormation = useCallback((formation: CastFormation) => {
    engineRef.current?.applyCastFormation(formation);
  }, []);

  const handleStageInteractionModeChange = useCallback((mode: StageInteractionMode) => {
    setStageInteractionMode(mode);
    engineRef.current?.setStageInteractionMode(mode);
  }, []);

  const handleAddBuiltinModel = useCallback(
    async (v: 'aria_idol' | 'luna_cyber') => {
      const loaded = engineRef.current?.loadBuiltinModel(v, 'add');
      if (loaded) await tryAutoApplySavedForSlot(loaded.id);
    },
    [tryAutoApplySavedForSlot]
  );

  const handleUploadExtraModelFiles = useCallback(
    (files: FileList | File[]) => handleUploadFiles(files, 'add'),
    [handleUploadFiles]
  );

  const handleBodyProportionsChange = useCallback((p: BodyProportions) => {
    if (activeCharIdRef.current) {
      engineRef.current?.setBodyProportions(activeCharIdRef.current, p);
    }
  }, []);

  const handleCharacterTransformChange = useCallback(
    (posX: number, posZ: number, rotationY: number, posY?: number, scale?: number) => {
      if (activeCharIdRef.current) {
        engineRef.current?.setCharacterTransform(
          activeCharIdRef.current,
          posX,
          posZ,
          rotationY,
          posY,
          scale
        );
      }
    },
    []
  );

  const handleResetCharacterTransform = useCallback(() => {
    if (activeCharIdRef.current) {
      engineRef.current?.resetCharacterTransform(activeCharIdRef.current);
    }
  }, []);

  const handleSelectBuiltinModel = useCallback(
    async (v: 'aria_idol' | 'luna_cyber') => {
      const loaded = engineRef.current?.loadBuiltinModel(v, importModeRef.current);
      setActiveBuiltinModel(v);
      if (loaded) await tryAutoApplySavedForSlot(loaded.id);
    },
    [tryAutoApplySavedForSlot]
  );

  const handleSelectBuiltinVMD = useCallback(
    (preset: BuiltinMotionPreset) => {
      const vmd = createBuiltinDanceVMD(preset);
      const engine = engineRef.current;
      if (!engine) return;
      engine.setVMDMotion(vmd);
      engine.isPlaying = true;
      setActiveVMD(vmd);
      setActiveCameraVMD(engine.activeCameraVMD);
      const dur =
        Math.max(
          vmd.duration,
          engine.activeCameraVMD?.duration || 0,
          audioSyncManager.getActiveTrackDuration() || 0
        ) || 8.0;
      syncTimelineDOM(0, dur);
      setIsPlaying(true);
    },
    [syncTimelineDOM]
  );

  const handleClearVMD = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setVMDMotion(null);
    setActiveVMD(null);
    setActiveCameraVMD(engine.activeCameraVMD);
    setCameraMode(engine.cameraMode);
  }, []);

  const handleClearCameraVMD = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setCameraVMD(null);
    setActiveCameraVMD(null);
    setCameraMode(engine.cameraMode);
    setImportStatus('Cleared VMD camera track.');
  }, []);

  const handleVmdCameraSettingsChange = useCallback((next: VmdCameraSettings) => {
    setVmdCameraSettings(next);
    engineRef.current?.setVmdCameraSettings(next);
  }, []);

  const handleUploadDefault = useCallback(
    (files: FileList | File[], target?: 'model' | 'stage' | 'camera') => handleUploadFiles(files, undefined, target),
    [handleUploadFiles]
  );

  const handleUploadCameraVMD = useCallback(
    (files: FileList | File[]) => handleUploadFiles(files, undefined, 'camera'),
    [handleUploadFiles]
  );

  const handleSelectBuiltinStage = useCallback((preset: BuiltinStagePreset) => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.loadBuiltinStage(preset);
    setStageSettings({ ...engine.stageSettings });
    const meta = BUILTIN_STAGE_CATALOG.find((item) => item.preset === preset);
    setImportStatus(`Loaded 3D stage: ${meta?.name ?? preset}`);
  }, []);

  const handleClearStage = useCallback(() => {
    engineRef.current?.clearStage();
    setStageSettings((prev) => ({
      ...prev,
      activeStageId: null,
      stageName: null,
    }));
    setImportStatus('Cleared 3D stage.');
  }, []);

  const handleStageSettingsChange = useCallback((next: StageSettings) => {
    setStageSettings(next);
    engineRef.current?.updateStageSettings(next);
  }, []);

  const handleTriggerImpulse = useCallback((target: TapJiggleZone) => {
    engineRef.current?.injectImpulseAll(target, 1.35);
  }, []);

  const handleToggleSkeleton = useCallback(() => {
    setShowSkeleton((prev) => {
      const next = !prev;
      engineRef.current?.setShowSkeleton(next);
      return next;
    });
  }, []);

  const handleToggleEyeTracking = useCallback(() => {
    setEyeTracking((prev) => {
      const next = !prev;
      engineRef.current?.setEyeTracking(next);
      return next;
    });
  }, []);

  const handleToggleAutoBlink = useCallback(() => {
    setAutoBlink((prev) => {
      const next = !prev;
      engineRef.current?.setAutoBlink(next);
      return next;
    });
  }, []);

  const handleMorphChange = useCallback((name: string, val: number) => {
    setMorphValues((prev) => ({ ...prev, [name]: val }));
    engineRef.current?.setMorphWeight(name, val);
  }, []);

  const handleApplyMorphPreset = useCallback((preset: MorphQuickPreset) => {
    const updated = engineRef.current?.applyMorphPreset(preset);
    if (updated) setMorphValues(updated);
  }, []);

  const handleToggleTransparentSnapshot = useCallback(() => setTransparentSnapshot((t) => !t), []);
  const handleToggleFreeViewHud = useCallback(() => setShowFreeViewHud((v) => !v), []);
  const handleToggleFloatingPause = useCallback(() => setShowFloatingPause((v) => !v), []);
  const handleResetUiSettings = useCallback(() => setUiSettings({ ...DEFAULT_UI_HUD_SETTINGS }), []);
  const handleResetFloatingPausePos = useCallback(() => setPauseResetTrigger((n) => n + 1), []);

  const handleSelectPerfMode = useCallback((mode: PerformanceMode) => {
    setPerfMode(mode);
    engineRef.current?.setPerformanceMode(mode);
  }, []);

  const handleMaxDprFpsLockChange = useCallback((fps: number) => {
    const clean = fps <= 0 ? 0 : Math.min(60, Math.max(15, Math.round(fps)));
    setMaxDprFpsLock(clean);
    engineRef.current?.setMaxDprFpsLock(clean);
  }, []);

  const handleTogglePerfMode = useCallback(() => {
    setPerfMode((prev) => {
      const next: PerformanceMode = prev === 'helio_60fps' ? 'native_max' : 'helio_60fps';
      engineRef.current?.setPerformanceMode(next);
      return next;
    });
  }, []);

  const activeSaveKey = activeSummary?.saveKey || '';
  const hasSavedForActive = Boolean(activeSaveKey && savedModels.some((s) => s.key === activeSaveKey));

  return (
    <div
      className="relative w-full h-[100dvh] bg-[#0b0d12] overflow-hidden"
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragActive(false);
        if (e.dataTransfer.files?.length) {
          setActiveTab('import');
          setDockCollapsed(false);
          handleUploadFiles(e.dataTransfer.files);
        }
      }}
    >
      {/* Isolated 3D WebGL Canvas Mount */}
      <div ref={canvasMountRef} className="absolute inset-0 w-full h-full" />

      {/* Drag & Drop Overlay */}
      {dragActive && (
        <div className="fixed inset-0 z-40 bg-transparent border-2 border-dashed border-[#00f5ff] flex flex-col items-center justify-center pointer-events-none neon-ui">
          <FolderOpen className="w-12 h-12 neon-cyan mb-3" />
          <div className="font-display text-xl font-semibold neon-cyan">
            Drop PMX / PMD, X Stage, VMD Motion, Audio, or ZIP
          </div>
          <div className="text-sm neon-ui mt-1">Instant offline loading with motion-aware jiggle physics</div>
        </div>
      )}

      {/* WebGL Context Lost Banner */}
      {contextLost && (
        <div className="fixed inset-0 z-50 bg-transparent flex flex-col items-center justify-center p-6 text-center neon-ui">
          <div className="font-display text-lg font-semibold neon-pink">WebGL Context Paused</div>
          <p className="text-sm neon-ui mt-1">Restoring 3D viewport cleanly without reloading...</p>
        </div>
      )}

      {/* Ultra-Compact Customisable Neon Top Bar */}
      <header className="fixed top-0 left-0 right-0 z-20 h-9 pl-1 pr-1.5 sm:pl-1.5 sm:pr-3 flex items-center justify-between gap-1 sm:gap-2 ui-header-surface border-b pointer-events-auto neon-ui">
        <div className="absolute bottom-0 left-0 right-0 h-[1.5px] neon-laser-bar pointer-events-none" />
        <div className="flex items-center gap-1 sm:gap-1.5 min-w-0 shrink-0 mr-auto">
          <span className="font-display text-[11.5px] sm:text-sm font-semibold tracking-tight neon-cyan whitespace-nowrap shrink-0">
            MMD Studio
          </span>
          <span ref={fpsTextRef} className="font-mono-tabular text-[9.5px] sm:text-[10px] neon-pink neon-live whitespace-nowrap shrink-0">
            60 FPS
          </span>
          <button
            onClick={handleTogglePerfMode}
            title="Switch between Helio G96 60FPS zero-lag mode and Native Max DPR"
            className={`min-h-[22px] px-1.5 rounded border text-[9.5px] sm:text-[10px] font-semibold whitespace-nowrap shrink-0 bg-transparent ${
              perfMode === 'helio_60fps'
                ? 'border-[#00ffaa] neon-green'
                : 'border-cyan-300/60 neon-ui'
            }`}
          >
            {perfMode === 'helio_60fps' ? (
              <>
                G96<span className="hidden min-[440px]:inline"> 60FPS</span>
              </>
            ) : (
              <>
                Max<span className="hidden min-[440px]:inline"> DPR</span>
                {maxDprFpsLock > 0 ? `·${maxDprFpsLock}` : ''}
              </>
            )}
          </button>
        </div>

        {uiSettings.showTopStats && (
          <div className="hidden md:flex items-center justify-center gap-1.5 text-[11px] neon-ui min-w-0 flex-1 overflow-hidden">
            <span className="font-medium neon-cyan truncate max-w-[160px]">{model?.name || 'Loading...'}</span>
            {cast.length > 1 && (
              <>
                <span aria-hidden="true" className="opacity-70">·</span>
                <span className="font-mono-tabular neon-pink whitespace-nowrap">{cast.length} models</span>
              </>
            )}
            <span aria-hidden="true" className="opacity-70">·</span>
            <span className="font-mono-tabular whitespace-nowrap neon-amber">{renderStats.activeTriangles.toLocaleString()} tris</span>
            <span aria-hidden="true" className="opacity-70">·</span>
            <span className="font-mono-tabular whitespace-nowrap neon-ui">{model?.bones.length || 0}b</span>
            <span aria-hidden="true" className="opacity-70">·</span>
            <span className="font-mono-tabular whitespace-nowrap neon-ui">{model?.vertexCount.toLocaleString() || 0}v</span>
          </div>
        )}

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {!zenMode && (
            <button
              onClick={() => setDiagnosticsOpen(true)}
              title="Polygon Count, Bones & Important Things to Know About Why It Sometimes Lags"
              className="min-h-[24px] px-1.5 sm:px-2 rounded bg-transparent border border-[#00ffaa]/80 text-[10px] sm:text-[10.5px] font-semibold neon-green whitespace-nowrap"
            >
              Bones<span className="hidden sm:inline"> &amp; Lag</span>
            </button>
          )}
          <button
            onClick={() => setZenMode((z) => !z)}
            title={zenMode ? 'Show UI controls' : 'Hide UI controls'}
            className="min-h-[24px] px-1.5 sm:px-2 rounded bg-transparent border border-[#ff4fd8]/85 text-[10.5px] sm:text-[11px] font-semibold neon-pink flex items-center gap-1 whitespace-nowrap"
          >
            {zenMode ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
            <span>{zenMode ? 'Show' : 'Hide'}</span>
          </button>
        </div>
      </header>

      {/* Free View Polygon Counter & Bones Quick HUD (bottom-left on mobile, top-left on md+ to avoid colliding with StudioDock) */}
      {!zenMode && cameraMode === 'free360' && showFreeViewHud && (
        <div
          style={{ transform: `scale(${uiSettings.hudScale})` }}
          className="fixed bottom-2 left-1.5 origin-bottom-left md:top-11 md:bottom-auto md:left-2 md:origin-top-left z-20 pointer-events-auto max-w-[calc(100vw-12px)] md:max-w-[calc(100vw-356px)] neon-ui flex items-stretch gap-1"
        >
          <button
            onClick={() => setDiagnosticsOpen(true)}
            title="Tap to open Polygon Count, Bones & Why It Sometimes Lags guide"
            className="px-2 py-1 rounded-md ui-hud-surface neon-frame-anim border hover:border-[#00ffaa] text-left flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono-tabular leading-tight"
          >
            <span className="font-bold neon-cyan whitespace-nowrap">FREE VIEW</span>
            <span className="neon-amber font-semibold whitespace-nowrap">
              {renderStats.sceneTriangles.toLocaleString()} tris
            </span>
            <span className="neon-pink whitespace-nowrap">
              {renderStats.renderedTriangles.toLocaleString()} drawn
            </span>
            <span className="neon-green whitespace-nowrap">
              {renderStats.activeBones}b ({renderStats.springBones} phys)
            </span>
            <span className="neon-ui/80 whitespace-nowrap">{renderStats.drawCalls} draws</span>
          </button>
          <button
            onClick={handleToggleFreeViewHud}
            title="Hide Free View polygon HUD"
            aria-label="Hide Free View polygon HUD"
            className="px-1.5 rounded-md ui-hud-surface border border-[#ff4fd8]/65 hover:border-[#ff4fd8] neon-pink flex items-center justify-center shrink-0"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Moveable Floating Play/Pause Button */}
      {!zenMode && showFloatingPause && (
        <FloatingPauseButton
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
          opacity={uiSettings.floatingPauseOpacity}
          hudScale={uiSettings.hudScale}
          resetTrigger={pauseResetTrigger}
        />
      )}

      {/* Collapsible Top-Right Studio Panel */}
      {!zenMode && (
        <StudioDock
          activeTab={activeTab}
          onTabChange={handleTabChange}
          collapsed={dockCollapsed}
          onToggleCollapse={handleToggleCollapse}
          isPlaying={isPlaying}
          onTogglePlay={handleTogglePlay}
          loopPlayback={loopPlayback}
          onToggleLoop={handleToggleLoop}
          onStepFrame={handleStepFrame}
          timeTextRef={timeTextRef}
          durationTextRef={durationTextRef}
          frameTextRef={frameTextRef}
          timeRangeRef={timeRangeRef}
          initialTime={engineRef.current?.currentTime ?? 0}
          initialDuration={
            Math.max(
              activeVMD?.duration ?? 0,
              activeCameraVMD?.duration ?? 0,
              audioTrack?.duration ?? 0
            ) || 8
          }
          onSeek={handleSeek}
          playbackSpeed={playbackSpeed}
          onSpeedChange={handleSpeedChange}
          cameraMode={cameraMode}
          cameraFov={cameraFov}
          onCameraFovChange={handleCameraFovChange}
          followActiveChar={followActiveChar}
          onToggleFollowActiveChar={handleToggleFollowActiveChar}
          autoCenterMode={autoCenterMode}
          onCycleAutoCenterMode={handleCycleAutoCenterMode}
          cameraPresets={cameraPresets}
          onUpdateCameraPreset={handleUpdateCameraPreset}
          onCaptureCurrentAsPreset={handleCaptureCurrentAsPreset}
          onResetCameraPreset={handleResetCameraPreset}
          camCreatorEnabled={camCreatorEnabled}
          onToggleCamCreatorEnabled={handleToggleCamCreatorEnabled}
          camCreatorMode={camCreatorMode}
          onCamCreatorModeChange={setCamCreatorMode}
          camCreatorPlaying={camCreatorPlaying}
          onToggleCamCreatorPlaying={handleToggleCamCreatorPlaying}
          camKeyframes={camKeyframes}
          onApplySimpleCamRecipe={handleApplySimpleCamRecipe}
          onApplySimpleCamChain={handleApplySimpleCamChain}
          onAddCamKeyframeAtNow={handleAddCamKeyframeAtNow}
          onUpdateCamKeyframeFromNow={handleUpdateCamKeyframeFromNow}
          onUpdateCamKeyframeFields={handleUpdateCamKeyframeFields}
          onDuplicateCamKeyframe={handleDuplicateCamKeyframe}
          onDeleteCamKeyframe={handleDeleteCamKeyframe}
          onClearCamKeyframes={handleClearCamKeyframes}
          onPreviewCamKeyframe={handlePreviewCamKeyframe}
          onFocusFace={handleFocusFace}
          hasVMDCamera={Boolean(activeCameraVMD?.hasCamera || activeVMD?.hasCamera)}
          activeCameraVMD={activeCameraVMD}
          vmdCameraSettings={vmdCameraSettings}
          onVmdCameraSettingsChange={handleVmdCameraSettingsChange}
          onClearCameraVMD={handleClearCameraVMD}
          onUploadCameraVMD={handleUploadCameraVMD}
          onCameraModeChange={handleCameraModeChange}
          autoOrbit360={autoOrbit360}
          onToggleAutoOrbit360={handleToggleAutoOrbit360}
          onSelectCameraPreset={handleSelectCameraPreset}
          onResetCamera={handleResetCamera}
          canUndoCamera={canUndoCamera}
          canRedoCamera={canRedoCamera}
          onUndoCamera={handleUndoCamera}
          onRedoCamera={handleRedoCamera}
          cameraParentBone={cameraParentBone}
          cameraParentFollowRot={cameraParentFollowRot}
          onCameraParentBoneChange={handleCameraParentBoneChange}
          onToggleCameraParentFollowRot={handleToggleCameraParentFollowRot}
          audioTrack={audioTrack}
          audioMuted={audioMuted}
          onToggleMute={handleToggleMute}
          audioVolume={audioVolume}
          onVolumeChange={handleVolumeChange}
          audioOffset={audioOffset}
          onAudioOffsetChange={handleAudioOffsetChange}
          lipSync={lipSync}
          onToggleLipSync={handleToggleLipSync}
          studioBeatEnabled={studioBeatEnabled}
          onRemoveAudio={handleRemoveAudio}
          onToggleStudioBeat={handleToggleStudioBeat}
          model={model}
          cast={cast}
          activeCharacterId={activeCharacterId}
          onSelectCharacter={handleSelectCharacter}
          onCloneCharacter={handleCloneCharacter}
          onToggleCharacterVisible={handleToggleCharacterVisible}
          onRemoveCharacter={handleRemoveCharacter}
          onApplyFormation={handleApplyFormation}
          importMode={importMode}
          onImportModeChange={setImportMode}
          onAddBuiltinModel={handleAddBuiltinModel}
          onUploadExtraModelFiles={handleUploadExtraModelFiles}
          stageInteractionMode={stageInteractionMode}
          onStageInteractionModeChange={handleStageInteractionModeChange}
          bodyProportions={activeBodyProportions}
          onBodyProportionsChange={handleBodyProportionsChange}
          characterTransform={activeCharacterTransform}
          onCharacterTransformChange={handleCharacterTransformChange}
          onResetCharacterTransform={handleResetCharacterTransform}
          parts={modelParts}
          onTogglePart={handleTogglePart}
          onTogglePartKeyword={handleTogglePartKeyword}
          onRestoreAllParts={handleRestoreAllParts}
          activeBuiltinModel={activeBuiltinModel}
          onSelectBuiltinModel={handleSelectBuiltinModel}
          stageSettings={stageSettings}
          activeStageInfo={activeStageInfo}
          onSelectBuiltinStage={handleSelectBuiltinStage}
          onClearStage={handleClearStage}
          onStageSettingsChange={handleStageSettingsChange}
          activeVMD={activeVMD}
          onSelectBuiltinVMD={handleSelectBuiltinVMD}
          onClearVMD={handleClearVMD}
          onUploadFiles={handleUploadDefault}
          importStatus={importStatus}
          cachedAssets={cachedAssets}
          onLoadCachedAsset={handleLoadCachedAsset}
          onDeleteCachedAsset={handleDeleteCachedAsset}
          savedModels={savedModels}
          hasSavedForActive={hasSavedForActive}
          activeSaveKey={activeSaveKey}
          saveStatus={saveStatus}
          onSaveModelChanges={handleSaveModelChanges}
          onApplySavedChanges={handleApplySavedChanges}
          onDeleteSavedChanges={handleDeleteSavedChanges}
          onExportPMX={handleExportPMX}
          physicsEngineMode={physicsEngineMode}
          onPhysicsEngineModeChange={handlePhysicsEngineModeChange}
          zzzPhysics={zzzPhysics}
          secondPhysics={secondPhysics}
          zzzCustomPresets={zzzCustomPresets}
          secondCustomPresets={secondCustomPresets}
          onZzzCustomPresetsChange={handleZzzCustomPresetsChange}
          onSecondCustomPresetsChange={handleSecondCustomPresetsChange}
          physicsFrozen={physicsFrozen}
          onTogglePhysicsFrozen={handleTogglePhysicsFrozen}
          onZzzPhysicsChange={handleZzzPhysicsChange}
          onSecondPhysicsChange={handleSecondPhysicsChange}
          onTriggerImpulse={handleTriggerImpulse}
          onExportVaultBackup={handleExportVaultBackup}
          onImportVaultBackup={handleImportVaultBackup}
          vaultUpdatedAt={vaultUpdatedAt}
          onOpenDiagnostics={() => setDiagnosticsOpen(true)}
          shaderId={shaderId}
          shaderParams={shaderSettings[shaderId]}
          onSelectShader={handleSelectShader}
          onShaderChange={handleShaderChange}
          onResetShader={handleResetShader}
          backdrop={backdrop}
          onBackdropChange={handleBackdropChange}
          showGrid={showGrid}
          onToggleGrid={handleToggleGrid}
          showAxes={showAxes}
          onToggleAxes={handleToggleAxes}
          shadowsEnabled={shadowsEnabled}
          onToggleShadows={handleToggleShadows}
          fogEnabled={fogEnabled}
          onToggleFog={handleToggleFog}
          showFreeViewHud={showFreeViewHud}
          onToggleFreeViewHud={handleToggleFreeViewHud}
          showSkeleton={showSkeleton}
          onToggleSkeleton={handleToggleSkeleton}
          eyeTracking={eyeTracking}
          onToggleEyeTracking={handleToggleEyeTracking}
          autoBlink={autoBlink}
          onToggleAutoBlink={handleToggleAutoBlink}
          selectedBone={selectedBone}
          onSelectBone={setSelectedBone}
          boneOffset={boneOffsets[selectedBone] || EMPTY_BONE_OFFSET}
          onBoneOffsetChange={handleBoneOffsetChange}
          onApplyPosePreset={handleApplyPosePreset}
          onMirrorPose={handleMirrorPose}
          onCopyPose={handleCopyPose}
          onPastePose={handlePastePose}
          hasCopiedPose={hasCopiedPose}
          onResetSingleBone={handleResetSingleBone}
          onResetPose={handleResetPose}
          morphValues={morphValues}
          onMorphChange={handleMorphChange}
          onApplyMorphPreset={handleApplyMorphPreset}
          videoResolution={videoResolution}
          videoFps={videoFps}
          onResolutionChange={setVideoResolution}
          onFpsChange={setVideoFps}
          isRecording={isRecording}
          recordingSeconds={recordingSeconds}
          onToggleRecording={handleToggleRecording}
          transparentSnapshot={transparentSnapshot}
          onToggleTransparentSnapshot={handleToggleTransparentSnapshot}
          onCapturePNG={handleCapturePNG}
          onDownloadAPKBundle={handleDownloadAPKBundle}
          onDownloadSourceZip={handleDownloadSourceZip}
          onSaveAllSettingsNow={handleSaveAllSettingsNow}
          onExportSettingsBackup={handleExportSettingsBackup}
          onImportSettingsBackup={handleImportSettingsBackup}
          exportStatus={exportStatus}
          uiSettings={uiSettings}
          onUiSettingsChange={setUiSettings}
          onResetUiSettings={handleResetUiSettings}
          showFloatingPause={showFloatingPause}
          onToggleFloatingPause={handleToggleFloatingPause}
          onResetFloatingPausePos={handleResetFloatingPausePos}
          perfMode={perfMode}
          onSelectPerfMode={handleSelectPerfMode}
          maxDprFpsLock={maxDprFpsLock}
          onMaxDprFpsLockChange={handleMaxDprFpsLockChange}
          liveFps={renderStats.fps}
          pixelRatio={renderStats.pixelRatio}
        />
      )}

      {/* Polygon Count, Bones Breakdown & Why It Sometimes Lags Modal */}
      <BonesLagModal
        open={diagnosticsOpen}
        onClose={() => setDiagnosticsOpen(false)}
        stats={renderStats}
        onEnablePerfModeG96={() => {
          setPerfMode('helio_60fps');
          engineRef.current?.setPerformanceMode('helio_60fps');
        }}
        onToggleShadows={handleToggleShadows}
        onSwitchFastShader={handleSelectShader}
        onToggleSkeleton={handleToggleSkeleton}
        onTogglePhysicsFrozen={handleTogglePhysicsFrozen}
        showFreeViewHud={showFreeViewHud}
        onToggleFreeViewHud={handleToggleFreeViewHud}
      />
    </div>
  );
}
