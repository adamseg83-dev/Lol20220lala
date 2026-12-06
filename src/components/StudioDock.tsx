import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Crosshair,
  Download,
  FolderOpen,
  Hand,
  Landmark,
  Layers,
  Move,
  Palette,
  Pause,
  Play,
  Repeat,
  RotateCcw,
  RotateCw,
  Shield,
  Sparkles,
  Unlock,
  User,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import {
  AutoCenterMode,
  BodyProportions,
  BonePoseOffset,
  BuiltinMotionPreset,
  BuiltinStagePreset,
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
  TapJiggleZone,
  UiHudSettings,
  VideoResolutionOption,
  VideoFpsOption,
  ZZZCustomPreset,
  ZZZPhysicsConfig,
  StageSettings,
  VmdCameraSettings,
} from '../types';
import { SimpleCameraRecipe } from '../mmd/CameraPresets';
import { ImportTab } from './dock/ImportTab';
import { StagesTab } from './dock/StagesTab';
import { PhysicsTab } from './dock/PhysicsTab';
import { ShadersTab } from './dock/ShadersTab';
import { FpsBoostTab } from './dock/FpsBoostTab';
import { EditorTab } from './dock/EditorTab';
import { UiTab } from './dock/UiTab';
import { ExportTab } from './dock/ExportTab';

export interface StudioDockProps {
  activeTab: DockTab;
  onTabChange: (tab: DockTab) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;

  // Playback & timeline (DOM-ref driven to eliminate 60fps React re-renders)
  isPlaying: boolean;
  onTogglePlay: () => void;
  loopPlayback: boolean;
  onToggleLoop: () => void;
  onStepFrame: (deltaFrames: number) => void;
  timeTextRef: React.RefObject<HTMLSpanElement | null>;
  durationTextRef: React.RefObject<HTMLSpanElement | null>;
  frameTextRef: React.RefObject<HTMLSpanElement | null>;
  timeRangeRef: React.RefObject<HTMLInputElement | null>;
  initialTime?: number;
  initialDuration?: number;
  onSeek: (time: number) => void;
  playbackSpeed: number;
  onSpeedChange: (speed: number) => void;
  cameraMode: CameraViewMode;
  cameraFov: number;
  onCameraFovChange: (fov: number) => void;
  followActiveChar: boolean;
  onToggleFollowActiveChar: () => void;
  autoCenterMode: AutoCenterMode;
  onCycleAutoCenterMode: () => void;
  cameraPresets: Record<CameraPreset, CameraPresetConfig>;
  onUpdateCameraPreset: (id: CameraPreset, next: CameraPresetConfig) => void;
  onCaptureCurrentAsPreset: (id: CameraPreset) => void;
  onResetCameraPreset: (id: CameraPreset) => void;
  camCreatorEnabled: boolean;
  onToggleCamCreatorEnabled: () => void;
  camCreatorMode: CameraCreatorMode;
  onCamCreatorModeChange: (mode: CameraCreatorMode) => void;
  camCreatorPlaying: boolean;
  onToggleCamCreatorPlaying: () => void;
  camKeyframes: CustomCameraKeyframe[];
  onApplySimpleCamRecipe: (recipe: SimpleCameraRecipe, zoomScale: number, cycles: number, curve: CameraKeyframeCurve) => void;
  onApplySimpleCamChain: (chain: CameraPreset[], zoomScale: number, cycles: number, curve: CameraKeyframeCurve) => void;
  onAddCamKeyframeAtNow: (presetTag?: CameraPreset) => void;
  onUpdateCamKeyframeFromNow: (id: string) => void;
  onUpdateCamKeyframeFields: (id: string, patch: Partial<CustomCameraKeyframe>) => void;
  onDuplicateCamKeyframe: (id: string) => void;
  onDeleteCamKeyframe: (id: string) => void;
  onClearCamKeyframes: () => void;
  onPreviewCamKeyframe: (kf: CustomCameraKeyframe) => void;
  onFocusFace: () => void;
  hasVMDCamera: boolean;
  activeCameraVMD: ParsedVMD | null;
  vmdCameraSettings: VmdCameraSettings;
  onVmdCameraSettingsChange: (next: VmdCameraSettings) => void;
  onClearCameraVMD: () => void;
  onUploadCameraVMD: (files: FileList | File[]) => void;
  onCameraModeChange: (mode: CameraViewMode) => void;
  autoOrbit360: boolean;
  onToggleAutoOrbit360: () => void;
  onSelectCameraPreset: (preset: CameraPreset) => void;
  onResetCamera: () => void;
  canUndoCamera: boolean;
  canRedoCamera: boolean;
  onUndoCamera: () => void;
  onRedoCamera: () => void;
  cameraParentBone: CameraParentBone;
  cameraParentFollowRot: boolean;
  onCameraParentBoneChange: (bone: CameraParentBone) => void;
  onToggleCameraParentFollowRot: () => void;

  // Audio & LipSync
  audioTrack: ImportedAudioTrack | null;
  audioMuted: boolean;
  onToggleMute: () => void;
  audioVolume: number;
  onVolumeChange: (v: number) => void;
  audioOffset: number;
  onAudioOffsetChange: (sec: number) => void;
  lipSync: boolean;
  onToggleLipSync: () => void;
  studioBeatEnabled: boolean;
  onRemoveAudio: () => void;
  onToggleStudioBeat: () => void;

  // Multi-Model Scene Cast & Import
  model: LoadedMMDModel | null;
  cast: SceneCharacterSummary[];
  activeCharacterId: string;
  onSelectCharacter: (id: string) => void;
  onCloneCharacter: (id: string) => void;
  onToggleCharacterVisible: (id: string, visible: boolean) => void;
  onRemoveCharacter: (id: string) => void;
  onApplyFormation: (formation: CastFormation) => void;
  importMode: 'replace' | 'add';
  onImportModeChange: (mode: 'replace' | 'add') => void;
  onAddBuiltinModel: (v: 'aria_idol' | 'luna_cyber') => void;
  onUploadExtraModelFiles: (files: FileList | File[]) => void;

  // Stage Interaction Mode, Model Proportions, Transform & Parts
  stageInteractionMode: StageInteractionMode;
  onStageInteractionModeChange: (mode: StageInteractionMode) => void;
  bodyProportions: BodyProportions;
  onBodyProportionsChange: (p: BodyProportions) => void;
  characterTransform: {
    posX: number;
    posY: number;
    posZ: number;
    rotationY: number;
    scale: number;
    visible: boolean;
  };
  onCharacterTransformChange: (
    posX: number,
    posZ: number,
    rotationY: number,
    posY?: number,
    scale?: number
  ) => void;
  onResetCharacterTransform: () => void;
  parts: ModelPartInfo[];
  onTogglePart: (partId: string, visible: boolean) => void;
  onTogglePartKeyword: (keyword: 'skirt' | 'shirt', visible: boolean) => void;
  onRestoreAllParts: () => void;

  activeBuiltinModel: 'aria_idol' | 'luna_cyber' | 'custom';
  onSelectBuiltinModel: (v: 'aria_idol' | 'luna_cyber') => void;
  stageSettings: StageSettings;
  activeStageInfo: { id: string; name: string; vertexCount: number; triangleCount: number; visible: boolean } | null;
  onSelectBuiltinStage: (preset: BuiltinStagePreset) => void;
  onClearStage: () => void;
  onStageSettingsChange: (next: StageSettings) => void;
  activeVMD: ParsedVMD | null;
  onSelectBuiltinVMD: (preset: BuiltinMotionPreset) => void;
  onClearVMD: () => void;
  onUploadFiles: (files: FileList | File[], target?: 'model' | 'stage' | 'camera') => void;
  importStatus: string;
  cachedAssets: CachedAssetEntry[];
  onLoadCachedAsset: (entry: CachedAssetEntry) => void;
  onDeleteCachedAsset: (id: string) => void;

  // Save Changes on Models
  savedModels: SavedModelState[];
  hasSavedForActive: boolean;
  activeSaveKey: string;
  saveStatus: string;
  onSaveModelChanges: () => void;
  onApplySavedChanges: (key: string) => void;
  onDeleteSavedChanges: (key: string) => void;
  onExportPMX: () => void;

  // Physics (Dual Separated Engines + Update-Safe Vault)
  physicsEngineMode: PhysicsEngineMode;
  onPhysicsEngineModeChange: (mode: PhysicsEngineMode) => void;
  zzzPhysics: ZZZPhysicsConfig;
  secondPhysics: SecondJiggleConfig;
  zzzCustomPresets: ZZZCustomPreset[];
  secondCustomPresets: SecondJiggleCustomPreset[];
  onZzzCustomPresetsChange: (list: ZZZCustomPreset[]) => void;
  onSecondCustomPresetsChange: (list: SecondJiggleCustomPreset[]) => void;
  physicsFrozen: boolean;
  onTogglePhysicsFrozen: () => void;
  onZzzPhysicsChange: (cfg: ZZZPhysicsConfig) => void;
  onSecondPhysicsChange: (cfg: SecondJiggleConfig) => void;
  onTriggerImpulse: (target: TapJiggleZone) => void;
  onExportVaultBackup: () => void;
  onImportVaultBackup: (file: File) => Promise<void>;
  vaultUpdatedAt: number;
  onOpenDiagnostics: () => void;

  // Shaders & Stage
  shaderId: ShaderId;
  shaderParams: ShaderParams;
  onSelectShader: (id: ShaderId) => void;
  onShaderChange: (id: ShaderId, params: ShaderParams) => void;
  onResetShader: (id: ShaderId) => void;
  backdrop: StageBackdrop;
  onBackdropChange: (b: StageBackdrop) => void;
  showGrid: boolean;
  onToggleGrid: () => void;
  showAxes: boolean;
  onToggleAxes: () => void;
  shadowsEnabled: boolean;
  onToggleShadows: () => void;
  fogEnabled: boolean;
  onToggleFog: () => void;
  showFreeViewHud: boolean;
  onToggleFreeViewHud: () => void;

  // Pose & Bone Editor
  showSkeleton: boolean;
  onToggleSkeleton: () => void;
  eyeTracking: boolean;
  onToggleEyeTracking: () => void;
  autoBlink: boolean;
  onToggleAutoBlink: () => void;
  selectedBone: string;
  onSelectBone: (boneName: string) => void;
  boneOffset: BonePoseOffset;
  onBoneOffsetChange: (boneName: string, offset: BonePoseOffset) => void;
  onApplyPosePreset: (preset: ExtendedPosePreset) => void;
  onMirrorPose: () => void;
  onCopyPose: () => void;
  onPastePose: () => void;
  hasCopiedPose: boolean;
  onResetSingleBone: (boneName: string) => void;
  onResetPose: () => void;
  morphValues: Record<string, number>;
  onMorphChange: (name: string, val: number) => void;
  onApplyMorphPreset: (preset: MorphQuickPreset) => void;

  // Export & APK
  videoResolution: VideoResolutionOption;
  videoFps: VideoFpsOption;
  onResolutionChange: (r: VideoResolutionOption) => void;
  onFpsChange: (fps: VideoFpsOption) => void;
  isRecording: boolean;
  recordingSeconds: number;
  onToggleRecording: () => void;
  transparentSnapshot: boolean;
  onToggleTransparentSnapshot: () => void;
  onCapturePNG: () => void;
  onDownloadAPKBundle: () => void;
  onDownloadSourceZip: () => void;
  onSaveAllSettingsNow: () => void;
  onExportSettingsBackup: () => void;
  onImportSettingsBackup: (file: File) => Promise<void>;
  exportStatus: string;

  // UI & HUD Customisation
  uiSettings: UiHudSettings;
  onUiSettingsChange: (next: UiHudSettings) => void;
  onResetUiSettings: () => void;
  showFloatingPause: boolean;
  onToggleFloatingPause: () => void;
  onResetFloatingPausePos: () => void;


  // FPS Boost & Frame Lock
  perfMode: PerformanceMode;
  onSelectPerfMode: (mode: PerformanceMode) => void;
  maxDprFpsLock: number;
  onMaxDprFpsLockChange: (fps: number) => void;
  liveFps: number;
  pixelRatio: number;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

const TAB_ITEMS: { id: DockTab; label: string; icon: React.ReactNode }[] = [
  { id: 'import', label: 'Import', icon: <FolderOpen className="w-3.5 h-3.5" /> },
  { id: 'stages', label: 'Stages', icon: <Landmark className="w-3.5 h-3.5" /> },
  { id: 'physics', label: 'Physics', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'shaders', label: 'Shaders', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'fps_boost', label: 'FPS Boost', icon: <Zap className="w-3.5 h-3.5" /> },
  { id: 'editor', label: 'Editor', icon: <User className="w-3.5 h-3.5" /> },
  { id: 'ui', label: 'UI', icon: <Palette className="w-3.5 h-3.5" /> },
  { id: 'export', label: 'Export', icon: <Download className="w-3.5 h-3.5" /> },
];

const SPEED_STEPS = [0.25, 0.5, 1, 1.5, 2];

export const StudioDock: React.FC<StudioDockProps> = React.memo((props) => {
  const {
    activeTab,
    onTabChange,
    collapsed,
    onToggleCollapse,
    isPlaying,
    onTogglePlay,
    loopPlayback,
    onToggleLoop,
    onStepFrame,
    timeTextRef,
    durationTextRef,
    frameTextRef,
    timeRangeRef,
    initialTime = 0,
    initialDuration = 8,
    onSeek,
    playbackSpeed,
    onSpeedChange,
    cameraMode,
    cameraFov,
    onCameraFovChange,
    followActiveChar,
    onToggleFollowActiveChar,
    autoCenterMode,
    onCycleAutoCenterMode,
    cameraPresets,
    onUpdateCameraPreset,
    onCaptureCurrentAsPreset,
    onResetCameraPreset,
    camCreatorEnabled,
    onToggleCamCreatorEnabled,
    camCreatorMode,
    onCamCreatorModeChange,
    camCreatorPlaying,
    onToggleCamCreatorPlaying,
    camKeyframes,
    onApplySimpleCamRecipe,
    onApplySimpleCamChain,
    onAddCamKeyframeAtNow,
    onUpdateCamKeyframeFromNow,
    onUpdateCamKeyframeFields,
    onDuplicateCamKeyframe,
    onDeleteCamKeyframe,
    onClearCamKeyframes,
    onPreviewCamKeyframe,
    onFocusFace,
    hasVMDCamera,
    activeCameraVMD,
    vmdCameraSettings,
    onVmdCameraSettingsChange,
    onClearCameraVMD,
    onUploadCameraVMD,
    onCameraModeChange,
    autoOrbit360,
    onToggleAutoOrbit360,
    onSelectCameraPreset,
    onResetCamera,
    canUndoCamera,
    canRedoCamera,
    onUndoCamera,
    onRedoCamera,
    cameraParentBone,
    cameraParentFollowRot,
    onCameraParentBoneChange,
    onToggleCameraParentFollowRot,
    audioTrack,
    audioMuted,
    onToggleMute,
    audioVolume,
    onVolumeChange,
    audioOffset,
    onAudioOffsetChange,
    lipSync,
    onToggleLipSync,
    studioBeatEnabled,
    onRemoveAudio,
    onToggleStudioBeat,
    model,
    cast,
    activeCharacterId,
    onSelectCharacter,
    onCloneCharacter,
    onToggleCharacterVisible,
    onRemoveCharacter,
    onApplyFormation,
    importMode,
    onImportModeChange,
    onAddBuiltinModel,
    onUploadExtraModelFiles,
    stageInteractionMode,
    onStageInteractionModeChange,
    bodyProportions,
    onBodyProportionsChange,
    characterTransform,
    onCharacterTransformChange,
    onResetCharacterTransform,
    parts,
    onTogglePart,
    onTogglePartKeyword,
    onRestoreAllParts,
    activeBuiltinModel,
    onSelectBuiltinModel,
    stageSettings,
    activeStageInfo,
    onSelectBuiltinStage,
    onClearStage,
    onStageSettingsChange,
    activeVMD,
    onSelectBuiltinVMD,
    onClearVMD,
    onUploadFiles,
    importStatus,
    cachedAssets,
    onLoadCachedAsset,
    onDeleteCachedAsset,
    savedModels,
    hasSavedForActive,
    activeSaveKey,
    saveStatus,
    onSaveModelChanges,
    onApplySavedChanges,
    onDeleteSavedChanges,
    onExportPMX,
    physicsEngineMode,
    onPhysicsEngineModeChange,
    zzzPhysics,
    secondPhysics,
    zzzCustomPresets,
    secondCustomPresets,
    onZzzCustomPresetsChange,
    onSecondCustomPresetsChange,
    physicsFrozen,
    onTogglePhysicsFrozen,
    onZzzPhysicsChange,
    onSecondPhysicsChange,
    onTriggerImpulse,
    onExportVaultBackup,
    onImportVaultBackup,
    vaultUpdatedAt,
    onOpenDiagnostics,
    shaderId,
    shaderParams,
    onSelectShader,
    onShaderChange,
    onResetShader,
    backdrop,
    onBackdropChange,
    showGrid,
    onToggleGrid,
    showAxes,
    onToggleAxes,
    shadowsEnabled,
    onToggleShadows,
    fogEnabled,
    onToggleFog,
    showFreeViewHud,
    onToggleFreeViewHud,
    showSkeleton,
    onToggleSkeleton,
    eyeTracking,
    onToggleEyeTracking,
    autoBlink,
    onToggleAutoBlink,
    selectedBone,
    onSelectBone,
    boneOffset,
    onBoneOffsetChange,
    onApplyPosePreset,
    onMirrorPose,
    onCopyPose,
    onPastePose,
    hasCopiedPose,
    onResetSingleBone,
    onResetPose,
    morphValues,
    onMorphChange,
    onApplyMorphPreset,
    videoResolution,
    videoFps,
    onResolutionChange,
    onFpsChange,
    isRecording,
    recordingSeconds,
    onToggleRecording,
    transparentSnapshot,
    onToggleTransparentSnapshot,
    onCapturePNG,
    onDownloadAPKBundle,
    onDownloadSourceZip,
    onSaveAllSettingsNow,
    onExportSettingsBackup,
    onImportSettingsBackup,
    exportStatus,
    uiSettings,
    onUiSettingsChange,
    onResetUiSettings,
    showFloatingPause,
    onToggleFloatingPause,
    onResetFloatingPausePos,

    perfMode,
    onSelectPerfMode,
    maxDprFpsLock,
    onMaxDprFpsLockChange,
    liveFps,
    pixelRatio,
  } = props;

  const [uiScale, setUiScale] = useState<number>(0.7);

  // Lazy-mount each tab on first visit, then keep warm in DOM via hidden CSS class for <4ms tab switching
  const [visitedTabs, setVisitedTabs] = useState<Record<DockTab, boolean>>(() => ({
    import: activeTab === 'import',
    stages: activeTab === 'stages',
    physics: activeTab === 'physics',
    shaders: activeTab === 'shaders',
    fps_boost: activeTab === 'fps_boost',
    editor: activeTab === 'editor',
    ui: activeTab === 'ui',
    export: activeTab === 'export',
  }));

  useEffect(() => {
    setVisitedTabs((prev) => (prev[activeTab] ? prev : { ...prev, [activeTab]: true }));
  }, [activeTab]);

  // Per-section scroll-safe precautions against accidental touch dragging while scrolling
  const [stagesLocked, setStagesLocked] = useState(false);
  const [physicsLocked, setPhysicsLocked] = useState(false);
  const [shaderControlsLocked, setShaderControlsLocked] = useState(true);
  const [shapeLocked, setShapeLocked] = useState(true);
  const [poseLocked, setPoseLocked] = useState(true);
  const [morphsLocked, setMorphsLocked] = useState(true);
  const [uiLocked, setUiLocked] = useState(false);

  const toggleStagesLock = useCallback(() => setStagesLocked((l) => !l), []);
  const togglePhysicsLock = useCallback(() => setPhysicsLocked((l) => !l), []);
  const toggleShaderLock = useCallback(() => setShaderControlsLocked((l) => !l), []);
  const toggleShapeLock = useCallback(() => setShapeLocked((l) => !l), []);
  const togglePoseLock = useCallback(() => setPoseLocked((l) => !l), []);
  const toggleMorphsLock = useCallback(() => setMorphsLocked((l) => !l), []);
  const toggleUiLock = useCallback(() => setUiLocked((l) => !l), []);

  const anySliderUnlocked =
    !stagesLocked ||
    !physicsLocked ||
    !shaderControlsLocked ||
    !shapeLocked ||
    !poseLocked ||
    !morphsLocked ||
    !uiLocked;

  const toggleAllSliderLocks = useCallback(() => {
    const nextLocked = anySliderUnlocked;
    setStagesLocked(nextLocked);
    setPhysicsLocked(nextLocked);
    setShaderControlsLocked(nextLocked);
    setShapeLocked(nextLocked);
    setPoseLocked(nextLocked);
    setMorphsLocked(nextLocked);
    setUiLocked(nextLocked);
  }, [anySliderUnlocked]);

  const cycleStageMode = useCallback(() => {
    if (stageInteractionMode === 'jiggle') onStageInteractionModeChange('move_xz');
    else if (stageInteractionMode === 'move_xz') onStageInteractionModeChange('rotate_y');
    else onStageInteractionModeChange('jiggle');
  }, [stageInteractionMode, onStageInteractionModeChange]);

  const cycleSpeed = useCallback(() => {
    const idx = SPEED_STEPS.indexOf(playbackSpeed);
    const next = SPEED_STEPS[(idx + 1) % SPEED_STEPS.length];
    onSpeedChange(next);
  }, [playbackSpeed, onSpeedChange]);

  return (
    <div className="fixed top-10 right-1.5 z-20 flex flex-col items-end pointer-events-none neon-ui">
      {/* Top-Right Size Adjuster + Quick Touch Mode + Auto-Center + Collapse Pill */}
      <div className="pointer-events-auto ui-hud-strip mb-1 flex flex-wrap items-center justify-end gap-1 max-w-[calc(100vw-12px)]">
        <button
          onClick={onToggleFreeViewHud}
          title="Turn the bottom Free View polygon & bones HUD ON or OFF"
          className={`flex items-center gap-1 px-2 py-0.5 rounded-md bg-transparent border text-[10px] font-semibold min-h-[22px] ${
            showFreeViewHud
              ? 'border-[#00f5ff]/85 neon-cyan'
              : 'border-cyan-300/35 neon-ui opacity-60'
          }`}
        >
          <Activity className="w-2.5 h-2.5" />
          <span>Poly HUD {showFreeViewHud ? 'ON' : 'OFF'}</span>
        </button>

        <button
          onClick={onCycleAutoCenterMode}
          title="Keep model(s) centered on screen (Active Model / All Cast / OFF)"
          className={`flex items-center gap-1 px-2 py-0.5 rounded-md bg-transparent border text-[10px] font-semibold min-h-[22px] ${
            autoCenterMode !== 'off'
              ? 'border-[#00ffaa] neon-green'
              : 'border-cyan-300/40 neon-ui opacity-70'
          }`}
        >
          <Crosshair className="w-2.5 h-2.5" />
          <span>{autoCenterMode === 'all' ? 'Center All' : autoCenterMode === 'active' ? 'Centered' : 'Free Pan'}</span>
        </button>

        <button
          onClick={cycleStageMode}
          title="Tap/Drag characters directly on stage (#1, #2, #3...)"
          className={`flex items-center gap-1 px-2 py-0.5 rounded-md bg-transparent border text-[10px] font-semibold min-h-[22px] ${
            stageInteractionMode === 'move_xz'
              ? 'border-[#00ffaa] neon-green'
              : stageInteractionMode === 'rotate_y'
              ? 'border-[#ffe135] neon-amber'
              : 'border-[#ff4fd8]/80 neon-pink'
          }`}
        >
          {stageInteractionMode === 'move_xz' ? (
            <Move className="w-2.5 h-2.5" />
          ) : stageInteractionMode === 'rotate_y' ? (
            <RotateCw className="w-2.5 h-2.5" />
          ) : (
            <Hand className="w-2.5 h-2.5" />
          )}
          <span>
            {stageInteractionMode === 'move_xz'
              ? 'Drag Char'
              : stageInteractionMode === 'rotate_y'
              ? 'Turn Char'
              : 'Poke'}
          </span>
        </button>

        {!collapsed && (
          <div className="flex items-center rounded-md bg-transparent border border-[#00f5ff]/85 min-h-[22px]">
            <button
              onClick={() => setUiScale((s) => Math.max(0.5, Number((s - 0.1).toFixed(2))))}
              aria-label="Decrease UI size"
              className="px-1.5 py-0.5 text-[10px] font-bold neon-cyan hover:opacity-80"
            >
              -
            </button>
            <span className="px-1 text-[9.5px] font-mono-tabular neon-ui">
              {Math.round(uiScale * 100)}%
            </span>
            <button
              onClick={() => setUiScale((s) => Math.min(1.0, Number((s + 0.1).toFixed(2))))}
              aria-label="Increase UI size"
              className="px-1.5 py-0.5 text-[10px] font-bold neon-cyan hover:opacity-80"
            >
              +
            </button>
          </div>
        )}

        <button
          onClick={onToggleCollapse}
          className="flex items-center gap-1 px-2 py-0.5 rounded-md bg-transparent border border-[#00f5ff] neon-frame-anim text-[10px] font-semibold neon-cyan min-h-[22px]"
        >
          {collapsed ? <ChevronDown className="w-3 h-3 neon-cyan" /> : <ChevronUp className="w-3 h-3 neon-cyan" />}
          <span>{collapsed ? 'Show Studio' : 'Hide Panel'}</span>
        </button>
      </div>

      {/* Main Top-Right Customisable Neon Studio Panel (Scaled cleanly on GPU) */}
      <div
        style={{ transform: `scale(${uiScale})`, transformOrigin: 'top right' }}
        className={`w-[min(328px,calc(100vw-12px))] ui-panel-surface border overflow-hidden flex flex-col neon-frame-anim ${
          collapsed ? 'hidden' : 'pointer-events-auto'
        }`}
      >
        <div className="h-[2px] w-full neon-laser-bar shrink-0" />

        {/* Horizontal Sector Navigation Strip */}
        <div className="flex items-center gap-1 px-1.5 py-1.5 border-b border-[#00f5ff]/45 bg-transparent overflow-x-auto studio-hscroll shrink-0">
          {TAB_ITEMS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => onTabChange(tab.id)}
                className={`shrink-0 whitespace-nowrap min-h-[26px] px-2.5 rounded-md flex items-center gap-1 text-[10.5px] font-semibold border bg-transparent ${
                  active
                    ? 'neon-cyan border-[#00f5ff]'
                    : 'neon-ui border-cyan-300/35 hover:border-[#00f5ff]/75'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Two-Row Non-Overlapping Playback & Quick MMD Frame Strip */}
        <div className="px-2 py-1.5 border-b border-[#00f5ff]/40 space-y-1.5 bg-transparent shrink-0">
          <div className="flex items-center gap-1 min-w-0">
            <button
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-6 h-6 rounded bg-transparent border border-[#00f5ff] neon-cyan flex items-center justify-center shrink-0"
            >
              {isPlaying ? <Pause className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current ml-0.5" />}
            </button>

            <span ref={timeTextRef} className="font-mono-tabular text-[10px] neon-cyan neon-live shrink-0">
              {formatTime(initialTime)}
            </span>

            <input
              ref={timeRangeRef}
              type="range"
              min={0}
              max={Math.max(0.1, initialDuration)}
              step={0.01}
              defaultValue={Math.min(initialTime, initialDuration)}
              onChange={(e) => onSeek(parseFloat(e.target.value))}
              className="studio-slider flex-1 min-w-0"
            />

            <span ref={durationTextRef} className="font-mono-tabular text-[10px] neon-ui neon-live shrink-0">
              {formatTime(initialDuration)}
            </span>

            <span
              ref={frameTextRef}
              className="font-mono-tabular text-[9.5px] neon-amber neon-live shrink-0 pl-0.5"
              title="MMD 30FPS Frame Counter"
            >
              F{Math.round(initialTime * 30)}
            </span>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
            <button
              onClick={() => onSeek(0)}
              title="Jump to frame 0"
              className="shrink-0 min-h-[24px] px-1.5 rounded bg-transparent border border-cyan-300/45 text-[9.5px] font-mono-tabular neon-ui hover:border-[#00f5ff]"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>

            <button
              onClick={() => onStepFrame(-1)}
              title="Step -1 frame (30fps)"
              className="shrink-0 min-h-[24px] px-1.5 rounded bg-transparent border border-cyan-300/45 text-[9.5px] font-mono-tabular neon-ui hover:border-[#00f5ff] flex items-center"
            >
              <ChevronLeft className="w-2.5 h-2.5" />1f
            </button>

            <button
              onClick={() => onStepFrame(1)}
              title="Step +1 frame (30fps)"
              className="shrink-0 min-h-[24px] px-1.5 rounded bg-transparent border border-cyan-300/45 text-[9.5px] font-mono-tabular neon-ui hover:border-[#00f5ff] flex items-center"
            >
              1f<ChevronRight className="w-2.5 h-2.5" />
            </button>

            <button
              onClick={onToggleLoop}
              title="Loop playback"
              className={`shrink-0 min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold flex items-center gap-0.5 border bg-transparent ${
                loopPlayback ? 'border-[#00ffaa] neon-green' : 'border-cyan-300/35 neon-ui opacity-65'
              }`}
            >
              <Repeat className="w-2.5 h-2.5" />
            </button>

            <button
              onClick={cycleSpeed}
              className="shrink-0 whitespace-nowrap min-h-[24px] px-1.5 rounded bg-transparent border border-cyan-300/45 text-[9.5px] font-mono-tabular neon-ui hover:border-[#00f5ff]"
              title="Cycle playback speed"
            >
              {playbackSpeed}x
            </button>

            <button
              onClick={() => {
                if (cameraMode === 'vmd') onCameraModeChange('free360');
                else if (hasVMDCamera) onCameraModeChange('vmd');
                else onResetCamera();
              }}
              className={`shrink-0 whitespace-nowrap min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold flex items-center gap-1 border bg-transparent ${
                cameraMode === 'vmd'
                  ? 'neon-pink border-[#ff4fd8]'
                  : 'neon-cyan border-[#00f5ff]/85'
              }`}
              title={hasVMDCamera ? 'Switch 360° Free View or VMD Camera' : 'Reset 360° Camera'}
            >
              <Camera className="w-2.5 h-2.5" />
              <span>{cameraMode === 'vmd' ? 'VMD' : '360°'}</span>
            </button>

            <button
              onClick={onToggleMute}
              aria-label={audioMuted ? 'Unmute audio' : 'Mute audio'}
              className={`shrink-0 min-w-[24px] min-h-[24px] rounded bg-transparent border flex items-center justify-center ${
                audioMuted ? 'border-[#ff4fd8]/80' : 'border-[#00f5ff]/70'
              }`}
            >
              {audioMuted ? <VolumeX className="w-3 h-3 neon-pink" /> : <Volume2 className="w-3 h-3 neon-cyan" />}
            </button>

            <button
              onClick={toggleAllSliderLocks}
              title={anySliderUnlocked ? 'Lock all settings sliders so scrolling cannot move them' : 'Unlock all settings sliders'}
              className={`shrink-0 whitespace-nowrap min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border bg-transparent flex items-center gap-0.5 ${
                anySliderUnlocked
                  ? 'border-[#ffe135] neon-amber'
                  : 'border-[#00f5ff]/80 neon-cyan'
              }`}
            >
              {anySliderUnlocked ? <Unlock className="w-2.5 h-2.5" /> : <Shield className="w-2.5 h-2.5" />}
              <span>{anySliderUnlocked ? 'Lock' : 'Safe'}</span>
            </button>

            <button
              onClick={() => onTriggerImpulse('all')}
              className="shrink-0 whitespace-nowrap min-h-[24px] px-1.5 rounded bg-transparent border border-[#ff4fd8] neon-pink text-[9.5px] font-semibold active:scale-95"
            >
              Bounce
            </button>
          </div>
        </div>

        {/* Vertical Scrollable List Body (Warm Cached Tabs) */}
        <div
          style={{ maxHeight: `calc(min(82dvh, 100dvh - 104px) / ${uiScale} - 108px)` }}
          className="p-2.5 overflow-y-auto overflow-x-hidden studio-scroll bg-transparent"
        >
          {visitedTabs.import && (
            <div className={activeTab === 'import' ? 'block dock-tab-panel' : 'hidden'}>
              <ImportTab
                cast={cast}
                activeCharacterId={activeCharacterId}
                importMode={importMode}
                activeBuiltinModel={activeBuiltinModel}
                activeVMD={activeVMD}
                activeCameraVMD={activeCameraVMD}
                audioTrack={audioTrack}
                audioVolume={audioVolume}
                audioOffset={audioOffset}
                lipSync={lipSync}
                importStatus={importStatus}
                cachedAssets={cachedAssets}
                onImportModeChange={onImportModeChange}
                onUploadFiles={onUploadFiles}
                onSelectBuiltinModel={onSelectBuiltinModel}
                onAddBuiltinModel={onAddBuiltinModel}
                activeStageInfo={activeStageInfo}
                onClearStage={onClearStage}
                onOpenStagesTab={() => onTabChange('stages')}
                onSelectBuiltinVMD={onSelectBuiltinVMD}
                onClearVMD={onClearVMD}
                onClearCameraVMD={onClearCameraVMD}
                onSelectCharacter={onSelectCharacter}
                onCloneCharacter={onCloneCharacter}
                onToggleCharacterVisible={onToggleCharacterVisible}
                onRemoveCharacter={onRemoveCharacter}
                onVolumeChange={onVolumeChange}
                onAudioOffsetChange={onAudioOffsetChange}
                onToggleLipSync={onToggleLipSync}
                studioBeatEnabled={studioBeatEnabled}
                onRemoveAudio={onRemoveAudio}
                onToggleStudioBeat={onToggleStudioBeat}
                onLoadCachedAsset={onLoadCachedAsset}
                onDeleteCachedAsset={onDeleteCachedAsset}
              />
            </div>
          )}

          {visitedTabs.stages && (
            <div className={activeTab === 'stages' ? 'block dock-tab-panel' : 'hidden'}>
              <StagesTab
                stageSettings={stageSettings}
                activeStageInfo={activeStageInfo}
                locked={stagesLocked}
                onToggleLock={toggleStagesLock}
                onSelectBuiltinStage={onSelectBuiltinStage}
                onClearStage={onClearStage}
                onStageSettingsChange={onStageSettingsChange}
                onUploadStageFiles={onUploadFiles}
              />
            </div>
          )}

          {visitedTabs.physics && (
            <div className={activeTab === 'physics' ? 'block dock-tab-panel' : 'hidden'}>
              <PhysicsTab
                physicsEngineMode={physicsEngineMode}
                onPhysicsEngineModeChange={onPhysicsEngineModeChange}
                zzzPhysics={zzzPhysics}
                secondPhysics={secondPhysics}
                zzzCustomPresets={zzzCustomPresets}
                secondCustomPresets={secondCustomPresets}
                onZzzCustomPresetsChange={onZzzCustomPresetsChange}
                onSecondCustomPresetsChange={onSecondCustomPresetsChange}
                physicsFrozen={physicsFrozen}
                onTogglePhysicsFrozen={onTogglePhysicsFrozen}
                locked={physicsLocked}
                onToggleLock={togglePhysicsLock}
                onPhysicsChange={onZzzPhysicsChange}
                onSecondPhysicsChange={onSecondPhysicsChange}
                onTriggerImpulse={onTriggerImpulse}
                onExportVaultBackup={onExportVaultBackup}
                onImportVaultBackup={onImportVaultBackup}
                vaultUpdatedAt={vaultUpdatedAt}
              />
            </div>
          )}

          {visitedTabs.shaders && (
            <div className={activeTab === 'shaders' ? 'block dock-tab-panel' : 'hidden'}>
              <ShadersTab
                shaderId={shaderId}
                shaderParams={shaderParams}
                backdrop={backdrop}
                showGrid={showGrid}
                showAxes={showAxes}
                shadowsEnabled={shadowsEnabled}
                fogEnabled={fogEnabled}
                locked={shaderControlsLocked}
                onToggleLock={toggleShaderLock}
                onSelectShader={onSelectShader}
                onShaderChange={onShaderChange}
                onResetShader={onResetShader}
                onBackdropChange={onBackdropChange}
                onToggleGrid={onToggleGrid}
                onToggleAxes={onToggleAxes}
                onToggleShadows={onToggleShadows}
                onToggleFog={onToggleFog}
              />
            </div>
          )}



          {visitedTabs.fps_boost && (
            <div className={activeTab === 'fps_boost' ? 'block dock-tab-panel' : 'hidden'}>
              <FpsBoostTab
                perfMode={perfMode}
                onSelectPerfMode={onSelectPerfMode}
                maxDprFpsLock={maxDprFpsLock}
                onMaxDprFpsLockChange={onMaxDprFpsLockChange}
                liveFps={liveFps}
                pixelRatio={pixelRatio}
              />
            </div>
          )}

          {visitedTabs.editor && (
            <div className={activeTab === 'editor' ? 'block dock-tab-panel' : 'hidden'}>
              <EditorTab
                model={model}
                cast={cast}
                activeCharacterId={activeCharacterId}
                bodyProportions={bodyProportions}
                characterTransform={characterTransform}
                stageInteractionMode={stageInteractionMode}
                parts={parts}
                cameraMode={cameraMode}
                cameraFov={cameraFov}
                followActiveChar={followActiveChar}
                autoCenterMode={autoCenterMode}
                cameraPresets={cameraPresets}
                camCreatorEnabled={camCreatorEnabled}
                camCreatorMode={camCreatorMode}
                camCreatorPlaying={camCreatorPlaying}
                camKeyframes={camKeyframes}
                hasVMDCamera={hasVMDCamera}
                activeCameraVMD={activeCameraVMD}
                vmdCameraSettings={vmdCameraSettings}
                autoOrbit360={autoOrbit360}
                showSkeleton={showSkeleton}
                showAxes={showAxes}
                eyeTracking={eyeTracking}
                autoBlink={autoBlink}
                lipSync={lipSync}
                selectedBone={selectedBone}
                boneOffset={boneOffset}
                hasCopiedPose={hasCopiedPose}
                morphValues={morphValues}
                savedModels={savedModels}
                hasSavedForActive={hasSavedForActive}
                activeSaveKey={activeSaveKey}
                saveStatus={saveStatus}
                shapeLocked={shapeLocked}
                poseLocked={poseLocked}
                morphsLocked={morphsLocked}
                onToggleShapeLock={toggleShapeLock}
                onTogglePoseLock={togglePoseLock}
                onToggleMorphsLock={toggleMorphsLock}
                onSaveModelChanges={onSaveModelChanges}
                onExportPMX={onExportPMX}
                onApplySavedChanges={onApplySavedChanges}
                onDeleteSavedChanges={onDeleteSavedChanges}
                onAddBuiltinModel={onAddBuiltinModel}
                onUploadExtraModelFiles={onUploadExtraModelFiles}
                onSelectCharacter={onSelectCharacter}
                onCloneCharacter={onCloneCharacter}
                onToggleCharacterVisible={onToggleCharacterVisible}
                onRemoveCharacter={onRemoveCharacter}
                onApplyFormation={onApplyFormation}
                onStageInteractionModeChange={onStageInteractionModeChange}
                onBodyProportionsChange={onBodyProportionsChange}
                onCharacterTransformChange={onCharacterTransformChange}
                onResetCharacterTransform={onResetCharacterTransform}
                onTogglePart={onTogglePart}
                onTogglePartKeyword={onTogglePartKeyword}
                onRestoreAllParts={onRestoreAllParts}
                onCameraModeChange={onCameraModeChange}
                onCameraFovChange={onCameraFovChange}
                onToggleFollowActiveChar={onToggleFollowActiveChar}
                onCycleAutoCenterMode={onCycleAutoCenterMode}
                onUpdateCameraPreset={onUpdateCameraPreset}
                onCaptureCurrentAsPreset={onCaptureCurrentAsPreset}
                onResetCameraPreset={onResetCameraPreset}
                onToggleCamCreatorEnabled={onToggleCamCreatorEnabled}
                onCamCreatorModeChange={onCamCreatorModeChange}
                onToggleCamCreatorPlaying={onToggleCamCreatorPlaying}
                onApplySimpleCamRecipe={onApplySimpleCamRecipe}
                onApplySimpleCamChain={onApplySimpleCamChain}
                onAddCamKeyframeAtNow={onAddCamKeyframeAtNow}
                onUpdateCamKeyframeFromNow={onUpdateCamKeyframeFromNow}
                onUpdateCamKeyframeFields={onUpdateCamKeyframeFields}
                onDuplicateCamKeyframe={onDuplicateCamKeyframe}
                onDeleteCamKeyframe={onDeleteCamKeyframe}
                onClearCamKeyframes={onClearCamKeyframes}
                onPreviewCamKeyframe={onPreviewCamKeyframe}
                onFocusFace={onFocusFace}
                onToggleAutoOrbit360={onToggleAutoOrbit360}
                onSelectCameraPreset={onSelectCameraPreset}
                onResetCamera={onResetCamera}
                canUndoCamera={canUndoCamera}
                canRedoCamera={canRedoCamera}
                onUndoCamera={onUndoCamera}
                onRedoCamera={onRedoCamera}
                cameraParentBone={cameraParentBone}
                cameraParentFollowRot={cameraParentFollowRot}
                onCameraParentBoneChange={onCameraParentBoneChange}
                onToggleCameraParentFollowRot={onToggleCameraParentFollowRot}
                onVmdCameraSettingsChange={onVmdCameraSettingsChange}
                onClearCameraVMD={onClearCameraVMD}
                onUploadCameraVMD={onUploadCameraVMD}
                onApplyPosePreset={onApplyPosePreset}
                onMirrorPose={onMirrorPose}
                onCopyPose={onCopyPose}
                onPastePose={onPastePose}
                onResetSingleBone={onResetSingleBone}
                onResetPose={onResetPose}
                onToggleSkeleton={onToggleSkeleton}
                onToggleAxes={onToggleAxes}
                onToggleEyeTracking={onToggleEyeTracking}
                onToggleAutoBlink={onToggleAutoBlink}
                onToggleLipSync={onToggleLipSync}
                onSelectBone={onSelectBone}
                onBoneOffsetChange={onBoneOffsetChange}
                onMorphChange={onMorphChange}
                onApplyMorphPreset={onApplyMorphPreset}
                onOpenDiagnostics={onOpenDiagnostics}
                showFreeViewHud={showFreeViewHud}
                onToggleFreeViewHud={onToggleFreeViewHud}
              />
            </div>
          )}

          {visitedTabs.ui && (
            <div className={activeTab === 'ui' ? 'block dock-tab-panel' : 'hidden'}>
              <UiTab
                uiSettings={uiSettings}
                showFreeViewHud={showFreeViewHud}
                showFloatingPause={showFloatingPause}
                locked={uiLocked}
                onToggleLock={toggleUiLock}
                onUiSettingsChange={onUiSettingsChange}
                onResetUiSettings={onResetUiSettings}
                onToggleFreeViewHud={onToggleFreeViewHud}
                onToggleFloatingPause={onToggleFloatingPause}
                onResetFloatingPausePos={onResetFloatingPausePos}
              />
            </div>
          )}

          {visitedTabs.export && (
            <div className={activeTab === 'export' ? 'block dock-tab-panel' : 'hidden'}>
              <ExportTab
                videoResolution={videoResolution}
                videoFps={videoFps}
                isRecording={isRecording}
                recordingSeconds={recordingSeconds}
                transparentSnapshot={transparentSnapshot}
                exportStatus={exportStatus}
                onResolutionChange={onResolutionChange}
                onFpsChange={onFpsChange}
                onToggleRecording={onToggleRecording}
                onToggleTransparentSnapshot={onToggleTransparentSnapshot}
                onCapturePNG={onCapturePNG}
                onDownloadAPKBundle={onDownloadAPKBundle}
                onDownloadSourceZip={onDownloadSourceZip}
                onSaveAllSettingsNow={onSaveAllSettingsNow}
                onExportSettingsBackup={onExportSettingsBackup}
                onImportSettingsBackup={onImportSettingsBackup}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
