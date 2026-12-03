import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MMDIKSolver } from './MMDIKSolver';
import {
  AutoCenterMode,
  BodyProportions,
  BonePoseOffset,
  CameraKeyframeCurve,
  CameraParentBone,
  CameraPreset,
  CameraPresetConfig,
  CameraViewMode,
  CastFormation,
  CustomCameraKeyframe,
  ExtendedPosePreset,
  LoadedMMDModel,
  MorphQuickPreset,
  ParsedVMD,
  PerformanceMode,
  PhysicsEngineMode,
  SavedModelState,
  SceneCharacterSummary,
  SecondJiggleConfig,
  ShaderId,
  ShaderParams,
  StageBackdrop,
  StageInteractionMode,
  StageRenderStats,
  TapJiggleZone,
  VideoExportQuality,
  ZZZPhysicsConfig,
  ShadersPlusConfig,
  ShadersPlusLayerConfig,
  cloneDefaultShadersPlusConfig,
  LoadedMMDStage,
  StageSettings,
  DEFAULT_STAGE_SETTINGS,
} from '../types';
import { createCyberArenaStage, createIdolConcertStage, disposeStage } from './StagePresets';
import { parseStageFile } from './StageParser';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { FXAAShader } from 'three/examples/jsm/shaders/FXAAShader.js';
import { FullScreenQuad, Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { CopyShader } from 'three/examples/jsm/shaders/CopyShader.js';
import { SmoothMotionBlurPass } from './SmoothMotionBlurPass';

class StageDepthPass extends Pass {
  scene: THREE.Scene;
  camera: THREE.Camera;
  clearColor = new THREE.Color(0x000000);

  constructor(scene: THREE.Scene, camera: THREE.Camera) {
    super();
    this.scene = scene;
    this.camera = camera;
    this.needsSwap = false;
  }

  render(
    renderer: THREE.WebGLRenderer,
    _writeBuffer: THREE.WebGLRenderTarget,
    readBuffer: THREE.WebGLRenderTarget
  ) {
    const oldAutoClear = renderer.autoClear;
    const oldBg = this.scene.background;
    const oldFog = this.scene.fog;
    const oldClearAlpha = renderer.getClearAlpha();
    renderer.autoClear = false;
    this.scene.background = null;
    this.scene.fog = null;

    renderer.setRenderTarget(this.renderToScreen ? null : readBuffer);
    renderer.setClearColor(this.clearColor, 0);
    renderer.clear(true, true, false);

    // Depth-only pass for Stage (Layer 1) so occluded model parts behind stage props stay hidden
    this.camera.layers.set(1);
    renderer.state.buffers.color.setMask(false, false, false, false);
    renderer.render(this.scene, this.camera);
    renderer.state.buffers.color.setMask(true, true, true, true);
    this.camera.layers.set(0);

    this.scene.background = oldBg;
    this.scene.fog = oldFog;
    renderer.setClearAlpha(oldClearAlpha);
    renderer.autoClear = oldAutoClear;
  }
}

interface LayerPostPipeline {
  composer: EffectComposer;
  stageDepthPass: StageDepthPass;
  renderPass: RenderPass;
  bloomPass: UnrealBloomPass;
  motionBlurPass: SmoothMotionBlurPass;
  outputPass: OutputPass;
  fxaaPass: ShaderPass;
}

function sameLayerPostSettings(a: ShadersPlusLayerConfig, b: ShadersPlusLayerConfig): boolean {
  if (a.bloomEnabled !== b.bloomEnabled || a.motionBlurEnabled !== b.motionBlurEnabled) return false;
  if (a.bloomEnabled) {
    if (
      Math.abs(a.bloomStrength - b.bloomStrength) > 0.01 ||
      Math.abs(a.bloomRadius - b.bloomRadius) > 0.01 ||
      Math.abs(a.bloomThreshold - b.bloomThreshold) > 0.01
    ) {
      return false;
    }
  }
  if (a.motionBlurEnabled && Math.abs(a.motionBlurAmount - b.motionBlurAmount) > 0.01) {
    return false;
  }
  return true;
}
import {
  cloneDefaultCameraPresets,
  evaluateCustomCameraTrack,
} from './CameraPresets';
import {
  applyShaderPresetToModel,
  createGlobalShaderUniforms,
  DEFAULT_BODY_PROPORTIONS,
  DEFAULT_PER_SHADER_PARAMS,
  JiggleShaderUniforms,
  syncAnatomyUniforms,
} from './ShaderLibrary';
import { clonePartOverrides, DEFAULT_ZZZ_CONFIG, ZZZPhysicsEngine } from './ZZZPhysicsEngine';
import { DEFAULT_SECOND_CONFIG, SecondJigglePhysicsEngine } from './SecondJigglePhysicsEngine';
import { createStudioMMDCharacter, isBreastBone, isGluteBone, parsePMXOrPMD } from './PMXParser';
import {
  CompiledVMDBindings,
  compileVMDForCharacter,
  createBuiltinDanceVMD,
  evaluateCompiledVMDAtTime,
  evaluateVMDCameraAtTime,
} from './VMDParser';
import { audioSyncManager } from './AudioSyncManager';

// Pre-allocated math helpers (zero GC inside render loop & tap raycast)
const _camTarget = new THREE.Vector3(0, 0.95, 0);
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _poseEuler = new THREE.Euler();
const _grantDeltaQ = new THREE.Quaternion();
const _grantLerpQ = new THREE.Quaternion();
const _grantVec = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();
const _raySphereCenter = new THREE.Vector3();
const _rayToCenter = new THREE.Vector3();
const _hitBoneWorld = new THREE.Vector3();
const _hitBoneWorldB = new THREE.Vector3();
const _camRightVec = new THREE.Vector3();
const _camUpVec = new THREE.Vector3();
const _camLookDir = new THREE.Vector3();
const _camSwipeAccel = new THREE.Vector3();
const _holdDriveVec = new THREE.Vector3();
const _gazeHeadPos = new THREE.Vector3();
const _gazeToCam = new THREE.Vector3();
const _gazeHeadQuat = new THREE.Quaternion();
const _gazeEuler = new THREE.Euler(0, 0, 0, 'YXZ');
const _gazeDeltaQ = new THREE.Quaternion();
const _floorDragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _floorDragHit = new THREE.Vector3();
const _followCharDelta = new THREE.Vector3();
const _liveCenter = new THREE.Vector3();
const _pelvisWorld = new THREE.Vector3();
const _customCamPos = new THREE.Vector3();
const _customCamTarget = new THREE.Vector3();
const _transparentBlack = new THREE.Color(0x000000);
const _customRollAxis = new THREE.Vector3();
const _customRollQuat = new THREE.Quaternion();
const _camViewFwd = new THREE.Vector3();
const _parentCurrPos = new THREE.Vector3();
const _parentCurrQuat = new THREE.Quaternion();
const _parentInvPrevQ = new THREE.Quaternion();
const _nearRefPos = new THREE.Vector3();
const _parentDeltaQ = new THREE.Quaternion();
const _parentDeltaPos = new THREE.Vector3();
const _parentRelVec = new THREE.Vector3();

interface GazeRigState {
  neckBone: THREE.Bone | null;
  headBone: THREE.Bone | null;
  bothEyesBone: THREE.Bone | null;
  leftEyeBone: THREE.Bone | null;
  rightEyeBone: THREE.Bone | null;
  blinkMorphs: { influences: number[]; index: number }[];
  blinkTimer: number;
  blinkDuration: number;
  doubleBlinkPending: boolean;
  currentBlink: number;
  headYaw: number;
  headPitch: number;
  eyeYaw: number;
  eyePitch: number;
}

interface HitBoneCache {
  headBone: THREE.Bone | null;
  chestCenterBone: THREE.Bone | null;
  chestLeftBone: THREE.Bone | null;
  chestRightBone: THREE.Bone | null;
  hipCenterBone: THREE.Bone | null;
  gluteLeftBone: THREE.Bone | null;
  gluteRightBone: THREE.Bone | null;
  thighLeftBone: THREE.Bone | null;
  thighRightBone: THREE.Bone | null;
  kneeLeftBone: THREE.Bone | null;
  kneeRightBone: THREE.Bone | null;
  armLeftBone: THREE.Bone | null;
  elbowLeftBone: THREE.Bone | null;
  armRightBone: THREE.Bone | null;
  elbowRightBone: THREE.Bone | null;
}

const _grantAxis = new THREE.Vector3();

interface CompiledGrantEntry {
  bone: THREE.Bone;
  parent: THREE.Bone;
  ratio: number;
  grantRotation: boolean;
  grantTranslation: boolean;
  localGrant: boolean;
  preGrantParentQuat: THREE.Quaternion;
  restParentPos?: THREE.Vector3;
  restParentQuat?: THREE.Quaternion;
}

interface CompiledPoseOverrideEntry {
  bone: THREE.Bone;
  quat: THREE.Quaternion;
}

interface CompiledMorphOverrideEntry {
  influences: number[];
  index: number;
  weight: number;
}

export interface SceneCharacterSlot {
  id: string;
  model: LoadedMMDModel;
  uniforms: JiggleShaderUniforms;
  jiggleEngine: ZZZPhysicsEngine;
  secondJiggleEngine: SecondJigglePhysicsEngine;
  bonesByName: Map<string, THREE.Bone>;
  restPositions: Map<THREE.Bone, THREE.Vector3>;
  restQuaternions: Map<THREE.Bone, THREE.Quaternion>;
  restPosList: (THREE.Vector3 | undefined)[];
  restQuatList: (THREE.Quaternion | undefined)[];
  compiledGrants: CompiledGrantEntry[];
  compiledPoseOverrides: CompiledPoseOverrideEntry[];
  compiledMorphOverrides: CompiledMorphOverrideEntry[];
  compiledVMD: CompiledVMDBindings | null;
  ikSolver: MMDIKSolver | null;
  ikTargetNames: string[];
  legIkLinkBones: Set<THREE.Bone>;
  hitBones: HitBoneCache;
  gazeRig: GazeRigState;
  skeletonHelper: THREE.SkeletonHelper | null;
  contactShadow: THREE.Mesh;
  poseOverrides: Map<string, BonePoseOffset>;
  morphOverrides: Map<string, number>;
  lipMorphs: { influences: number[]; index: number }[];
  bodyProportions: BodyProportions;
  posX: number;
  posY: number;
  posZ: number;
  rotationY: number;
  scale: number;
  visible: boolean;
  manualPositioned: boolean;
  holdSwayPos: THREE.Vector3;
  holdSwayVel: THREE.Vector3;
  holdTargetSway: THREE.Vector3;
  holdYaw: number;
  holdYawVel: number;
  holdTargetYaw: number;
}

interface CameraHistorySnapshot {
  posX: number;
  posY: number;
  posZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  fov: number;
  cameraMode: CameraViewMode;
  relToParent: boolean;
  relPosX: number;
  relPosY: number;
  relPosZ: number;
  relTargetX: number;
  relTargetY: number;
  relTargetZ: number;
}

export interface EngineSnapshotCallbacks {
  onTimeUpdate?: (time: number, duration: number) => void;
  onFpsUpdate?: (fps: number) => void;
  onStatsUpdate?: (stats: StageRenderStats) => void;
  onModelLoaded?: (model: LoadedMMDModel, cast: SceneCharacterSummary[], activeId: string) => void;
  onCastChanged?: (cast: SceneCharacterSummary[], activeId: string, activeModel: LoadedMMDModel | null) => void;
  onPokeFeedback?: (zone: TapJiggleZone) => void;
  onHoldJiggleChange?: (active: boolean, zone?: TapJiggleZone) => void;
  onContextLost?: (lost: boolean) => void;
  onCameraHistoryChange?: (
    canUndo: boolean,
    canRedo: boolean,
    fov?: number,
    cameraMode?: CameraViewMode
  ) => void;
  onStageChanged?: (
    stage: { id: string; name: string; vertexCount: number; triangleCount: number; visible: boolean } | null
  ) => void;
}

export class MMDStageEngine {
  container: HTMLDivElement;
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  controls: OrbitControls;
  isSoftwareGl = false;
  isMobileDevice = false;
  performanceMode: PerformanceMode = 'helio_60fps';
  maxDprFpsLock = 40;
  private lastRenderTickMs = 0;
  private dynamicDprScale = 1.5;
  private shadowFrameParity = false;
  private shadowDirty = true;

  // Lighting & Stage
  keyLight: THREE.DirectionalLight;
  rimLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  floorMesh: THREE.Mesh;
  gridHelper: THREE.GridHelper;
  axesHelper: THREE.AxesHelper;
  activeCharRing: THREE.Mesh;
  private contactShadowTex: THREE.CanvasTexture;
  private currentBackdrop: StageBackdrop = 'obsidian';
  showGrid = true;
  showAxes = false;
  shadowsEnabled = true;
  fogEnabled = true;

  // Multi-Model Scene Cast & Direct Movement
  characters: SceneCharacterSlot[] = [];
  activeCharacterId: string | null = null;
  stageInteractionMode: StageInteractionMode = 'jiggle';
  private fallbackJiggle = new ZZZPhysicsEngine();
  private copiedPoseClipboard: Record<string, BonePoseOffset> | null = null;
  private activeDrag = {
    active: false,
    pointerId: -1,
    slotId: '',
    startClientX: 0,
    startRotY: 0,
    offsetX: 0,
    offsetZ: 0,
    lastNotifyMs: 0,
  };
  private mainPipeline: LayerPostPipeline | null = null;
  private modelsPipeline: LayerPostPipeline | null = null;
  private compositeQuad: FullScreenQuad | null = null;

  // Motion & Playback
  activeVMD: ParsedVMD | null = null;
  isPlaying = true;
  loopPlayback = true;
  currentTime = 0;
  playbackSpeed = 1.0;
  audioOffsetSec = 0;
  useVMDCamera = false;
  cameraMode: CameraViewMode = 'free360';
  freeViewMode: 'free360' = 'free360';
  autoOrbit360 = false;
  followActiveChar = false;
  autoCenterMode: AutoCenterMode = 'active';
  private activePresetOffsetX = 0;
  private prevAutoCenter = new THREE.Vector3();
  private hasPrevAutoCenter = false;
  private prevFollowPos = new THREE.Vector3();
  private hasPrevFollowPos = false;
  cameraPresetConfigs: Record<CameraPreset, CameraPresetConfig> = cloneDefaultCameraPresets();
  customCameraEnabled = false;
  customCameraPlaying = false;
  customCameraKeyframes: CustomCameraKeyframe[] = [];
  showSkeleton = false;
  eyeTracking = true;
  autoBlink = true;
  lipSyncEnabled = false;
  physicsFrozen = false;

  private camTransitionActive = false;

  // External Parent Camera (Kamera ikut pergerakan tulang watak)
  cameraParentBone: CameraParentBone = 'off';
  cameraParentFollowRot = true;
  private prevParentPos = new THREE.Vector3();
  private prevParentQuat = new THREE.Quaternion();
  private hasPrevParentTransform = false;
  private prevParentSlotId = '';
  private prevParentTime = 0;

  // Camera Undo / Redo History Stack
  private camHistory: CameraHistorySnapshot[] = [];
  private camHistoryIdx = -1;
  private camPendingTransitionCommit = false;
  private camOrbitCommitTimer: number | null = null;
  private camFovCommitTimer: number | null = null;
  private isApplyingCamHistory = false;

  // Brand-new Zenless Zone Zero Hybrid Physics Config + Separated 50-Property Soft-Body Pro Engine
  physicsEngineMode: PhysicsEngineMode = 'zzz_120fps';
  zzzPhysics: ZZZPhysicsConfig = {
    ...DEFAULT_ZZZ_CONFIG,
    parts: clonePartOverrides(DEFAULT_ZZZ_CONFIG.parts),
  };
  secondPhysics: SecondJiggleConfig = {
    ...DEFAULT_SECOND_CONFIG,
    parts: clonePartOverrides(DEFAULT_SECOND_CONFIG.parts),
  };
  shadersPlus: ShadersPlusConfig = cloneDefaultShadersPlusConfig();
  customStage: LoadedMMDStage | null = null;
  stageSettings: StageSettings = { ...DEFAULT_STAGE_SETTINGS };
  private lastMeasuredFps = 60;

  shaderId: ShaderId = 'ue5_pbr';
  shaderParams: ShaderParams = { ...DEFAULT_PER_SHADER_PARAMS.ue5_pbr };

  private frameId = 0;
  private disposed = false;
  private lastTickMs = performance.now();
  private lastHudNotifyMs = 0;
  private fpsFrameCount = 0;
  private fpsWindowStart = performance.now();
  private isExportRecording = false;
  private activeRecordTrack: (MediaStreamTrack & { requestFrame?: () => void }) | null = null;
  private recordingFrameSkip = false;
  private recordingTargetFps = 60;
  private pointerDownPos = { x: 0, y: 0, time: 0 };
  private holdGesture = {
    pointerId: -1,
    startX: 0,
    startY: 0,
    lastX: 0,
    lastY: 0,
    startTime: 0,
    lastMoveTime: 0,
    holdActive: false,
    timerId: 0,
    slotId: '',
    zone: 'all' as TapJiggleZone,
    driveX: 0,
    driveY: 0,
    driveZ: 0,
    yawDrive: 0,
  };
  private prevCamAzimuth = 0;
  private camAzimuthInitialized = false;
  private smoothOrbitYawVel = 0;
  private swipeDriveActive = false;
  private callbacks: EngineSnapshotCallbacks;

  constructor(container: HTMLDivElement, callbacks: EngineSnapshotCallbacks = {}) {
    this.container = container;
    this.callbacks = callbacks;

    const glProbe = document.createElement('canvas').getContext('webgl2');
    if (glProbe) {
      const ext = glProbe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : glProbe.RENDERER;
      const gpu = String(glProbe.getParameter(param));
      glProbe.getExtension('WEBGL_lose_context')?.loseContext();
      this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } else {
      this.isSoftwareGl = true;
    }

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const isPortraitInit = h > w;
    this.isMobileDevice = w < 820 || /Android|Mobile|Mali|Helio/i.test(navigator.userAgent);
    const nativeDpr = window.devicePixelRatio || 1;
    this.dynamicDprScale = this.isMobileDevice
      ? Math.min(nativeDpr, isPortraitInit ? 1.15 : 1.45)
      : Math.min(nativeDpr, 1.75);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
      stencil: false,
      // Android SurfaceFlinger / Chrome low-latency presentation eliminates 1 frame of touch/render lag
      ...({ desynchronized: true } as Record<string, unknown>),
    });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(this.computeTargetPixelRatio());
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.touchAction = 'none';
    container.appendChild(this.renderer.domElement);

    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.onContextRestored);
    this.renderer.domElement.addEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.addEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.addEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.addEventListener('pointercancel', this.onPointerUp);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b0d12);
    this.scene.fog = new THREE.FogExp2(0x0b0d12, 0.045);

    this.camera = new THREE.PerspectiveCamera(40, w / h, 0.08, 600);
    this.camera.position.set(0, 1.15, 2.75);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 0.92, 0);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.09;
    this.controls.rotateSpeed = 0.85;
    this.controls.zoomSpeed = 1.05;
    this.controls.panSpeed = 0.95;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = true;
    this.controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    this.controls.minDistance = 0.16;
    this.controls.maxDistance = 80;
    this.controls.minPolarAngle = 0.04;
    this.controls.maxPolarAngle = Math.PI - 0.04;
    this.controls.minAzimuthAngle = -Infinity;
    this.controls.maxAzimuthAngle = Infinity;
    this.controls.enabled = true;

    this.controls.addEventListener('start', this.onCameraControlStart);
    this.controls.addEventListener('end', this.onCameraControlEnd);
    this.controls.update();
    this.commitCameraSnapshot();

    // 3-Point Studio Lighting Rig (tight shadow frustum for Mali-G57 MC2 speed & sharpness)
    this.hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e2230, 0.62);
    this.hemiLight.layers.enable(1);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff5ea, 1.30);
    this.keyLight.position.set(2.8, 4.5, 3.2);
    this.keyLight.layers.enable(1);
    this.keyLight.castShadow = !this.isSoftwareGl;
    if (this.keyLight.castShadow) {
      const shadowRes = this.isMobileDevice ? 512 : 1024;
      this.keyLight.shadow.mapSize.set(shadowRes, shadowRes);
      this.keyLight.shadow.camera.near = 0.5;
      this.keyLight.shadow.camera.far = 11.5;
      this.keyLight.shadow.camera.left = -2.4;
      this.keyLight.shadow.camera.right = 2.4;
      this.keyLight.shadow.camera.top = 2.4;
      this.keyLight.shadow.camera.bottom = -0.3;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight(0x7dd3fc, 0.78);
    this.rimLight.position.set(-2.5, 2.5, -3.0);
    this.rimLight.layers.enable(1);
    this.scene.add(this.rimLight);

    // Lightweight Lambert stage floor saves ~35% fragment shader cost on mobile GPUs
    const floorGeo = new THREE.CircleGeometry(14, 32);
    const floorMat = new THREE.MeshLambertMaterial({
      color: 0x11141e,
    });
    this.floorMesh = new THREE.Mesh(floorGeo, floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.receiveShadow = !this.isSoftwareGl;
    this.floorMesh.layers.set(1);
    this.scene.add(this.floorMesh);

    this.gridHelper = new THREE.GridHelper(10, 20, 0x2a324a, 0x181d2c);
    this.gridHelper.position.y = 0.004;
    this.gridHelper.layers.set(1);
    this.scene.add(this.gridHelper);

    this.axesHelper = new THREE.AxesHelper(1.25);
    this.axesHelper.position.y = 0.01;
    this.axesHelper.visible = this.showAxes;
    this.axesHelper.layers.set(1);
    this.scene.add(this.axesHelper);

    const ringGeo = new THREE.RingGeometry(0.32, 0.37, 40);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x18ffff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.activeCharRing = new THREE.Mesh(ringGeo, ringMat);
    this.activeCharRing.rotation.x = -Math.PI / 2;
    this.activeCharRing.position.y = 0.012;
    this.activeCharRing.visible = false;
    this.scene.add(this.activeCharRing);

    this.contactShadowTex = this.createContactShadowTexture();

    this.loadBuiltinModel('aria_idol', 'replace');
    this.setVMDMotion(createBuiltinDanceVMD('model_walk'));

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('resize', this.onWindowResize);
    this.startLoop();
  }

  private computeTargetPixelRatio(): number {
    if (this.isSoftwareGl) return 1;
    const nativeDpr = window.devicePixelRatio || 1;
    if (this.performanceMode === 'native_max') {
      return Math.min(nativeDpr, 2);
    }
    return Math.min(nativeDpr, this.dynamicDprScale);
  }

  setPerformanceMode(mode: PerformanceMode) {
    this.performanceMode = mode;
    this.lastRenderTickMs = 0;
    const nativeDpr = window.devicePixelRatio || 1;
    if (mode === 'helio_60fps') {
      this.dynamicDprScale = this.isMobileDevice ? Math.min(nativeDpr, 1.45) : Math.min(nativeDpr, 1.75);
    }
    if (!this.isExportRecording) {
      const targetDpr = this.computeTargetPixelRatio();
      this.renderer.setPixelRatio(targetDpr);
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.renderer.setSize(w, h);
      this.syncComposerSize(w, h, targetDpr);
    }
    this.shadowDirty = true;
  }

  setMaxDprFpsLock(fps: number) {
    this.maxDprFpsLock = fps <= 0 ? 0 : THREE.MathUtils.clamp(Math.round(fps), 15, 60);
    this.lastRenderTickMs = 0;
  }

  private createLayerPipeline(cfg: ShadersPlusLayerConfig): LayerPostPipeline {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const targetDpr = this.computeTargetPixelRatio();
    const desiredSamples = this.isMobileDevice ? 2 : 4;
    const maxSamples = this.renderer.capabilities.isWebGL2
      ? Math.min(desiredSamples, this.renderer.capabilities.maxSamples || 0)
      : 0;
    const rt = new THREE.WebGLRenderTarget(
      Math.max(2, Math.floor(w * targetDpr)),
      Math.max(2, Math.floor(h * targetDpr)),
      {
        type: THREE.HalfFloatType,
        samples: maxSamples,
        minFilter: THREE.LinearFilter,
        magFilter: THREE.LinearFilter,
      }
    );

    const composer = new EffectComposer(this.renderer, rt);
    composer.setPixelRatio(targetDpr);
    composer.setSize(w, h);

    const stageDepthPass = new StageDepthPass(this.scene, this.camera);
    stageDepthPass.enabled = false;
    composer.addPass(stageDepthPass);

    const renderPass = new RenderPass(this.scene, this.camera);
    composer.addPass(renderPass);

    const bloomScale = this.isMobileDevice ? 0.5 : 1.0;
    const bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.max(64, Math.floor(w * bloomScale)), Math.max(64, Math.floor(h * bloomScale))),
      cfg.bloomStrength * 1.28,
      cfg.bloomRadius,
      cfg.bloomThreshold
    );
    const highPassUniforms = bloomPass.highPassUniforms as Record<string, THREE.IUniform> | undefined;
    if (highPassUniforms?.smoothWidth) {
      highPassUniforms.smoothWidth.value = 0.14;
    }
    bloomPass.enabled = cfg.bloomEnabled;
    composer.addPass(bloomPass);

    const motionBlurPass = new SmoothMotionBlurPass(
      Math.max(2, Math.floor(w * targetDpr)),
      Math.max(2, Math.floor(h * targetDpr)),
      THREE.MathUtils.clamp(0.18 + cfg.motionBlurAmount * 0.48, 0.14, 0.90)
    );
    motionBlurPass.enabled = cfg.motionBlurEnabled;
    composer.addPass(motionBlurPass);

    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    const fxaaPass = new ShaderPass(FXAAShader);
    fxaaPass.material.uniforms['resolution'].value.set(
      1 / Math.max(1, Math.floor(w * targetDpr)),
      1 / Math.max(1, Math.floor(h * targetDpr))
    );
    composer.addPass(fxaaPass);

    return {
      composer,
      stageDepthPass,
      renderPass,
      bloomPass,
      motionBlurPass,
      outputPass,
      fxaaPass,
    };
  }

  private ensureCompositeQuad(): FullScreenQuad {
    if (!this.compositeQuad) {
      this.compositeQuad = new FullScreenQuad(
        new THREE.ShaderMaterial({
          uniforms: THREE.UniformsUtils.clone(CopyShader.uniforms),
          vertexShader: CopyShader.vertexShader,
          fragmentShader: CopyShader.fragmentShader,
          transparent: true,
          premultipliedAlpha: true,
          depthTest: false,
          depthWrite: false,
        })
      );
    }
    return this.compositeQuad;
  }

  private syncLayerPipelineSettings(pipe: LayerPostPipeline, cfg: ShadersPlusLayerConfig) {
    pipe.bloomPass.enabled = cfg.bloomEnabled;
    pipe.bloomPass.strength = cfg.bloomStrength * 1.28;
    pipe.bloomPass.radius = cfg.bloomRadius;
    pipe.bloomPass.threshold = cfg.bloomThreshold;
    pipe.motionBlurPass.enabled = cfg.motionBlurEnabled;
    pipe.motionBlurPass.damp = THREE.MathUtils.clamp(0.18 + cfg.motionBlurAmount * 0.48, 0.14, 0.90);
  }

  private resizeLayerPipeline(pipe: LayerPostPipeline | null, w: number, h: number, targetDpr: number) {
    if (!pipe) return;
    pipe.composer.setPixelRatio(targetDpr);
    pipe.composer.setSize(w, h);
    const bloomScale = this.isMobileDevice ? 0.5 : 1.0;
    pipe.bloomPass.resolution.set(
      Math.max(64, Math.floor(w * bloomScale)),
      Math.max(64, Math.floor(h * bloomScale))
    );
    pipe.fxaaPass.material.uniforms['resolution'].value.set(
      1 / Math.max(1, Math.floor(w * targetDpr)),
      1 / Math.max(1, Math.floor(h * targetDpr))
    );
  }

  private disposeLayerPipeline(pipe: LayerPostPipeline | null) {
    if (!pipe) return;
    pipe.fxaaPass.dispose();
    pipe.outputPass.dispose();
    pipe.motionBlurPass.dispose();
    pipe.bloomPass.dispose();
    pipe.renderPass.dispose();
    pipe.stageDepthPass.dispose();
    pipe.composer.dispose();
  }

  private syncComposerSize(w: number, h: number, targetDpr: number) {
    this.resizeLayerPipeline(this.mainPipeline, w, h, targetDpr);
    this.resizeLayerPipeline(this.modelsPipeline, w, h, targetDpr);
  }

  get activeCharacter(): SceneCharacterSlot | null {
    return (
      this.characters.find((c) => c.id === this.activeCharacterId) ??
      this.characters[0] ??
      null
    );
  }

  get model(): LoadedMMDModel | null {
    return this.activeCharacter?.model ?? null;
  }

  get jiggleEngine(): ZZZPhysicsEngine {
    return this.activeCharacter?.jiggleEngine ?? this.fallbackJiggle;
  }

  getSaveKey(slot: SceneCharacterSlot): string {
    if (slot.model.cacheId) return slot.model.cacheId;
    if (slot.model.builtinVariant) return `builtin:${slot.model.builtinVariant}`;
    return `model:${slot.model.name}`;
  }

  setPhysicsEngineMode(mode: PhysicsEngineMode) {
    if (this.physicsEngineMode === mode) return;
    this.physicsEngineMode = mode;
    for (const slot of this.characters) {
      slot.jiggleEngine.resetOscillators();
      slot.secondJiggleEngine.resetOscillators();
    }
    this.callbacks.onStatsUpdate?.(this.getRenderStats());
  }

  getRenderStats(): StageRenderStats {
    const active = this.activeCharacter;
    let sceneVertices = 0;
    let sceneTriangles = 0;
    let visibleModelCount = 0;
    let totalCastBones = 0;

    for (const slot of this.characters) {
      totalCastBones += slot.model.bones.length;
      if (slot.visible) {
        visibleModelCount++;
        sceneVertices += slot.model.vertexCount;
        sceneTriangles += slot.model.triangleCount;
      }
    }

    const activeModel = active?.model ?? null;
    const ikIterations = activeModel
      ? activeModel.iks.reduce((acc, ik) => acc + Math.min(20, ik.iteration || 8) * ik.links.length, 0)
      : 0;
    const springBones = active
      ? this.physicsEngineMode === 'softbody_50'
        ? active.secondJiggleEngine.springBoneCount
        : active.jiggleEngine.springBoneCount
      : 0;

    return {
      fps: this.lastMeasuredFps,
      activeModelName: activeModel?.name || 'None',
      activeVertices: activeModel?.vertexCount || 0,
      activeTriangles: activeModel?.triangleCount || 0,
      sceneVertices,
      sceneTriangles,
      renderedTriangles: this.renderer.info.render.triangles,
      drawCalls: this.renderer.info.render.calls,
      visibleModelCount,
      totalModelCount: this.characters.length,
      activeBones: activeModel?.bones.length || 0,
      totalCastBones,
      springBones,
      ikChains: activeModel?.iks.length || 0,
      ikIterations,
      grantBones: activeModel?.grants.length || 0,
      movableBones: activeModel?.movableBones.size || 0,
      materialCount: activeModel?.materialCount || 0,
      morphCount: activeModel?.morphNames.length || 0,
      pixelRatio: Number(this.renderer.getPixelRatio().toFixed(2)),
      isSoftwareGl: this.isSoftwareGl,
      shadowsEnabled: this.shadowsEnabled,
      showSkeleton: this.showSkeleton,
      physicsFrozen: this.physicsFrozen,
      physicsEngineMode: this.physicsEngineMode,
      shaderId: this.shaderId,
      perfMode: this.performanceMode,
    };
  }

  getCastSummaries(): SceneCharacterSummary[] {
    return this.characters.map((c) => ({
      id: c.id,
      name: c.model.name,
      source: c.model.source,
      saveKey: this.getSaveKey(c),
      posX: c.posX,
      posY: c.posY,
      posZ: c.posZ,
      rotationY: c.rotationY,
      scale: c.scale,
      visible: c.visible,
      vertexCount: c.model.vertexCount,
      triangleCount: c.model.triangleCount,
      boneCount: c.model.bones.length,
      proportions: { ...c.bodyProportions },
    }));
  }

  exportCharacterSaveState(characterId?: string): SavedModelState | null {
    const slot = characterId
      ? this.characters.find((c) => c.id === characterId)
      : this.activeCharacter;
    if (!slot) return null;

    const partVisibility: Record<string, boolean> = {};
    for (const p of slot.model.parts) {
      partVisibility[p.id] = p.visible;
    }
    const poseOverrides: Record<string, BonePoseOffset> = {};
    slot.poseOverrides.forEach((v, k) => {
      poseOverrides[k] = { ...v };
    });
    const morphOverrides: Record<string, number> = {};
    slot.morphOverrides.forEach((v, k) => {
      morphOverrides[k] = v;
    });

    return {
      key: this.getSaveKey(slot),
      modelName: slot.model.name,
      proportions: { ...slot.bodyProportions },
      partVisibility,
      poseOverrides,
      morphOverrides,
      posX: slot.posX,
      posY: slot.posY,
      posZ: slot.posZ,
      rotationY: slot.rotationY,
      scale: slot.scale,
      visible: slot.visible,
      shaderId: this.shaderId,
      shaderParams: { ...this.shaderParams },
      physicsEngineMode: this.physicsEngineMode,
      zzzPhysics: {
        ...this.zzzPhysics,
        parts: clonePartOverrides(this.zzzPhysics.parts),
      },
      secondJigglePhysics: {
        ...this.secondPhysics,
        parts: clonePartOverrides(this.secondPhysics.parts),
      },
      savedAt: Date.now(),
    };
  }

  applySavedModelState(saved: SavedModelState, characterId?: string) {
    const slot = characterId
      ? this.characters.find((c) => c.id === characterId)
      : this.activeCharacter;
    if (!slot) return;

    slot.bodyProportions = { ...saved.proportions };
    syncAnatomyUniforms(slot.uniforms, slot.model.anatomy, slot.model.modelHeight, slot.bodyProportions);

    for (const part of slot.model.parts) {
      if (part.id in saved.partVisibility) {
        const visible = Boolean(saved.partVisibility[part.id]);
        part.visible = visible;
        const mesh = slot.model.skinnedMeshes[part.meshIndex];
        const mats = mesh ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : [];
        const mat = mats[part.materialIndex];
        if (mat) mat.visible = visible;
      }
    }

    slot.poseOverrides.clear();
    Object.entries(saved.poseOverrides || {}).forEach(([boneName, offset]) => {
      slot.poseOverrides.set(boneName, { ...offset });
    });
    this.syncCompiledPoseOverrides(slot);

    slot.morphOverrides.clear();
    Object.entries(saved.morphOverrides || {}).forEach(([morphName, weight]) => {
      slot.morphOverrides.set(morphName, weight);
    });
    this.syncCompiledMorphOverrides(slot);

    if (typeof saved.posX === 'number' && typeof saved.posZ === 'number') {
      slot.posX = saved.posX;
      slot.posY = typeof saved.posY === 'number' ? saved.posY : slot.posY;
      slot.posZ = saved.posZ;
      slot.rotationY = saved.rotationY ?? slot.rotationY;
      slot.scale = typeof saved.scale === 'number' ? saved.scale : slot.scale;
      slot.visible = typeof saved.visible === 'boolean' ? saved.visible : slot.visible;
      if (saved.posX !== 0 || saved.posZ !== 0 || (saved.rotationY ?? 0) !== 0 || slot.posY !== 0 || slot.scale !== 1) {
        slot.manualPositioned = true;
      }
      this.syncSlotWorldTransform(slot);
    }

    this.callbacks.onCastChanged?.(
      this.getCastSummaries(),
      this.activeCharacterId || slot.id,
      this.model
    );
  }

  private createContactShadowTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, 'rgba(0,0,0,0.85)');
    g.addColorStop(0.55, 'rgba(0,0,0,0.32)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  }

  private createContactShadowMesh(): THREE.Mesh {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({
        map: this.contactShadowTex,
        transparent: true,
        opacity: 0.55,
        depthWrite: false,
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = 0.008;
    return m;
  }

  private disposeSlot(slot: SceneCharacterSlot) {
    // Collect textures still referenced by OTHER remaining slots so shared textures stay intact
    const sharedTextures = new Set<THREE.Texture>();
    for (const other of this.characters) {
      if (other === slot) continue;
      other.model.originalMaterials.forEach((orig) => {
        if (orig.map) sharedTextures.add(orig.map);
      });
    }

    const texturesToDispose = new Set<THREE.Texture>();
    slot.model.originalMaterials.forEach((orig, mat) => {
      if (orig.map && !sharedTextures.has(orig.map)) {
        texturesToDispose.add(orig.map);
      }
      mat.dispose();
    });
    texturesToDispose.forEach((tex) => tex.dispose());

    this.scene.remove(slot.model.root);
    slot.model.skinnedMeshes.forEach((m) => {
      m.geometry.dispose();
      m.skeleton?.dispose();
    });
    if (slot.skeletonHelper) {
      this.scene.remove(slot.skeletonHelper);
      slot.skeletonHelper.dispose();
    }
    this.scene.remove(slot.contactShadow);
    slot.contactShadow.geometry.dispose();
    (slot.contactShadow.material as THREE.Material).dispose();
  }

  private syncSlotWorldTransform(slot: SceneCharacterSlot) {
    slot.model.root.visible = slot.visible;
    slot.model.root.scale.setScalar(slot.scale);
    slot.model.root.position.set(
      slot.posX + slot.holdSwayPos.x,
      slot.model.baseY * slot.scale + slot.posY + slot.holdSwayPos.y,
      slot.posZ + slot.holdSwayPos.z
    );
    slot.model.root.rotation.y = slot.rotationY + slot.holdYaw;
    slot.contactShadow.visible = slot.visible;
    slot.contactShadow.scale.setScalar(slot.scale * Math.max(0.5, 1.0 - Math.max(0, slot.posY) * 0.25));
    slot.contactShadow.position.set(
      slot.posX + slot.holdSwayPos.x,
      0.008,
      slot.posZ + slot.holdSwayPos.z
    );
    if (slot.skeletonHelper) {
      slot.skeletonHelper.visible = this.showSkeleton && slot.visible;
    }
    this.updateActiveSelectionRing();
  }

  private updateActiveSelectionRing() {
    const active = this.activeCharacter;
    const showRing = Boolean(
      active &&
        active.visible &&
        (this.stageInteractionMode !== 'jiggle' || this.characters.length > 1)
    );
    this.activeCharRing.visible = showRing;
    if (showRing && active) {
      this.activeCharRing.position.set(active.posX, 0.012, active.posZ);
      this.activeCharRing.scale.setScalar(active.scale);
    }
  }

  private autoArrangeCast() {
    const n = this.characters.length;
    this.characters.forEach((slot, idx) => {
      if (slot.manualPositioned) return;
      if (n === 1) {
        slot.posX = 0;
        slot.posZ = 0;
      } else if (n === 2) {
        slot.posX = idx === 0 ? -0.52 : 0.52;
        slot.posZ = 0;
      } else if (n === 3) {
        slot.posX = (idx - 1) * 0.84;
        slot.posZ = idx === 1 ? 0.12 : -0.14;
      } else {
        const spacing = 0.78;
        slot.posX = (idx - (n - 1) / 2) * spacing;
        slot.posZ = idx % 2 === 0 ? 0.08 : -0.18;
      }
      this.syncSlotWorldTransform(slot);
    });
  }

  private buildHitBoneCache(bones: THREE.Bone[]): HitBoneCache {
    const find = (pred: (b: THREE.Bone) => boolean): THREE.Bone | null =>
      bones.find(pred) ?? null;

    return {
      headBone: find((b) => /^(頭|head)$/i.test(b.name.trim())),
      chestCenterBone:
        find((b) => /^(上半身2|upper_chest|spine2)$/i.test(b.name.trim())) ||
        find((b) => /^(上半身|upper_body|spine)$/i.test(b.name.trim())),
      chestLeftBone: find((b) => isBreastBone(b.name) && /(左|_l\b|\.l\b|left)/i.test(b.name)),
      chestRightBone: find((b) => isBreastBone(b.name) && /(右|_r\b|\.r\b|right)/i.test(b.name)),
      hipCenterBone:
        find((b) => /^(下半身|lower_body|lowerbody)$/i.test(b.name.trim())) ||
        find((b) => /^(腰|pelvis|hips)$/i.test(b.name.trim())),
      gluteLeftBone: find((b) => isGluteBone(b.name) && /(左|_l\b|\.l\b|left)/i.test(b.name)),
      gluteRightBone: find((b) => isGluteBone(b.name) && /(右|_r\b|\.r\b|right)/i.test(b.name)),
      thighLeftBone: find((b) => /^(左足|thigh_l|leg_l|l_leg|l_thigh)$/i.test(b.name.trim())),
      thighRightBone: find((b) => /^(右足|thigh_r|leg_r|r_leg|r_thigh)$/i.test(b.name.trim())),
      kneeLeftBone: find((b) => /^(左ひざ|左膝|knee_l|l_knee)$/i.test(b.name.trim())),
      kneeRightBone: find((b) => /^(右ひざ|右膝|knee_r|r_knee)$/i.test(b.name.trim())),
      armLeftBone: find((b) => /^(左腕|arm_l|upperarm_l|l_arm)$/i.test(b.name.trim())),
      elbowLeftBone: find((b) => /^(左ひじ|elbow_l|forearm_l|l_elbow)$/i.test(b.name.trim())),
      armRightBone: find((b) => /^(右腕|arm_r|upperarm_r|r_arm)$/i.test(b.name.trim())),
      elbowRightBone: find((b) => /^(右ひじ|elbow_r|forearm_r|r_elbow)$/i.test(b.name.trim())),
    };
  }

  private buildGazeRig(model: LoadedMMDModel): GazeRigState {
    const bones = model.bones;
    const find = (pred: (b: THREE.Bone) => boolean): THREE.Bone | null =>
      bones.find(pred) ?? null;

    const blinkMorphs: { influences: number[]; index: number }[] = [];
    for (const mesh of model.skinnedMeshes) {
      const dict = mesh.morphTargetDictionary;
      const inf = mesh.morphTargetInfluences;
      if (!dict || !inf) continue;
      let foundPrimary = false;
      for (const [mName, idx] of Object.entries(dict)) {
        if (/^(まばたき|blink|eye_?close|両目閉じ)$/i.test(mName.trim())) {
          blinkMorphs.push({ influences: inf, index: idx });
          foundPrimary = true;
        }
      }
      if (!foundPrimary) {
        for (const [mName, idx] of Object.entries(dict)) {
          if (/^(ウィンク|ウィンク右|ウィンク左|wink|wink_r|wink_l)$/i.test(mName.trim())) {
            blinkMorphs.push({ influences: inf, index: idx });
          }
        }
      }
    }

    return {
      neckBone: find((b) => /^(首|neck)$/i.test(b.name.trim())),
      headBone: find((b) => /^(頭|head)$/i.test(b.name.trim())),
      bothEyesBone: find((b) => /^(両目|eyes|both_?eyes)$/i.test(b.name.trim())),
      leftEyeBone: find((b) => /^(左目|eye_l|l_eye|left_?eye|eye\.l)$/i.test(b.name.trim())),
      rightEyeBone: find((b) => /^(右目|eye_r|r_eye|right_?eye|eye\.r)$/i.test(b.name.trim())),
      blinkMorphs,
      blinkTimer: 0.7 + Math.random() * 1.8,
      blinkDuration: 0.18,
      doubleBlinkPending: Math.random() < 0.2,
      currentBlink: 0,
      headYaw: 0,
      headPitch: 0,
      eyeYaw: 0,
      eyePitch: 0,
    };
  }

  private buildLipMorphs(model: LoadedMMDModel): { influences: number[]; index: number }[] {
    const out: { influences: number[]; index: number }[] = [];
    for (const mesh of model.skinnedMeshes) {
      const dict = mesh.morphTargetDictionary;
      const inf = mesh.morphTargetInfluences;
      if (!dict || !inf) continue;
      for (const [mName, idx] of Object.entries(dict)) {
        if (/^(あ|a|mouth_?open|mouth_?a|お|o)$/i.test(mName.trim())) {
          out.push({ influences: inf, index: idx });
        }
      }
    }
    return out;
  }

  private buildCharacterSlot(
    model: LoadedMMDModel,
    uniforms: JiggleShaderUniforms,
    existingTransform?: {
      posX: number;
      posY?: number;
      posZ: number;
      rotationY: number;
      scale?: number;
      visible?: boolean;
      manualPositioned: boolean;
    }
  ): SceneCharacterSlot {
    const bonesByName = new Map<string, THREE.Bone>();
    const restPositions = new Map<THREE.Bone, THREE.Vector3>();
    const restQuaternions = new Map<THREE.Bone, THREE.Quaternion>();
    const restPosList: (THREE.Vector3 | undefined)[] = new Array(model.bones.length);
    const restQuatList: (THREE.Quaternion | undefined)[] = new Array(model.bones.length);
    const legIkLinkBones = new Set<THREE.Bone>();

    for (let i = 0; i < model.bones.length; i++) {
      const b = model.bones[i];
      const rp = b.position.clone();
      const rq = b.quaternion.clone();
      bonesByName.set(b.name, b);
      bonesByName.set(b.name.toLowerCase(), b);
      restPositions.set(b, rp);
      restQuaternions.set(b, rq);
      restPosList[i] = rp;
      restQuatList[i] = rq;
    }

    const compiledGrants: CompiledGrantEntry[] = [];
    for (const grant of model.grants) {
      const bone = model.bones[grant.boneIndex];
      const parent = model.bones[grant.parentIndex];
      if (!bone || !parent) continue;
      compiledGrants.push({
        bone,
        parent,
        ratio: grant.ratio,
        grantRotation: grant.grantRotation,
        grantTranslation: grant.grantTranslation,
        localGrant: Boolean(grant.localGrant),
        preGrantParentQuat: new THREE.Quaternion(),
        restParentPos: restPosList[grant.parentIndex],
        restParentQuat: restQuatList[grant.parentIndex],
      });
    }

    for (const ik of model.iks) {
      const targetName = model.bones[ik.target]?.name || '';
      if (/足|つま先|foot|toe|leg/i.test(targetName)) {
        for (const link of ik.links) {
          const linkBone = model.bones[link.index];
          if (linkBone) legIkLinkBones.add(linkBone);
        }
      }
    }

    const bodyProportions = { ...DEFAULT_BODY_PROPORTIONS };
    syncAnatomyUniforms(uniforms, model.anatomy, model.modelHeight, bodyProportions);

    this.scene.add(model.root);
    model.root.traverse((o) => {
      o.layers.set(0);
    });
    model.root.updateMatrixWorld(true);

    const cappedIks = model.iks.map((ik) => ({
      ...ik,
      iteration: Math.min(Math.max(ik.iteration || 16, 16), 40),
      links: ik.links.map((l) => ({ ...l })),
    }));
    const ikTargetNames = cappedIks.map((ik) => model.bones[ik.target]?.name || '');
    const ikSolver =
      cappedIks.length > 0 && model.skinnedMeshes[0]
        ? new MMDIKSolver(model.skinnedMeshes[0], cappedIks)
        : null;

    const jiggleEngine = new ZZZPhysicsEngine();
    jiggleEngine.attachModel(model, uniforms);
    const secondJiggleEngine = new SecondJigglePhysicsEngine();
    secondJiggleEngine.attachModel(model, uniforms);
    applyShaderPresetToModel(model, this.shaderId, this.shaderParams, uniforms);
    uniforms.uLightDirView.value
      .copy(uniforms.uLightDir.value)
      .transformDirection(this.camera.matrixWorldInverse)
      .normalize();

    const skeletonHelper = new THREE.SkeletonHelper(model.root);
    skeletonHelper.visible = this.showSkeleton;
    this.scene.add(skeletonHelper);

    const contactShadow = this.createContactShadowMesh();
    this.scene.add(contactShadow);

    const compiledVMD = this.activeVMD
      ? compileVMDForCharacter(
          this.activeVMD,
          bonesByName,
          restPositions,
          restQuaternions,
          model.skinnedMeshes,
          model.movableBones,
          this.activeVMD.hasFootIKMotion ? legIkLinkBones : undefined
        )
      : null;

    const slot: SceneCharacterSlot = {
      id: model.id,
      model,
      uniforms,
      jiggleEngine,
      secondJiggleEngine,
      bonesByName,
      restPositions,
      restQuaternions,
      restPosList,
      restQuatList,
      compiledGrants,
      compiledPoseOverrides: [],
      compiledMorphOverrides: [],
      compiledVMD,
      ikSolver,
      ikTargetNames,
      legIkLinkBones,
      hitBones: this.buildHitBoneCache(model.bones),
      gazeRig: this.buildGazeRig(model),
      skeletonHelper,
      contactShadow,
      poseOverrides: new Map(),
      morphOverrides: new Map(),
      lipMorphs: this.buildLipMorphs(model),
      bodyProportions,
      posX: existingTransform?.posX ?? 0,
      posY: existingTransform?.posY ?? 0,
      posZ: existingTransform?.posZ ?? 0,
      rotationY: existingTransform?.rotationY ?? 0,
      scale: existingTransform?.scale ?? 1.0,
      visible: existingTransform?.visible ?? true,
      manualPositioned: existingTransform?.manualPositioned ?? false,
      holdSwayPos: new THREE.Vector3(),
      holdSwayVel: new THREE.Vector3(),
      holdTargetSway: new THREE.Vector3(),
      holdYaw: 0,
      holdYawVel: 0,
      holdTargetYaw: 0,
    };

    this.syncSlotWorldTransform(slot);

    return slot;
  }

  private mountModel(
    builder: (uniforms: JiggleShaderUniforms) => LoadedMMDModel,
    mode: 'replace' | 'add'
  ): LoadedMMDModel {
    const uniforms = createGlobalShaderUniforms();
    const model = builder(uniforms);
    const shouldReplace = mode === 'replace' && this.characters.length > 0;

    if (shouldReplace) {
      const target = this.activeCharacter || this.characters[0];
      const idx = this.characters.indexOf(target);
      const prevTransform = {
        posX: target.posX,
        posY: target.posY,
        posZ: target.posZ,
        rotationY: target.rotationY,
        scale: target.scale,
        visible: target.visible,
        manualPositioned: target.manualPositioned,
      };
      this.disposeSlot(target);
      const slot = this.buildCharacterSlot(model, uniforms, prevTransform);
      this.characters[idx] = slot;
      this.activeCharacterId = slot.id;
    } else {
      const slot = this.buildCharacterSlot(model, uniforms);
      this.characters.push(slot);
      this.activeCharacterId = slot.id;
      this.autoArrangeCast();
    }

    const h = model.modelHeight || 1.65;
    if (this.characters.length === 1 && shouldReplace === false) {
      this.camTransitionActive = false;
      this.camera.up.set(0, 1, 0);
      this.controls.target.set(0, h * 0.56, 0);
      this.camera.position.set(0, h * 0.68, h * 1.68);
    } else if (!shouldReplace && this.characters.length >= 2) {
      const spreadDist = Math.max(h * 1.85, h * (1.55 + this.characters.length * 0.42));
      this.camTransitionActive = false;
      this.controls.target.set(0, h * 0.56, 0);
      if (this.camera.position.length() < spreadDist) {
        this.camera.position.set(0, h * 0.72, spreadDist);
      }
    }

    if (this.cameraMode === 'free360') {
      this.controls.update();
    }

    this.shadowDirty = true;
    const cast = this.getCastSummaries();
    this.callbacks.onModelLoaded?.(model, cast, this.activeCharacterId!);
    return model;
  }

  loadBuiltinModel(variant: 'aria_idol' | 'luna_cyber', mode: 'replace' | 'add' = 'replace') {
    return this.mountModel((uniforms) => {
      const m = createStudioMMDCharacter(variant, uniforms);
      m.builtinVariant = variant;
      return m;
    }, mode);
  }

  loadBinaryModel(
    buffer: ArrayBuffer,
    fileName: string,
    textures: Map<string, THREE.Texture>,
    mode: 'replace' | 'add' = 'replace',
    cacheId?: string
  ) {
    return this.mountModel((uniforms) => {
      const m = parsePMXOrPMD(buffer, fileName, textures, uniforms);
      if (cacheId) m.cacheId = cacheId;
      return m;
    }, mode);
  }

  clearAllCharacters() {
    this.characters.forEach((slot) => this.disposeSlot(slot));
    this.characters = [];
    this.activeCharacterId = null;
  }

  selectCharacter(characterId: string) {
    const slot = this.characters.find((c) => c.id === characterId);
    if (!slot) return;
    this.activeCharacterId = slot.id;
    this.hasPrevFollowPos = false;
    this.hasPrevAutoCenter = false;
    this.hasPrevParentTransform = false;
    this.updateActiveSelectionRing();
    this.callbacks.onCastChanged?.(this.getCastSummaries(), slot.id, slot.model);
  }

  removeCharacter(characterId: string) {
    if (this.characters.length <= 1) return;
    const idx = this.characters.findIndex((c) => c.id === characterId);
    if (idx === -1) return;
    const [removed] = this.characters.splice(idx, 1);
    this.disposeSlot(removed);
    if (this.activeCharacterId === characterId) {
      this.activeCharacterId = this.characters[Math.max(0, idx - 1)]?.id ?? this.characters[0]?.id ?? null;
    }
    this.autoArrangeCast();
    this.updateActiveSelectionRing();
    this.shadowDirty = true;
    const active = this.activeCharacter;
    if (active) {
      this.callbacks.onCastChanged?.(this.getCastSummaries(), active.id, active.model);
    }
  }

  setStageInteractionMode(mode: StageInteractionMode) {
    this.stageInteractionMode = mode;
    this.updateActiveSelectionRing();
  }

  cloneCharacter(characterId?: string) {
    const src = characterId
      ? this.characters.find((c) => c.id === characterId)
      : this.activeCharacter;
    if (!src) return;

    const loaded = src.model.builtinVariant
      ? this.loadBuiltinModel(src.model.builtinVariant, 'add')
      : this.loadBuiltinModel('aria_idol', 'add');

    const newSlot = this.characters.find((c) => c.id === loaded.id);
    if (!newSlot) return;

    newSlot.bodyProportions = { ...src.bodyProportions };
    syncAnatomyUniforms(newSlot.uniforms, newSlot.model.anatomy, newSlot.model.modelHeight, newSlot.bodyProportions);
    newSlot.posX = THREE.MathUtils.clamp(src.posX + 0.65, -4.0, 4.0);
    newSlot.posY = src.posY;
    newSlot.posZ = src.posZ;
    newSlot.rotationY = src.rotationY;
    newSlot.scale = src.scale;
    newSlot.visible = true;
    newSlot.manualPositioned = true;
    src.poseOverrides.forEach((v, k) => newSlot.poseOverrides.set(k, { ...v }));
    this.syncCompiledPoseOverrides(newSlot);
    src.morphOverrides.forEach((v, k) => newSlot.morphOverrides.set(k, v));
    this.syncCompiledMorphOverrides(newSlot);
    this.syncSlotWorldTransform(newSlot);
    this.shadowDirty = true;
    this.callbacks.onCastChanged?.(this.getCastSummaries(), newSlot.id, newSlot.model);
  }

  applyCastFormation(formation: CastFormation) {
    const n = this.characters.length;
    if (n === 0) return;
    this.characters.forEach((slot, idx) => {
      slot.manualPositioned = true;
      slot.posY = 0;
      if (formation === 'solo') {
        slot.posX = idx === 0 ? 0 : (idx - 0.5) * 0.9;
        slot.posZ = idx === 0 ? 0 : -0.65;
        slot.rotationY = 0;
      } else if (formation === 'duo') {
        slot.posX = n === 1 ? 0 : idx % 2 === 0 ? -0.52 - Math.floor(idx / 2) * 0.55 : 0.52 + Math.floor(idx / 2) * 0.55;
        slot.posZ = -Math.floor(idx / 2) * 0.45;
        slot.rotationY = idx % 2 === 0 ? 0.14 : -0.14;
      } else if (formation === 'trio_v') {
        const mid = (n - 1) / 2;
        const offset = idx - mid;
        slot.posX = offset * 0.78;
        slot.posZ = 0.24 - Math.abs(offset) * 0.42;
        slot.rotationY = -offset * 0.12;
      } else if (formation === 'lineup') {
        slot.posX = (idx - (n - 1) / 2) * 0.80;
        slot.posZ = 0;
        slot.rotationY = 0;
      } else if (formation === 'circle') {
        const ang = (idx / n) * Math.PI * 2;
        const rad = Math.max(0.65, n * 0.28);
        slot.posX = Math.sin(ang) * rad;
        slot.posZ = Math.cos(ang) * rad;
        slot.rotationY = ang + Math.PI;
      }
      this.syncSlotWorldTransform(slot);
    });
    this.shadowDirty = true;
    const active = this.activeCharacter;
    if (active) {
      this.callbacks.onCastChanged?.(this.getCastSummaries(), active.id, active.model);
    }
  }

  setBodyProportions(characterId: string, proportions: BodyProportions) {
    const slot = this.characters.find((c) => c.id === characterId) ?? this.activeCharacter;
    if (!slot) return;
    slot.bodyProportions = { ...proportions };
    syncAnatomyUniforms(slot.uniforms, slot.model.anatomy, slot.model.modelHeight, slot.bodyProportions);
    this.shadowDirty = true;
    this.callbacks.onCastChanged?.(
      this.getCastSummaries(),
      this.activeCharacterId || slot.id,
      this.model
    );
  }

  setCharacterTransform(
    characterId: string,
    posX: number,
    posZ: number,
    rotationY: number,
    posY?: number,
    scale?: number
  ) {
    const slot = this.characters.find((c) => c.id === characterId) ?? this.activeCharacter;
    if (!slot) return;
    slot.posX = posX;
    slot.posZ = posZ;
    slot.rotationY = rotationY;
    if (typeof posY === 'number') slot.posY = posY;
    if (typeof scale === 'number') slot.scale = Math.max(0.35, Math.min(2.4, scale));
    slot.manualPositioned = true;
    this.syncSlotWorldTransform(slot);
    this.shadowDirty = true;
    this.callbacks.onCastChanged?.(
      this.getCastSummaries(),
      this.activeCharacterId || slot.id,
      this.model
    );
  }

  setCharacterVisibility(characterId: string, visible: boolean) {
    const slot = this.characters.find((c) => c.id === characterId);
    if (!slot) return;
    slot.visible = visible;
    this.syncSlotWorldTransform(slot);
    this.shadowDirty = true;
    this.callbacks.onCastChanged?.(
      this.getCastSummaries(),
      this.activeCharacterId || slot.id,
      this.model
    );
  }

  resetCharacterTransform(characterId?: string) {
    const slot = characterId
      ? this.characters.find((c) => c.id === characterId)
      : this.activeCharacter;
    if (!slot) return;
    slot.posX = 0;
    slot.posY = 0;
    slot.posZ = 0;
    slot.rotationY = 0;
    slot.scale = 1.0;
    slot.visible = true;
    slot.manualPositioned = false;
    this.syncSlotWorldTransform(slot);
    this.shadowDirty = true;
    this.callbacks.onCastChanged?.(
      this.getCastSummaries(),
      this.activeCharacterId || slot.id,
      this.model
    );
  }

  injectImpulseAll(target: TapJiggleZone, strength = 1.35) {
    const effStrength =
      this.physicsEngineMode === 'softbody_50'
        ? strength * THREE.MathUtils.clamp(this.secondPhysics.touchPokePower, 0.2, 2.5)
        : strength;
    for (const slot of this.characters) {
      if (this.physicsEngineMode === 'softbody_50') {
        slot.secondJiggleEngine.injectImpulse(target, effStrength);
      } else {
        slot.jiggleEngine.injectImpulse(target, effStrength);
      }
    }
  }

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost?.(true);
  };

  private onContextRestored = () => {
    this.callbacks.onContextLost?.(false);
  };

  private onCameraControlStart = () => {
    this.camTransitionActive = false;
    this.camPendingTransitionCommit = false;
    if (this.camOrbitCommitTimer !== null) {
      window.clearTimeout(this.camOrbitCommitTimer);
      this.camOrbitCommitTimer = null;
    }
    if (!this.isApplyingCamHistory) {
      this.commitCameraSnapshot();
    }
  };

  private onCameraControlEnd = () => {
    if (this.isApplyingCamHistory) return;
    if (this.camOrbitCommitTimer !== null) {
      window.clearTimeout(this.camOrbitCommitTimer);
    }
    this.camOrbitCommitTimer = window.setTimeout(() => {
      this.camOrbitCommitTimer = null;
      this.commitCameraSnapshot();
    }, 180);
    this.notifyCameraHistory(false);
  };

  private projectRayToFloor(clientX: number, clientY: number, planeHeight: number, out: THREE.Vector3): boolean {
    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_pointerNdc, this.camera);
    _floorDragPlane.set(new THREE.Vector3(0, 1, 0), -planeHeight);
    const hit = _raycaster.ray.intersectPlane(_floorDragPlane, out);
    return Boolean(hit);
  }

  private onPointerDown = (e: PointerEvent) => {
    this.pointerDownPos = { x: e.clientX, y: e.clientY, time: performance.now() };
    if (this.stageInteractionMode !== 'jiggle' && this.characters.length > 0) {
      const hit = this.findHitTarget(e.clientX, e.clientY);
      if (hit) {
        if (hit.slot.id !== this.activeCharacterId) {
          this.selectCharacter(hit.slot.id);
        }
        this.controls.enabled = false;
        this.activeDrag.active = true;
        this.activeDrag.pointerId = e.pointerId;
        this.activeDrag.slotId = hit.slot.id;
        this.activeDrag.startClientX = e.clientX;
        this.activeDrag.startRotY = hit.slot.rotationY;
        this.activeDrag.lastNotifyMs = performance.now();
        if (this.projectRayToFloor(e.clientX, e.clientY, hit.slot.posY, _floorDragHit)) {
          this.activeDrag.offsetX = hit.slot.posX - _floorDragHit.x;
          this.activeDrag.offsetZ = hit.slot.posZ - _floorDragHit.z;
        } else {
          this.activeDrag.offsetX = 0;
          this.activeDrag.offsetZ = 0;
        }
        try {
          this.renderer.domElement.setPointerCapture(e.pointerId);
        } catch {
          // Ignore if synthetic pointer
        }
      }
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (!this.activeDrag.active || e.pointerId !== this.activeDrag.pointerId) return;
    const slot = this.characters.find((c) => c.id === this.activeDrag.slotId);
    if (!slot) return;

    if (this.stageInteractionMode === 'move_xz') {
      if (this.projectRayToFloor(e.clientX, e.clientY, slot.posY, _floorDragHit)) {
        slot.posX = THREE.MathUtils.clamp(_floorDragHit.x + this.activeDrag.offsetX, -4.5, 4.5);
        slot.posZ = THREE.MathUtils.clamp(_floorDragHit.z + this.activeDrag.offsetZ, -4.5, 4.5);
        slot.manualPositioned = true;
        this.syncSlotWorldTransform(slot);
        this.shadowDirty = true;
      }
    } else if (this.stageInteractionMode === 'rotate_y') {
      const dx = e.clientX - this.activeDrag.startClientX;
      let nextRot = this.activeDrag.startRotY + dx * 0.012;
      while (nextRot > Math.PI) nextRot -= Math.PI * 2;
      while (nextRot < -Math.PI) nextRot += Math.PI * 2;
      slot.rotationY = nextRot;
      slot.manualPositioned = true;
      this.syncSlotWorldTransform(slot);
      this.shadowDirty = true;
    }

    const now = performance.now();
    if (now - this.activeDrag.lastNotifyMs > 90) {
      this.activeDrag.lastNotifyMs = now;
      this.callbacks.onCastChanged?.(
        this.getCastSummaries(),
        this.activeCharacterId || slot.id,
        this.model
      );
    }
  };

  private onPointerUp = (e: PointerEvent) => {
    if (this.activeDrag.active) {
      const slot = this.characters.find((c) => c.id === this.activeDrag.slotId);
      this.activeDrag.active = false;
      this.activeDrag.pointerId = -1;
      if (this.cameraMode === 'free360') {
        this.controls.enabled = true;
      }
      try {
        this.renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore capture release error
      }
      if (slot) {
        this.callbacks.onCastChanged?.(
          this.getCastSummaries(),
          this.activeCharacterId || slot.id,
          this.model
        );
      }
      return;
    }

    const dx = e.clientX - this.pointerDownPos.x;
    const dy = e.clientY - this.pointerDownPos.y;
    const elapsed = performance.now() - this.pointerDownPos.time;
    if (elapsed >= 260 || dx * dx + dy * dy >= 64 || this.characters.length === 0) {
      return;
    }

    const hit = this.findHitTarget(e.clientX, e.clientY);
    if (hit) {
      if (hit.slot.id !== this.activeCharacterId) {
        this.selectCharacter(hit.slot.id);
      }
      if (this.physicsEngineMode === 'softbody_50') {
        const s = 1.45 * THREE.MathUtils.clamp(this.secondPhysics.touchPokePower, 0.2, 2.5);
        hit.slot.secondJiggleEngine.injectImpulse(hit.zone, s);
      } else {
        hit.slot.jiggleEngine.injectImpulse(hit.zone, 1.45);
      }
      this.callbacks.onPokeFeedback?.(hit.zone);
    }
  };

  private testSphereHit(
    ray: THREE.Ray,
    cx: number,
    cy: number,
    cz: number,
    radius: number
  ): number {
    _raySphereCenter.set(cx, cy, cz);
    _rayToCenter.subVectors(_raySphereCenter, ray.origin);
    const proj = _rayToCenter.dot(ray.direction);
    if (proj < 0) return Infinity;
    const distSq = _rayToCenter.lengthSq() - proj * proj;
    const rSq = radius * radius;
    if (distSq > rSq) return Infinity;
    return proj - Math.sqrt(rSq - distSq);
  }

  private findHitTarget(clientX: number, clientY: number): { slot: SceneCharacterSlot; zone: TapJiggleZone } | null {
    if (this.characters.length === 0) return null;

    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    _raycaster.setFromCamera(_pointerNdc, this.camera);
    const ray = _raycaster.ray;

    let bestSlot: SceneCharacterSlot | null = null;
    let bestZone: TapJiggleZone = 'all';
    let bestDist = Infinity;

    const considerBone = (
      slot: SceneCharacterSlot,
      zone: TapJiggleZone,
      bone: THREE.Bone | null,
      radius: number,
      offsetX = 0,
      offsetY = 0,
      offsetZ = 0
    ) => {
      if (!bone) return;
      bone.getWorldPosition(_hitBoneWorld);
      const t = this.testSphereHit(
        ray,
        _hitBoneWorld.x + offsetX,
        _hitBoneWorld.y + offsetY,
        _hitBoneWorld.z + offsetZ,
        radius
      );
      if (t < bestDist) {
        bestDist = t;
        bestSlot = slot;
        bestZone = zone;
      }
    };

    const considerMidpoint = (
      slot: SceneCharacterSlot,
      zone: TapJiggleZone,
      boneA: THREE.Bone | null,
      boneB: THREE.Bone | null,
      radius: number
    ) => {
      if (!boneA) return;
      boneA.getWorldPosition(_hitBoneWorld);
      if (boneB) {
        boneB.getWorldPosition(_hitBoneWorldB);
        _hitBoneWorld.lerp(_hitBoneWorldB, 0.5);
      }
      const t = this.testSphereHit(ray, _hitBoneWorld.x, _hitBoneWorld.y, _hitBoneWorld.z, radius);
      if (t < bestDist) {
        bestDist = t;
        bestSlot = slot;
        bestZone = zone;
      }
    };

    for (const slot of this.characters) {
      if (!slot.visible) continue;
      const h = slot.model.modelHeight || 1.65;
      const hb = slot.hitBones;
      const anat = slot.model.anatomy;
      const props = slot.bodyProportions;

      // Priority 1: Precise Chest L / R
      const boobRad = h * 0.088 * (0.85 + 0.2 * props.boobSize);
      if (hb.chestLeftBone) {
        considerBone(slot, 'chest_l', hb.chestLeftBone, boobRad);
      } else {
        _hitBoneWorld.set(anat.chestHalfX, anat.chestCenterY, anat.chestCenterZ).applyMatrix4(slot.model.root.matrixWorld);
        const t = this.testSphereHit(ray, _hitBoneWorld.x, _hitBoneWorld.y, _hitBoneWorld.z, boobRad);
        if (t < bestDist) { bestDist = t; bestSlot = slot; bestZone = 'chest_l'; }
      }
      if (hb.chestRightBone) {
        considerBone(slot, 'chest_r', hb.chestRightBone, boobRad);
      } else {
        _hitBoneWorld.set(-anat.chestHalfX, anat.chestCenterY, anat.chestCenterZ).applyMatrix4(slot.model.root.matrixWorld);
        const t = this.testSphereHit(ray, _hitBoneWorld.x, _hitBoneWorld.y, _hitBoneWorld.z, boobRad);
        if (t < bestDist) { bestDist = t; bestSlot = slot; bestZone = 'chest_r'; }
      }

      // Priority 2: Ass / Glutes L / R
      const assRad = h * 0.102 * (0.85 + 0.22 * props.assSize);
      if (hb.gluteLeftBone) {
        considerBone(slot, 'ass_l', hb.gluteLeftBone, assRad);
      } else {
        _hitBoneWorld.set(anat.hipHalfX, anat.hipCenterY, anat.hipCenterZ).applyMatrix4(slot.model.root.matrixWorld);
        const t = this.testSphereHit(ray, _hitBoneWorld.x, _hitBoneWorld.y, _hitBoneWorld.z, assRad);
        if (t < bestDist) { bestDist = t; bestSlot = slot; bestZone = 'ass_l'; }
      }
      if (hb.gluteRightBone) {
        considerBone(slot, 'ass_r', hb.gluteRightBone, assRad);
      } else {
        _hitBoneWorld.set(-anat.hipHalfX, anat.hipCenterY, anat.hipCenterZ).applyMatrix4(slot.model.root.matrixWorld);
        const t = this.testSphereHit(ray, _hitBoneWorld.x, _hitBoneWorld.y, _hitBoneWorld.z, assRad);
        if (t < bestDist) { bestDist = t; bestSlot = slot; bestZone = 'ass_r'; }
      }

      // Priority 3: Thighs L / R
      const thighRad = h * 0.105 * (0.85 + 0.2 * props.thighSize);
      considerMidpoint(slot, 'thigh_l', hb.thighLeftBone, hb.kneeLeftBone, thighRad);
      considerMidpoint(slot, 'thigh_r', hb.thighRightBone, hb.kneeRightBone, thighRad);

      // Priority 4: Belly / Waist
      considerMidpoint(slot, 'belly', hb.chestCenterBone, hb.hipCenterBone, h * 0.115);

      // Priority 5: Arms L / R
      considerMidpoint(slot, 'arm_l', hb.armLeftBone, hb.elbowLeftBone, h * 0.095);
      considerMidpoint(slot, 'arm_r', hb.armRightBone, hb.elbowRightBone, h * 0.095);

      // Priority 6: Head & Hair
      if (hb.headBone) {
        considerBone(slot, 'head', hb.headBone, h * 0.13);
      } else {
        _hitBoneWorld.set(0, h * 0.88, 0).applyMatrix4(slot.model.root.matrixWorld);
        const t = this.testSphereHit(ray, _hitBoneWorld.x, _hitBoneWorld.y, _hitBoneWorld.z, h * 0.13);
        if (t < bestDist) { bestDist = t; bestSlot = slot; bestZone = 'head'; }
      }

      // Broad Lower-Body / Full-Body fallback (calves / skirt / shoulders)
      if (hb.hipCenterBone) {
        considerBone(slot, 'hips', hb.hipCenterBone, h * 0.16);
      }
    }

    return bestSlot ? { slot: bestSlot, zone: bestZone } : null;
  }



  private compileVMDForSlot(slot: SceneCharacterSlot) {
    slot.compiledVMD = this.activeVMD
      ? compileVMDForCharacter(
          this.activeVMD,
          slot.bonesByName,
          slot.restPositions,
          slot.restQuaternions,
          slot.model.skinnedMeshes,
          slot.model.movableBones,
          this.activeVMD.hasFootIKMotion ? slot.legIkLinkBones : undefined
        )
      : null;
  }

  private syncCompiledPoseOverrides(slot: SceneCharacterSlot) {
    const out: CompiledPoseOverrideEntry[] = [];
    slot.poseOverrides.forEach((offset, boneName) => {
      const bone = slot.bonesByName.get(boneName);
      if (bone) {
        _poseEuler.set(offset.rx, offset.ry, offset.rz, 'XYZ');
        const q = new THREE.Quaternion().setFromEuler(_poseEuler);
        out.push({ bone, quat: q });
      }
    });
    slot.compiledPoseOverrides = out;
  }

  private syncCompiledMorphOverrides(slot: SceneCharacterSlot) {
    const out: CompiledMorphOverrideEntry[] = [];
    slot.morphOverrides.forEach((weight, morphName) => {
      for (const mesh of slot.model.skinnedMeshes) {
        const idx = mesh.morphTargetDictionary?.[morphName];
        if (idx !== undefined && mesh.morphTargetInfluences) {
          out.push({ influences: mesh.morphTargetInfluences, index: idx, weight });
        }
      }
    });
    slot.compiledMorphOverrides = out;
  }

  setVMDMotion(vmd: ParsedVMD | null) {
    this.activeVMD = vmd;
    this.currentTime = 0;
    for (const slot of this.characters) {
      this.resetBonesToRest(slot);
      this.compileVMDForSlot(slot);
    }
  }

  resetBonesToRest(slot?: SceneCharacterSlot) {
    const target = slot ?? this.activeCharacter;
    if (!target) return;
    const bones = target.model.bones;
    const restPosList = target.restPosList;
    const restQuatList = target.restQuatList;
    for (let i = 0, len = bones.length; i < len; i++) {
      const b = bones[i];
      const rp = restPosList[i];
      const rq = restQuatList[i];
      if (rp) b.position.copy(rp);
      if (rq) b.quaternion.copy(rq);
      b.scale.set(1, 1, 1);
    }
  }

  private applyGrants(slot: SceneCharacterSlot) {
    const grants = slot.compiledGrants;
    const len = grants.length;
    if (len === 0) return;

    // Snapshot pre-grant parent rotations when localGrant (0x0080) is used
    for (let i = 0; i < len; i++) {
      const g = grants[i];
      if (g.localGrant) {
        g.preGrantParentQuat.copy(g.parent.quaternion);
      }
    }

    for (let i = 0; i < len; i++) {
      const grant = grants[i];
      const bone = grant.bone;
      const parent = grant.parent;

      if (grant.grantRotation) {
        const srcQuat = grant.localGrant ? grant.preGrantParentQuat : parent.quaternion;
        if (grant.restParentQuat) {
          _grantDeltaQ.copy(grant.restParentQuat).invert().multiply(srcQuat);
        } else {
          _grantDeltaQ.copy(srcQuat);
        }
        if (grant.ratio < 0) _grantDeltaQ.invert();
        if (_grantDeltaQ.w < 0) {
          _grantDeltaQ.set(-_grantDeltaQ.x, -_grantDeltaQ.y, -_grantDeltaQ.z, -_grantDeltaQ.w);
        }
        const absRatio = Math.abs(grant.ratio);
        if (absRatio <= 1.0) {
          _grantLerpQ.identity().slerp(_grantDeltaQ, absRatio);
        } else {
          const halfAngle = Math.acos(THREE.MathUtils.clamp(_grantDeltaQ.w, -1, 1));
          const sinHalf = Math.sqrt(Math.max(0, 1 - _grantDeltaQ.w * _grantDeltaQ.w));
          if (sinHalf > 1e-5) {
            _grantAxis.set(_grantDeltaQ.x / sinHalf, _grantDeltaQ.y / sinHalf, _grantDeltaQ.z / sinHalf);
            _grantLerpQ.setFromAxisAngle(_grantAxis, halfAngle * 2 * absRatio);
          } else {
            _grantLerpQ.identity();
          }
        }
        bone.quaternion.multiply(_grantLerpQ);
      }

      if (grant.grantTranslation && grant.restParentPos) {
        _grantVec.copy(parent.position).sub(grant.restParentPos).multiplyScalar(grant.ratio);
        bone.position.add(_grantVec);
      }
    }
  }

  setShader(id: ShaderId, params: ShaderParams) {
    this.shaderId = id;
    this.shaderParams = params;
    this.shadowDirty = true;
    const azRad = THREE.MathUtils.degToRad(params.lightAzimuth);
    const elRad = THREE.MathUtils.degToRad(params.lightElevation ?? 42);
    const rHoriz = Math.cos(elRad) * 5.2;
    this.keyLight.position.set(Math.sin(azRad) * rHoriz, Math.max(0.6, Math.sin(elRad) * 5.8), Math.cos(azRad) * rHoriz);
    this.keyLight.color.set(params.keyLightTint || '#fff5ea');
    for (const slot of this.characters) {
      applyShaderPresetToModel(slot.model, id, params, slot.uniforms);
      slot.uniforms.uLightDirView.value
        .copy(slot.uniforms.uLightDir.value)
        .transformDirection(this.camera.matrixWorldInverse)
        .normalize();
    }
  }

  setShadersPlus(cfg: ShadersPlusConfig) {
    const prev = this.shadersPlus;
    this.shadersPlus = {
      models: { ...cfg.models },
      stage: { ...cfg.stage },
    };
    const mActive = cfg.models.bloomEnabled || cfg.models.motionBlurEnabled;
    const sActive = cfg.stage.bloomEnabled || cfg.stage.motionBlurEnabled;
    if (this.mainPipeline) {
      const mainTargetCfg = !sActive && mActive ? cfg.models : cfg.stage;
      this.syncLayerPipelineSettings(this.mainPipeline, mainTargetCfg);
      if (
        (!prev.stage.motionBlurEnabled && cfg.stage.motionBlurEnabled) ||
        (!prev.models.motionBlurEnabled && cfg.models.motionBlurEnabled)
      ) {
        this.mainPipeline.motionBlurPass.reset();
      }
    }
    if (this.modelsPipeline) {
      this.syncLayerPipelineSettings(this.modelsPipeline, cfg.models);
      if (!prev.models.motionBlurEnabled && cfg.models.motionBlurEnabled) {
        this.modelsPipeline.motionBlurPass.reset();
      }
    }
  }

  loadBuiltinStage(preset: 'cyber_arena' | 'idol_concert') {
    const stage = preset === 'cyber_arena' ? createCyberArenaStage() : createIdolConcertStage();
    this.mountStage(stage);
    return stage;
  }

  loadBinaryStage(
    buffer: ArrayBuffer,
    fileName: string,
    textures: Map<string, THREE.Texture>,
    cacheId?: string
  ) {
    const stage = parseStageFile(buffer, fileName, textures, cacheId);
    this.mountStage(stage);
    return stage;
  }

  private mountStage(stage: LoadedMMDStage) {
    if (this.customStage) {
      disposeStage(this.customStage, this.scene);
      this.customStage = null;
    }
    this.customStage = stage;
    this.scene.add(stage.root);
    this.stageSettings = {
      ...this.stageSettings,
      activeStageId: stage.cacheId ?? stage.id,
      stageName: stage.name,
      visible: true,
      posX: 0,
      posY: 0,
      posZ: 0,
      rotationY: 0,
      scale: 1.0,
    };
    this.applyStageTransformAndFlags();
    this.callbacks.onStageChanged?.({
      id: stage.id,
      name: stage.name,
      vertexCount: stage.vertexCount,
      triangleCount: stage.triangleCount,
      visible: stage.visible,
    });
  }

  clearStage() {
    if (!this.customStage) return;
    disposeStage(this.customStage, this.scene);
    this.customStage = null;
    this.stageSettings = {
      ...this.stageSettings,
      activeStageId: null,
      stageName: null,
    };
    this.setBackdrop(this.currentBackdrop);
    this.shadowDirty = true;
    this.callbacks.onStageChanged?.(null);
  }

  updateStageSettings(next: StageSettings) {
    this.stageSettings = { ...next };
    this.applyStageTransformAndFlags();
  }

  private applyStageTransformAndFlags() {
    const st = this.customStage;
    const cfg = this.stageSettings;
    if (st) {
      st.visible = cfg.visible;
      st.posX = cfg.posX;
      st.posY = cfg.posY;
      st.posZ = cfg.posZ;
      st.rotationY = cfg.rotationY;
      st.scale = cfg.scale;
      st.hideDefaultFloor = cfg.hideDefaultFloor;
      st.hideDefaultGrid = cfg.hideDefaultGrid;
      st.stageShadows = cfg.stageShadows;

      st.root.visible = cfg.visible;
      st.root.position.set(cfg.posX, cfg.posY, cfg.posZ);
      st.root.rotation.y = (cfg.rotationY * Math.PI) / 180;
      st.root.scale.setScalar(cfg.scale);
      st.root.updateMatrixWorld(true);

      const allowShadow = cfg.stageShadows && this.shadowsEnabled && !this.isSoftwareGl;
      for (const m of st.meshes) {
        m.receiveShadow = allowShadow;
        m.castShadow = allowShadow;
        m.layers.set(1);
      }
    }
    this.syncStageEnvironmentVisibility();
    this.shadowDirty = true;
  }

  private syncStageEnvironmentVisibility() {
    const hasVisibleStage = Boolean(this.customStage && this.customStage.visible);
    if (hasVisibleStage) {
      if (this.stageSettings.hideDefaultFloor || this.currentBackdrop === 'transparent_dark') {
        this.floorMesh.visible = false;
      } else {
        this.floorMesh.visible = true;
      }
      if (this.stageSettings.hideDefaultGrid || this.currentBackdrop === 'transparent_dark') {
        this.gridHelper.visible = false;
      } else {
        this.gridHelper.visible = this.showGrid;
      }
      // Clear heavy studio fog when a full community stage is visible so distant walls/skydomes stay sharp
      this.scene.fog = null;
    }
  }

  setBackdrop(backdrop: StageBackdrop) {
    this.currentBackdrop = backdrop;
    const floorMat = this.floorMesh.material as THREE.MeshLambertMaterial;
    if (backdrop === 'transparent_dark') {
      this.scene.background = null;
      this.scene.fog = null;
      this.floorMesh.visible = false;
      this.gridHelper.visible = false;
    } else if (backdrop === 'midnight_cyclorama') {
      this.scene.background = new THREE.Color(0x060913);
      this.scene.fog = this.fogEnabled ? new THREE.FogExp2(0x060913, 0.05) : null;
      this.floorMesh.visible = true;
      floorMat.color.setHex(0x0b1020);
      this.gridHelper.visible = false;
    } else if (backdrop === 'idol_concert') {
      this.scene.background = new THREE.Color(0x160824);
      this.scene.fog = this.fogEnabled ? new THREE.FogExp2(0x1a092e, 0.042) : null;
      this.floorMesh.visible = true;
      floorMat.color.setHex(0x1f0c33);
      this.gridHelper.visible = this.showGrid;
    } else if (backdrop === 'cyberpunk_arena') {
      this.scene.background = new THREE.Color(0x03111c);
      this.scene.fog = this.fogEnabled ? new THREE.FogExp2(0x041624, 0.045) : null;
      this.floorMesh.visible = true;
      floorMat.color.setHex(0x061a29);
      this.gridHelper.visible = this.showGrid;
    } else if (backdrop === 'sakura_shrine') {
      this.scene.background = new THREE.Color(0x21101d);
      this.scene.fog = this.fogEnabled ? new THREE.FogExp2(0x281322, 0.038) : null;
      this.floorMesh.visible = true;
      floorMat.color.setHex(0x2b1724);
      this.gridHelper.visible = this.showGrid;
    } else if (backdrop === 'studio_grid') {
      this.scene.background = new THREE.Color(0x0d1018);
      this.scene.fog = this.fogEnabled ? new THREE.FogExp2(0x0d1018, 0.045) : null;
      this.floorMesh.visible = true;
      floorMat.color.setHex(0x131824);
      this.gridHelper.visible = this.showGrid;
    } else {
      this.scene.background = new THREE.Color(0x0b0d12);
      this.scene.fog = this.fogEnabled ? new THREE.FogExp2(0x0b0d12, 0.045) : null;
      this.floorMesh.visible = true;
      floorMat.color.setHex(0x11141e);
      this.gridHelper.visible = this.showGrid;
    }
    this.syncStageEnvironmentVisibility();
  }

  setShowGrid(show: boolean) {
    this.showGrid = show;
    if (this.currentBackdrop !== 'transparent_dark' && this.currentBackdrop !== 'midnight_cyclorama') {
      this.gridHelper.visible = show;
    }
    this.syncStageEnvironmentVisibility();
  }

  setShowAxes(show: boolean) {
    this.showAxes = show;
    this.axesHelper.visible = show;
  }

  setShadowsEnabled(enabled: boolean) {
    this.shadowsEnabled = enabled;
    this.renderer.shadowMap.enabled = enabled && !this.isSoftwareGl;
    this.keyLight.castShadow = enabled && !this.isSoftwareGl;
    this.floorMesh.receiveShadow = enabled && !this.isSoftwareGl;
    if (this.customStage) {
      const allow = enabled && this.stageSettings.stageShadows && !this.isSoftwareGl;
      for (const m of this.customStage.meshes) {
        m.receiveShadow = allow;
        m.castShadow = allow;
      }
    }
    this.shadowDirty = true;
  }

  setFogEnabled(enabled: boolean) {
    this.fogEnabled = enabled;
    this.setBackdrop(this.currentBackdrop);
  }

  setLoopPlayback(enabled: boolean) {
    this.loopPlayback = enabled;
  }

  setPhysicsFrozen(frozen: boolean) {
    this.physicsFrozen = frozen;
  }

  setLipSyncEnabled(enabled: boolean) {
    this.lipSyncEnabled = enabled;
  }

  setAudioOffset(offsetSec: number) {
    this.audioOffsetSec = THREE.MathUtils.clamp(offsetSec, -1.0, 1.0);
  }

  private getEffectiveTimelineDuration(hasCustomCamActive: boolean): number {
    return Math.max(
      0.1,
      this.activeVMD?.duration ||
        (hasCustomCamActive
          ? this.getCustomCameraDuration()
          : audioSyncManager.getActiveTrackDuration() || 8.0)
    );
  }

  stepFrame(deltaFrames: number) {
    const hasCustomCamActive =
      this.customCameraEnabled &&
      this.customCameraPlaying &&
      this.customCameraKeyframes.length > 0;
    const dur = this.getEffectiveTimelineDuration(hasCustomCamActive);
    const stepSec = deltaFrames / 30;
    let next = this.currentTime + stepSec;
    if (next < 0) next = dur + (next % dur);
    if (next >= dur) next = next % dur;
    this.currentTime = next;
    this.hasPrevParentTransform = false;
    this.callbacks.onTimeUpdate?.(this.currentTime, dur);
  }

  setShowSkeleton(show: boolean) {
    this.showSkeleton = show;
    for (const slot of this.characters) {
      if (slot.skeletonHelper) {
        slot.skeletonHelper.visible = show && slot.visible;
      }
    }
  }

  setEyeTracking(enabled: boolean) {
    this.eyeTracking = enabled;
  }

  setAutoBlink(enabled: boolean) {
    this.autoBlink = enabled;
  }

  setPartVisibility(partId: string, visible: boolean) {
    const slot = this.activeCharacter;
    if (!slot) return;
    const part = slot.model.parts.find((p) => p.id === partId);
    if (!part) return;
    part.visible = visible;
    const mesh = slot.model.skinnedMeshes[part.meshIndex];
    if (!mesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const mat = mats[part.materialIndex];
    if (mat) mat.visible = visible;
    this.shadowDirty = true;
  }

  setAllPartsVisible(visible: boolean) {
    const slot = this.activeCharacter;
    if (!slot) return;
    for (const part of slot.model.parts) {
      part.visible = visible;
      const mesh = slot.model.skinnedMeshes[part.meshIndex];
      const mats = mesh ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : [];
      const mat = mats[part.materialIndex];
      if (mat) mat.visible = visible;
    }
    this.shadowDirty = true;
  }

  setBonePoseOffset(boneName: string, offset: BonePoseOffset) {
    const slot = this.activeCharacter;
    if (!slot) return;
    slot.poseOverrides.set(boneName, offset);
    this.syncCompiledPoseOverrides(slot);
    this.shadowDirty = true;
  }

  resetSingleBoneOffset(boneName: string) {
    const slot = this.activeCharacter;
    if (!slot || !boneName) return;
    slot.poseOverrides.delete(boneName);
    this.syncCompiledPoseOverrides(slot);
    this.shadowDirty = true;
  }

  clearPoseOverrides() {
    const slot = this.activeCharacter;
    if (!slot) return;
    slot.poseOverrides.clear();
    slot.compiledPoseOverrides = [];
    this.resetBonesToRest(slot);
    this.shadowDirty = true;
  }

  mirrorActivePose(): Record<string, BonePoseOffset> {
    const slot = this.activeCharacter;
    if (!slot) return {};
    const swapLR = (name: string): string => {
      if (name.startsWith('左')) return '右' + name.slice(1);
      if (name.startsWith('右')) return '左' + name.slice(1);
      if (/_l\b/i.test(name)) return name.replace(/_l\b/i, '_r');
      if (/_r\b/i.test(name)) return name.replace(/_r\b/i, '_l');
      return name;
    };
    const nextMap = new Map<string, BonePoseOffset>();
    slot.poseOverrides.forEach((off, bName) => {
      const targetName = swapLR(bName);
      nextMap.set(targetName, { rx: off.rx, ry: -off.ry, rz: -off.rz });
    });
    slot.poseOverrides = nextMap;
    this.syncCompiledPoseOverrides(slot);
    this.shadowDirty = true;
    const out: Record<string, BonePoseOffset> = {};
    slot.poseOverrides.forEach((v, k) => { out[k] = v; });
    return out;
  }

  copyActivePose(): boolean {
    const slot = this.activeCharacter;
    if (!slot) return false;
    const copy: Record<string, BonePoseOffset> = {};
    slot.poseOverrides.forEach((v, k) => { copy[k] = { ...v }; });
    this.copiedPoseClipboard = copy;
    return true;
  }

  pastePoseToActive(): Record<string, BonePoseOffset> | null {
    const slot = this.activeCharacter;
    if (!slot || !this.copiedPoseClipboard) return null;
    slot.poseOverrides.clear();
    Object.entries(this.copiedPoseClipboard).forEach(([k, v]) => {
      slot.poseOverrides.set(k, { ...v });
    });
    this.syncCompiledPoseOverrides(slot);
    this.shadowDirty = true;
    return { ...this.copiedPoseClipboard };
  }

  setMorphWeight(morphName: string, weight: number) {
    const slot = this.activeCharacter;
    if (!slot) return;
    slot.morphOverrides.set(morphName, weight);
    this.syncCompiledMorphOverrides(slot);
  }

  applyMorphPreset(preset: MorphQuickPreset): Record<string, number> {
    const slot = this.activeCharacter;
    if (!slot) return {};
    slot.morphOverrides.clear();
    const setMatching = (pattern: RegExp, weight: number) => {
      for (const mn of slot.model.morphNames) {
        if (pattern.test(mn.trim())) {
          slot.morphOverrides.set(mn, weight);
        }
      }
    };
    if (preset === 'smile') {
      setMatching(/^(笑い|にこり|smile|happy|にやり|あ|mouth_?smile)$/i, 0.85);
    } else if (preset === 'wink') {
      setMatching(/^(ウィンク|ウィンク左|wink|wink_l|笑い)$/i, 0.95);
    } else if (preset === 'surprised') {
      setMatching(/^(びっくり|驚き|surprise|お|o|見開き)$/i, 0.9);
    } else if (preset === 'shy') {
      setMatching(/^(照れ|赤面|blush|困る|shy|にこり)$/i, 0.85);
    }
    this.syncCompiledMorphOverrides(slot);
    const out: Record<string, number> = {};
    slot.morphOverrides.forEach((v, k) => { out[k] = v; });
    return out;
  }

  applyPosePreset(preset: ExtendedPosePreset) {
    const slot = this.activeCharacter;
    if (!slot) return;
    this.shadowDirty = true;
    slot.poseOverrides.clear();
    if (preset === 't_pose') {
      slot.compiledPoseOverrides = [];
      return;
    }

    if (preset === 'model_pose') {
      slot.poseOverrides.set('腰', { rx: 0, ry: 0.22, rz: 0.08 });
      slot.poseOverrides.set('上半身', { rx: -0.05, ry: -0.18, rz: -0.06 });
      slot.poseOverrides.set('頭', { rx: 0.05, ry: -0.08, rz: 0.08 });
      slot.poseOverrides.set('左腕', { rx: 0.15, ry: 0, rz: 0.95 });
      slot.poseOverrides.set('左ひじ', { rx: 0, ry: 0, rz: 0.55 });
      slot.poseOverrides.set('右腕', { rx: 0.2, ry: 0, rz: -1.1 });
      slot.poseOverrides.set('右ひじ', { rx: -0.3, ry: 0, rz: -0.45 });
      slot.poseOverrides.set('左足', { rx: -0.08, ry: 0, rz: -0.04 });
      slot.poseOverrides.set('右足', { rx: 0.08, ry: 0, rz: 0.07 });
    } else if (preset === 'hip_sway') {
      slot.poseOverrides.set('腰', { rx: 0.06, ry: -0.25, rz: -0.22 });
      slot.poseOverrides.set('上半身', { rx: -0.06, ry: 0.22, rz: 0.18 });
      slot.poseOverrides.set('左腕', { rx: 0.25, ry: 0, rz: 0.85 });
      slot.poseOverrides.set('右腕', { rx: -0.1, ry: 0, rz: -0.95 });
      if (this.physicsEngineMode === 'softbody_50') {
        slot.secondJiggleEngine.injectImpulse('all', 1.35);
      } else {
        slot.jiggleEngine.injectImpulse('all', 1.35);
      }
    } else if (preset === 'sit') {
      slot.poseOverrides.set('センター', { rx: 0, ry: 0, rz: 0 });
      slot.poseOverrides.set('下半身', { rx: 0.2, ry: 0, rz: 0 });
      slot.poseOverrides.set('左足', { rx: -1.35, ry: 0, rz: -0.08 });
      slot.poseOverrides.set('右足', { rx: -1.35, ry: 0, rz: 0.08 });
      slot.poseOverrides.set('左ひざ', { rx: 1.4, ry: 0, rz: 0 });
      slot.poseOverrides.set('右ひざ', { rx: 1.4, ry: 0, rz: 0 });
      slot.poseOverrides.set('左腕', { rx: 0.15, ry: 0, rz: -0.85 });
      slot.poseOverrides.set('右腕', { rx: 0.15, ry: 0, rz: 0.85 });
    } else if (preset === 'jump') {
      slot.poseOverrides.set('上半身', { rx: -0.12, ry: 0, rz: 0 });
      slot.poseOverrides.set('頭', { rx: -0.08, ry: 0, rz: 0 });
      slot.poseOverrides.set('左腕', { rx: -0.2, ry: 0, rz: 0.65 });
      slot.poseOverrides.set('右腕', { rx: -0.2, ry: 0, rz: -0.65 });
      slot.poseOverrides.set('左ひじ', { rx: 0.35, ry: 0, rz: 0.4 });
      slot.poseOverrides.set('右ひじ', { rx: 0.35, ry: 0, rz: -0.4 });
      slot.poseOverrides.set('左足', { rx: -0.45, ry: 0, rz: -0.12 });
      slot.poseOverrides.set('右足', { rx: 0.28, ry: 0, rz: 0.12 });
      slot.poseOverrides.set('左ひざ', { rx: 1.15, ry: 0, rz: 0 });
      slot.poseOverrides.set('右ひざ', { rx: 0.45, ry: 0, rz: 0 });
      if (this.physicsEngineMode === 'softbody_50') {
        slot.secondJiggleEngine.injectImpulse('all', 1.6);
      } else {
        slot.jiggleEngine.injectImpulse('all', 1.6);
      }
    } else {
      slot.poseOverrides.set('左腕', { rx: 0.05, ry: 0, rz: -1.05 });
      slot.poseOverrides.set('右腕', { rx: 0.05, ry: 0, rz: 1.05 });
    }
    this.syncCompiledPoseOverrides(slot);
  }

  setCameraMode(mode: CameraViewMode, skipHistory = false) {
    if (!skipHistory && mode !== this.cameraMode && !this.isApplyingCamHistory) {
      this.flushPendingCameraCommits();
      this.commitCameraSnapshot();
    }
    this.camTransitionActive = false;
    this.cameraMode = mode;
    this.useVMDCamera = mode === 'vmd';
    this.hasPrevParentTransform = false;

    if (mode === 'free360') {
      this.camera.up.set(0, 1, 0);
      this.controls.enabled = true;
      this.controls.update();
    } else {
      this.controls.enabled = false;
    }
    if (!skipHistory && !this.isApplyingCamHistory) {
      this.commitCameraSnapshot();
    }
  }

  setAutoOrbit360(enabled: boolean) {
    this.autoOrbit360 = enabled;
    this.controls.autoRotate = enabled;
    this.controls.autoRotateSpeed = 2.0;
  }

  setCameraFov(fovDeg: number, skipHistory = false) {
    const nextFov = THREE.MathUtils.clamp(fovDeg, 16, 85);
    if (!skipHistory && !this.isApplyingCamHistory) {
      if (this.camFovCommitTimer === null) {
        this.commitCameraSnapshot();
      } else {
        window.clearTimeout(this.camFovCommitTimer);
      }
      this.camFovCommitTimer = window.setTimeout(() => {
        this.camFovCommitTimer = null;
        this.commitCameraSnapshot();
      }, 260);
      this.notifyCameraHistory(false);
    }
    this.camera.fov = nextFov;
    this.camera.updateProjectionMatrix();
  }

  setCameraParentBone(target: CameraParentBone) {
    if (this.cameraParentBone === target) return;
    this.cameraParentBone = target;
    this.hasPrevParentTransform = false;
    this.hasPrevAutoCenter = false;
    this.hasPrevFollowPos = false;
  }

  setCameraParentFollowRot(enabled: boolean) {
    this.cameraParentFollowRot = enabled;
    this.hasPrevParentTransform = false;
  }

  private resolveCameraParentBone(slot: SceneCharacterSlot, target: CameraParentBone): THREE.Bone | null {
    if (target === 'off') return null;
    const hb = slot.hitBones;
    if (target === 'head') {
      return hb.headBone || slot.bonesByName.get('首') || slot.bonesByName.get('neck') || hb.chestCenterBone;
    }
    if (target === 'chest') {
      return (
        hb.chestCenterBone ||
        slot.bonesByName.get('上半身') ||
        slot.bonesByName.get('upper_body') ||
        slot.bonesByName.get('spine') ||
        null
      );
    }
    if (target === 'hips') {
      return (
        hb.hipCenterBone ||
        slot.bonesByName.get('腰') ||
        slot.bonesByName.get('下半身') ||
        slot.bonesByName.get('センター') ||
        slot.bonesByName.get('pelvis') ||
        slot.bonesByName.get('hips') ||
        null
      );
    }
    if (target === 'hand_l') {
      return (
        slot.bonesByName.get('左手首') ||
        slot.bonesByName.get('左手') ||
        slot.bonesByName.get('hand_l') ||
        slot.bonesByName.get('wrist_l') ||
        slot.bonesByName.get('l_hand') ||
        hb.elbowLeftBone ||
        hb.armLeftBone
      );
    }
    if (target === 'hand_r') {
      return (
        slot.bonesByName.get('右手首') ||
        slot.bonesByName.get('右手') ||
        slot.bonesByName.get('hand_r') ||
        slot.bonesByName.get('wrist_r') ||
        slot.bonesByName.get('r_hand') ||
        hb.elbowRightBone ||
        hb.armRightBone
      );
    }
    return null;
  }

  private captureCameraHistorySnapshot(): CameraHistorySnapshot {
    let relToParent = false;
    let relPosX = 0;
    let relPosY = 0;
    let relPosZ = 0;
    let relTargetX = 0;
    let relTargetY = 0;
    let relTargetZ = 0;
    if (this.cameraParentBone !== 'off' && this.activeCharacter) {
      const parentBone = this.resolveCameraParentBone(this.activeCharacter, this.cameraParentBone);
      if (parentBone) {
        parentBone.getWorldPosition(_parentCurrPos);
        relToParent = true;
        relPosX = this.camera.position.x - _parentCurrPos.x;
        relPosY = this.camera.position.y - _parentCurrPos.y;
        relPosZ = this.camera.position.z - _parentCurrPos.z;
        relTargetX = this.controls.target.x - _parentCurrPos.x;
        relTargetY = this.controls.target.y - _parentCurrPos.y;
        relTargetZ = this.controls.target.z - _parentCurrPos.z;
      }
    }
    return {
      posX: this.camera.position.x,
      posY: this.camera.position.y,
      posZ: this.camera.position.z,
      targetX: this.controls.target.x,
      targetY: this.controls.target.y,
      targetZ: this.controls.target.z,
      fov: this.camera.fov,
      cameraMode: this.cameraMode,
      relToParent,
      relPosX,
      relPosY,
      relPosZ,
      relTargetX,
      relTargetY,
      relTargetZ,
    };
  }

  private areSnapshotsEqual(a: CameraHistorySnapshot, b: CameraHistorySnapshot): boolean {
    if (a.cameraMode !== b.cameraMode) return false;
    if (Math.abs(a.fov - b.fov) > 0.15) return false;
    const dxP = a.posX - b.posX;
    const dyP = a.posY - b.posY;
    const dzP = a.posZ - b.posZ;
    const dxT = a.targetX - b.targetX;
    const dyT = a.targetY - b.targetY;
    const dzT = a.targetZ - b.targetZ;
    return dxP * dxP + dyP * dyP + dzP * dzP < 1e-4 && dxT * dxT + dyT * dyT + dzT * dzT < 1e-4;
  }

  private notifyCameraHistory(includeState = false) {
    this.callbacks.onCameraHistoryChange?.(
      this.canUndoCamera(),
      this.canRedoCamera(),
      includeState ? this.camera.fov : undefined,
      includeState ? this.cameraMode : undefined
    );
  }

  private flushPendingCameraCommits() {
    let flushed = false;
    if (this.camOrbitCommitTimer !== null) {
      window.clearTimeout(this.camOrbitCommitTimer);
      this.camOrbitCommitTimer = null;
      flushed = true;
    }
    if (this.camFovCommitTimer !== null) {
      window.clearTimeout(this.camFovCommitTimer);
      this.camFovCommitTimer = null;
      flushed = true;
    }
    if (flushed) {
      this.commitCameraSnapshot();
    }
  }

  private commitCameraSnapshot() {
    if (this.isApplyingCamHistory) return;
    const snap = this.captureCameraHistorySnapshot();
    const cur = this.camHistoryIdx >= 0 ? this.camHistory[this.camHistoryIdx] : null;
    if (cur && this.areSnapshotsEqual(cur, snap)) {
      this.notifyCameraHistory(false);
      return;
    }
    if (this.camHistoryIdx < this.camHistory.length - 1) {
      this.camHistory.splice(this.camHistoryIdx + 1);
    }
    this.camHistory.push(snap);
    if (this.camHistory.length > 40) {
      this.camHistory.shift();
    }
    this.camHistoryIdx = this.camHistory.length - 1;
    this.notifyCameraHistory(false);
  }

  private applyCameraHistorySnapshot(snap: CameraHistorySnapshot) {
    this.isApplyingCamHistory = true;
    try {
      this.camTransitionActive = false;
      this.camPendingTransitionCommit = false;
      this.cameraMode = snap.cameraMode;
      this.useVMDCamera = snap.cameraMode === 'vmd';
      this.camera.fov = snap.fov;
      this.camera.up.set(0, 1, 0);
      this.camera.updateProjectionMatrix();

      let appliedParent = false;
      if (snap.relToParent && this.cameraParentBone !== 'off' && this.activeCharacter) {
        const parentBone = this.resolveCameraParentBone(this.activeCharacter, this.cameraParentBone);
        if (parentBone) {
          parentBone.getWorldPosition(_parentCurrPos);
          this.camera.position.set(
            _parentCurrPos.x + snap.relPosX,
            _parentCurrPos.y + snap.relPosY,
            _parentCurrPos.z + snap.relPosZ
          );
          this.controls.target.set(
            _parentCurrPos.x + snap.relTargetX,
            _parentCurrPos.y + snap.relTargetY,
            _parentCurrPos.z + snap.relTargetZ
          );
          appliedParent = true;
        }
      }
      if (!appliedParent) {
        this.camera.position.set(snap.posX, snap.posY, snap.posZ);
        this.controls.target.set(snap.targetX, snap.targetY, snap.targetZ);
      }

      this.controls.enabled =
        this.cameraMode === 'free360' && !(this.customCameraEnabled && this.customCameraPlaying);
      this.controls.update();
      this.camera.updateMatrixWorld();
      this.camera.matrixWorldInverse.copy(this.camera.matrixWorld).invert();
      this.hasPrevAutoCenter = false;
      this.hasPrevFollowPos = false;
      this.hasPrevParentTransform = false;
    } finally {
      this.isApplyingCamHistory = false;
    }
    this.notifyCameraHistory(true);
  }

  canUndoCamera(): boolean {
    return (
      this.camHistoryIdx > 0 ||
      this.camOrbitCommitTimer !== null ||
      this.camFovCommitTimer !== null
    );
  }

  canRedoCamera(): boolean {
    return this.camHistoryIdx >= 0 && this.camHistoryIdx < this.camHistory.length - 1;
  }

  undoCamera(): { ok: boolean; fov: number; cameraMode: CameraViewMode } | null {
    this.flushPendingCameraCommits();
    if (this.camHistoryIdx <= 0) {
      this.notifyCameraHistory(false);
      return null;
    }
    this.camHistoryIdx -= 1;
    const snap = this.camHistory[this.camHistoryIdx];
    this.applyCameraHistorySnapshot(snap);
    return { ok: true, fov: snap.fov, cameraMode: snap.cameraMode };
  }

  redoCamera(): { ok: boolean; fov: number; cameraMode: CameraViewMode } | null {
    this.flushPendingCameraCommits();
    if (this.camHistoryIdx >= this.camHistory.length - 1) {
      this.notifyCameraHistory(false);
      return null;
    }
    this.camHistoryIdx += 1;
    const snap = this.camHistory[this.camHistoryIdx];
    this.applyCameraHistorySnapshot(snap);
    return { ok: true, fov: snap.fov, cameraMode: snap.cameraMode };
  }

  setCameraFollowActive(enabled: boolean) {
    this.followActiveChar = enabled;
    this.hasPrevFollowPos = false;
  }

  setAutoCenterMode(mode: AutoCenterMode) {
    this.autoCenterMode = mode;
    this.controls.enablePan = true;
    this.hasPrevAutoCenter = false;
    this.activePresetOffsetX = 0;
    if (mode !== 'off') {
      const center = this.computeLiveStageCenter(_liveCenter);
      if (center) {
        const dx = center.x - this.controls.target.x;
        const dy = center.y - this.controls.target.y;
        const dz = center.z - this.controls.target.z;
        this.controls.target.set(center.x, center.y, center.z);
        this.camera.position.x += dx;
        this.camera.position.y += dy;
        this.camera.position.z += dz;
        this.controls.update();
        this.prevAutoCenter.copy(center);
        this.hasPrevAutoCenter = true;
      }
    }
  }

  setCameraPresetConfigs(configs: Record<CameraPreset, CameraPresetConfig>) {
    this.cameraPresetConfigs = configs;
  }

  setCustomCameraTrack(enabled: boolean, playing: boolean, keyframes: CustomCameraKeyframe[]) {
    this.customCameraEnabled = enabled;
    this.customCameraPlaying = playing;
    this.customCameraKeyframes = [...keyframes].sort((a, b) => a.frame - b.frame);
    if (enabled && playing && this.cameraMode === 'free360') {
      this.controls.enabled = false;
    } else if (this.cameraMode === 'free360') {
      this.controls.enabled = true;
    }
  }

  private getCustomCameraDuration(): number {
    const kfs = this.customCameraKeyframes;
    if (!kfs || kfs.length === 0) return 8.0;
    return Math.max(2.0, kfs[kfs.length - 1].frame / 30);
  }

  private computeLiveStageCenter(out: THREE.Vector3): THREE.Vector3 | null {
    if (this.characters.length === 0) return null;
    if (this.autoCenterMode === 'all' && this.characters.length > 1) {
      let sx = 0;
      let sy = 0;
      let sz = 0;
      let count = 0;
      for (let i = 0; i < this.characters.length; i++) {
        const s = this.characters[i];
        if (!s.visible) continue;
        const h = (s.model.modelHeight || 1.65) * s.scale;
        const hipBone = s.hitBones.hipCenterBone;
        if (hipBone) {
          hipBone.getWorldPosition(_pelvisWorld);
          sx += _pelvisWorld.x;
          sy += s.posY + h * 0.56;
          sz += _pelvisWorld.z;
        } else {
          sx += s.posX;
          sy += s.posY + h * 0.56;
          sz += s.posZ;
        }
        count++;
      }
      if (count === 0) return null;
      out.set(sx / count, sy / count, sz / count);
      return out;
    }

    const slot = this.activeCharacter;
    if (!slot || !slot.visible) return null;
    const h = (slot.model.modelHeight || 1.65) * slot.scale;
    const hipBone = slot.hitBones.hipCenterBone;
    if (hipBone) {
      hipBone.getWorldPosition(_pelvisWorld);
      out.set(_pelvisWorld.x, _pelvisWorld.y + h * 0.04, _pelvisWorld.z);
    } else {
      out.set(slot.posX, slot.posY + h * 0.56, slot.posZ);
    }
    return out;
  }

  private snapshotCurrentCameraParams() {
    const active = this.activeCharacter;
    const h = (active?.model.modelHeight || 1.65) * (active?.scale || 1);
    const cx = active?.posX || 0;
    const cy = active?.posY || 0;
    const cz = active?.posZ || 0;
    const charRotY = active?.rotationY || 0;

    const tgt = this.controls.target;
    const relX = this.camera.position.x - tgt.x;
    const relY = this.camera.position.y - tgt.y;
    const relZ = this.camera.position.z - tgt.z;
    const rawDist = Math.max(0.16, Math.hypot(relX, relY, relZ));
    const normDist = THREE.MathUtils.clamp(rawDist / Math.max(0.45, h / 1.65), 0.16, 7.0);

    let yawDeg = ((Math.atan2(relX, relZ) - charRotY) * 180) / Math.PI;
    while (yawDeg > 180) yawDeg -= 360;
    while (yawDeg < -180) yawDeg += 360;
    const horiz = Math.max(1e-4, Math.hypot(relX, relZ));
    const pitchDeg = THREE.MathUtils.clamp((Math.atan2(relY, horiz) * 180) / Math.PI, -88, 88);
    const targetYFrac = THREE.MathUtils.clamp((tgt.y - cy) / Math.max(0.4, h), -0.2, 1.3);

    const dxT = tgt.x - cx;
    const dzT = tgt.z - cz;
    const targetOffsetX = THREE.MathUtils.clamp(
      dxT * Math.cos(charRotY) - dzT * Math.sin(charRotY),
      -1.5,
      1.5
    );

    return {
      yawDeg: Math.round(yawDeg),
      pitchDeg: Math.round(pitchDeg),
      distance: +normDist.toFixed(2),
      targetYFrac: +targetYFrac.toFixed(2),
      targetOffsetX: +targetOffsetX.toFixed(2),
      fov: Math.round(this.camera.fov),
    };
  }

  captureCurrentViewAsPreset(presetId: CameraPreset): CameraPresetConfig {
    const prev = this.cameraPresetConfigs[presetId];
    const snap = this.snapshotCurrentCameraParams();
    const updated: CameraPresetConfig = {
      ...prev,
      ...snap,
    };
    this.cameraPresetConfigs[presetId] = updated;
    return updated;
  }

  captureCurrentViewAsKeyframe(
    frame: number,
    curve: CameraKeyframeCurve = 'smooth',
    presetTag?: CameraPreset
  ): CustomCameraKeyframe {
    const snap = this.snapshotCurrentCameraParams();
    return {
      id: `ckf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      frame: Math.max(0, Math.round(frame)),
      yawDeg: snap.yawDeg,
      pitchDeg: snap.pitchDeg,
      rollDeg: 0,
      distance: snap.distance,
      targetYFrac: snap.targetYFrac,
      targetOffsetX: snap.targetOffsetX,
      fov: snap.fov,
      curve,
      presetTag,
    };
  }

  previewCustomKeyframe(kf: CustomCameraKeyframe) {
    this.flushPendingCameraCommits();
    this.commitCameraSnapshot();

    const active = this.activeCharacter;
    const h = (active?.model.modelHeight || 1.65) * (active?.scale || 1);
    const cx = active?.posX || 0;
    const cy = active?.posY || 0;
    const cz = active?.posZ || 0;
    const charRotY = active?.rotationY || 0;

    if (this.cameraMode === 'vmd') {
      this.setCameraMode('free360', true);
    }

    const dist = kf.distance * (h / 1.65);
    const yawRad = (kf.yawDeg * Math.PI) / 180 + charRotY;
    const pitchRad = THREE.MathUtils.clamp((kf.pitchDeg * Math.PI) / 180, -1.53, 1.53);
    const targetY = cy + h * kf.targetYFrac;

    const cosC = Math.cos(charRotY);
    const sinC = Math.sin(charRotY);
    this.activePresetOffsetX = kf.targetOffsetX * cosC;

    _camGoalTarget.set(cx + kf.targetOffsetX * cosC, targetY, cz - kf.targetOffsetX * sinC);
    const horiz = dist * Math.cos(pitchRad);
    _camGoalPos.set(
      _camGoalTarget.x + Math.sin(yawRad) * horiz,
      Math.max(-0.42, _camGoalTarget.y + Math.sin(pitchRad) * dist),
      _camGoalTarget.z + Math.cos(yawRad) * horiz
    );
    this.setCameraFov(kf.fov, true);
    this.camTransitionActive = true;
    this.camPendingTransitionCommit = true;
  }

  focusCharacterFace(characterId?: string) {
    const slot = characterId
      ? this.characters.find((c) => c.id === characterId)
      : this.activeCharacter;
    if (!slot) return;
    this.flushPendingCameraCommits();
    this.commitCameraSnapshot();

    if (this.cameraMode === 'vmd') {
      this.setCameraMode('free360', true);
    }
    const h = (slot.model.modelHeight || 1.65) * slot.scale;
    const headY = slot.posY + h * 0.85;
    this.activePresetOffsetX = 0;
    _camGoalTarget.set(slot.posX, headY, slot.posZ);
    const sinY = Math.sin(slot.rotationY);
    const cosY = Math.cos(slot.rotationY);
    _camGoalPos.set(slot.posX + sinY * 0.72, headY + 0.04, slot.posZ + cosY * 0.72);
    this.camTransitionActive = true;
    this.camPendingTransitionCommit = true;
  }

  setCameraPreset(preset: CameraPreset) {
    this.flushPendingCameraCommits();
    this.commitCameraSnapshot();

    const cfg = this.cameraPresetConfigs[preset] || cloneDefaultCameraPresets()[preset];
    const active = this.activeCharacter;
    const h = (active?.model.modelHeight || 1.65) * (active?.scale || 1);
    const cx = active?.posX || 0;
    const cy = active?.posY || 0;
    const cz = active?.posZ || 0;
    const charRotY = active?.rotationY || 0;
    const spread =
      this.characters.length > 1 && (preset === 'front' || preset === 'back' || preset === 'top')
        ? 1 + (this.characters.length - 1) * 0.2
        : 1;
    const dist = cfg.distance * (h / 1.65) * spread;
    const targetY = cy + h * cfg.targetYFrac;

    if (this.cameraMode === 'vmd') {
      this.setCameraMode('free360', true);
    }

    const cosC = Math.cos(charRotY);
    const sinC = Math.sin(charRotY);
    this.activePresetOffsetX = cfg.targetOffsetX * cosC;

    _camGoalTarget.set(cx + cfg.targetOffsetX * cosC, targetY, cz - cfg.targetOffsetX * sinC);
    this.camera.up.set(0, 1, 0);

    const yawRad = (cfg.yawDeg * Math.PI) / 180 + charRotY;
    const pitchRad = THREE.MathUtils.clamp((cfg.pitchDeg * Math.PI) / 180, -1.53, 1.53);
    const horiz = dist * Math.cos(pitchRad);

    _camGoalPos.set(
      _camGoalTarget.x + Math.sin(yawRad) * horiz,
      Math.max(-0.42, _camGoalTarget.y + Math.sin(pitchRad) * dist),
      _camGoalTarget.z + Math.cos(yawRad) * horiz
    );

    this.setCameraFov(cfg.fov, true);
    this.camTransitionActive = true;
    this.camPendingTransitionCommit = true;
  }

  resetCameraView() {
    this.flushPendingCameraCommits();
    this.commitCameraSnapshot();

    const h = this.model?.modelHeight || 1.65;
    const spread = this.characters.length > 1 ? 1 + (this.characters.length - 1) * 0.24 : 1;
    this.camTransitionActive = false;
    this.camPendingTransitionCommit = false;
    this.activePresetOffsetX = 0;
    this.hasPrevParentTransform = false;
    this.setCameraMode('free360', true);
    this.camera.fov = 40;
    this.camera.up.set(0, 1, 0);
    this.camera.updateProjectionMatrix();
    const center = this.computeLiveStageCenter(_liveCenter);
    const tx = center?.x ?? 0;
    const ty = center?.y ?? h * 0.56;
    const tz = center?.z ?? 0;
    this.controls.target.set(tx, ty, tz);
    this.camera.position.set(tx, ty + h * 0.12, tz + h * 1.68 * spread);
    this.controls.update();
    this.commitCameraSnapshot();
  }

  capturePNG(transparentBg: boolean): string {
    const prevBg = this.scene.background;
    const prevFog = this.scene.fog;
    const prevFloor = this.floorMesh.visible;
    const prevGrid = this.gridHelper.visible;
    const prevShadows = this.characters.map((c) => c.contactShadow.visible);

    if (transparentBg) {
      this.scene.background = null;
      this.scene.fog = null;
      this.floorMesh.visible = false;
      this.gridHelper.visible = false;
      this.characters.forEach((c) => {
        c.contactShadow.visible = false;
      });
    }

    this.renderer.render(this.scene, this.camera);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');

    if (transparentBg) {
      this.scene.background = prevBg;
      this.scene.fog = prevFog;
      this.floorMesh.visible = prevFloor;
      this.gridHelper.visible = prevGrid;
      this.characters.forEach((c, idx) => {
        c.contactShadow.visible = prevShadows[idx];
      });
    }
    return dataUrl;
  }

  start60FPSRecording(
    quality: VideoExportQuality,
    onComplete: (blob: Blob, ext: string) => void,
    onError: (msg: string) => void
  ): () => void {
    const canvas = this.renderer.domElement;
    if (typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      onError('Video MediaRecorder capture is not supported in this browser.');
      return () => {};
    }

    const origWidth = this.container.clientWidth || window.innerWidth;
    const origHeight = this.container.clientHeight || window.innerHeight;
    const nativeDpr = window.devicePixelRatio || 1;

    let rawW = origWidth;
    let rawH = origHeight;
    let maxEdge = 1280;
    let maxPixels = 1280 * 720;
    let targetFps = 60;
    let bitrate = 3_800_000;

    if (quality === 'mobile_720p_60') {
      const scale = Math.min(nativeDpr, 1.5);
      rawW = origWidth * scale;
      rawH = origHeight * scale;
      maxEdge = 1280;
      maxPixels = 1280 * 720;
      targetFps = 60;
      bitrate = 3_800_000;
    } else if (quality === 'lite_30') {
      rawW = origWidth;
      rawH = origHeight;
      maxEdge = 960;
      maxPixels = 960 * 540;
      targetFps = 30;
      bitrate = 2_400_000;
    } else {
      // Crisp 1080p60 Native mode: cap at true 1080p pixel budget so mobile encoders never choke on 1440p/4K buffers
      const scale = this.isMobileDevice ? Math.min(nativeDpr, 1.75) : Math.min(nativeDpr, 1.5);
      rawW = origWidth * scale;
      rawH = origHeight * scale;
      maxEdge = 1920;
      maxPixels = 1920 * 1080;
      targetFps = 60;
      bitrate = 6_200_000;
    }

    const edgeRatio = Math.max(rawW, rawH) > maxEdge ? maxEdge / Math.max(rawW, rawH) : 1;
    const pixelCount = rawW * edgeRatio * (rawH * edgeRatio);
    const pixelRatioCap = pixelCount > maxPixels ? Math.sqrt(maxPixels / Math.max(1, pixelCount)) : 1;
    const totalScale = edgeRatio * pixelRatioCap;

    // Hardware H.264 / MTK encoders require even (mod 2 === 0) dimensions for fast path
    const recW = Math.max(320, Math.round(rawW * totalScale) & ~1);
    const recH = Math.max(320, Math.round(rawH * totalScale) & ~1);

    this.isExportRecording = true;
    this.recordingTargetFps = targetFps;
    this.recordingFrameSkip = false;
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(recW, recH, false);

    const canRequestFrame =
      typeof window !== 'undefined' &&
      'CanvasCaptureMediaStreamTrack' in window &&
      typeof (
        window as unknown as {
          CanvasCaptureMediaStreamTrack?: { prototype?: { requestFrame?: unknown } };
        }
      ).CanvasCaptureMediaStreamTrack?.prototype?.requestFrame === 'function';

    // captureStream(0) + explicit requestFrame() post-render prevents 60Hz timer drift that locks Android MediaRecorder to 30fps
    const canvasStream = canRequestFrame ? canvas.captureStream(0) : canvas.captureStream(targetFps);
    const videoTrack = canvasStream.getVideoTracks()[0] as
      | (MediaStreamTrack & { requestFrame?: () => void })
      | undefined;
    this.activeRecordTrack = canRequestFrame && videoTrack ? videoTrack : null;

    const audioTracks = audioSyncManager.getRecordingAudioTracks();
    const combinedStream = new MediaStream([
      ...canvasStream.getVideoTracks(),
      ...audioTracks,
    ]);

    // Strictly prefer hardware-accelerated H.264 / VP8 over CPU-heavy VP9 on mobile GPUs
    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=h264,opus',
      'video/webm;codecs=h264',
      'video/webm;codecs=vp8,opus',
      'video/webm;codecs=vp8',
      'video/webm',
    ];

    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';

    const restoreRenderer = () => {
      this.isExportRecording = false;
      this.activeRecordTrack = null;
      canvasStream.getTracks().forEach((t) => t.stop());
      if (!this.disposed) {
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        this.renderer.setPixelRatio(this.computeTargetPixelRatio());
        this.renderer.setSize(w, h);
      }
    };

    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(combinedStream, {
        ...(mimeType ? { mimeType } : {}),
        videoBitsPerSecond: bitrate,
        ...(audioTracks.length > 0 ? { audioBitsPerSecond: 128_000 } : {}),
      });
    } catch {
      restoreRenderer();
      onError('Could not initialize video encoder on this device.');
      return () => {};
    }

    const chunks: Blob[] = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };
    recorder.onstop = () => {
      restoreRenderer();
      const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
      onComplete(blob, ext);
    };

    // Larger 2s muxer timeslice avoids frequent blob/chunk GC spikes mid-recording
    recorder.start(2000);
    this.activeRecordTrack?.requestFrame?.();

    return () => {
      if (recorder.state !== 'inactive') {
        recorder.stop();
      }
    };
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;

      const now = performance.now();
      if (
        this.performanceMode === 'native_max' &&
        this.maxDprFpsLock > 0 &&
        !this.isExportRecording
      ) {
        const targetIntervalMs = 1000 / this.maxDprFpsLock;
        const elapsedSinceRender = now - this.lastRenderTickMs;
        if (this.lastRenderTickMs > 0 && elapsedSinceRender < targetIntervalMs - 1.5) {
          this.frameId = requestAnimationFrame(tick);
          return;
        }
      }
      this.lastRenderTickMs = now;

      const rawDt = Math.min((now - this.lastTickMs) / 1000, 0.05);
      this.lastTickMs = now;
      const dt = rawDt * this.playbackSpeed;

      // Measure real FPS & drive Helio G96 60FPS adaptive pixel ratio without lowering any feature
      this.fpsFrameCount++;
      const fpsElapsed = now - this.fpsWindowStart;
      if (fpsElapsed >= 500) {
        const measuredFps = Math.round((this.fpsFrameCount * 1000) / fpsElapsed);
        this.lastMeasuredFps = measuredFps;
        this.callbacks.onFpsUpdate?.(measuredFps);

        if (this.performanceMode === 'helio_60fps' && !this.isSoftwareGl && !this.isExportRecording) {
          const avgFrameMs = fpsElapsed / Math.max(1, this.fpsFrameCount);
          const nativeDpr = window.devicePixelRatio || 1;
          const rw = this.container.clientWidth || window.innerWidth;
          const rh = this.container.clientHeight || window.innerHeight;
          const isPortrait = rh > rw;
          const minFloor = this.isMobileDevice ? (isPortrait ? 0.94 : 1.00) : isPortrait ? 1.00 : 1.05;
          const maxCap = this.isMobileDevice
            ? Math.min(nativeDpr, isPortrait ? 1.30 : 1.55)
            : Math.min(nativeDpr, 1.85);
          let nextScale = this.dynamicDprScale;
          if (avgFrameMs > 17.6 && this.dynamicDprScale > minFloor) {
            nextScale = Math.max(minFloor, +(this.dynamicDprScale - 0.08).toFixed(2));
          } else if (avgFrameMs < 13.5 && this.dynamicDprScale < maxCap) {
            nextScale = Math.min(maxCap, +(this.dynamicDprScale + 0.06).toFixed(2));
          }
          if (Math.abs(nextScale - this.dynamicDprScale) >= 0.04) {
            this.dynamicDprScale = nextScale;
            const targetDpr = this.computeTargetPixelRatio();
            this.renderer.setPixelRatio(targetDpr);
            this.syncComposerSize(rw, rh, targetDpr);
          }
        }

        this.callbacks.onStatsUpdate?.(this.getRenderStats());
        this.fpsFrameCount = 0;
        this.fpsWindowStart = now;
      }

      const hasCustomCamActive =
        !this.useVMDCamera &&
        this.cameraMode === 'free360' &&
        this.customCameraEnabled &&
        this.customCameraPlaying &&
        this.customCameraKeyframes.length > 0;

      const activeAudioTrack = audioSyncManager.getActiveTrack();
      const hasExternalAudio = Boolean(activeAudioTrack && !activeAudioTrack.isProcedural);

      if (this.isPlaying && (this.activeVMD || hasCustomCamActive || hasExternalAudio)) {
        const dur = this.getEffectiveTimelineDuration(hasCustomCamActive);
        const nextTime = this.currentTime + dt;
        if (this.loopPlayback) {
          this.currentTime = nextTime % dur;
        } else if (nextTime >= dur) {
          this.currentTime = dur;
          this.isPlaying = false;
        } else {
          this.currentTime = nextTime;
        }
      }

      const nowSec = now / 1000;
      const swayK = 145;
      const swayC = 17;
      if (this.holdGesture.holdActive) {
        const driveDecay = Math.exp(-9 * rawDt);
        this.holdGesture.driveX *= driveDecay;
        this.holdGesture.driveY *= driveDecay;
        this.holdGesture.driveZ *= driveDecay;
        this.holdGesture.yawDrive *= driveDecay;
      }

      // Update Camera & Free Look Orbit Dynamics first so jiggle engine reads current frame look velocity
      if (this.useVMDCamera && this.activeVMD && this.activeVMD.hasCamera) {
        evaluateVMDCameraAtTime(this.activeVMD, this.currentTime, this.camera, _camTarget);
      } else if (hasCustomCamActive) {
        const active = this.activeCharacter;
        const center = this.computeLiveStageCenter(_liveCenter);
        const cx = this.autoCenterMode !== 'off' && center ? center.x : active?.posX || 0;
        const cy = active?.posY || 0;
        const cz = this.autoCenterMode !== 'off' && center ? center.z : active?.posZ || 0;
        evaluateCustomCameraTrack(
          this.customCameraKeyframes,
          this.currentTime,
          cx,
          cy,
          cz,
          active?.rotationY || 0,
          active?.model.modelHeight || 1.65,
          active?.scale || 1.0,
          this.camera,
          _customCamTarget,
          _customCamPos,
          _customRollAxis,
          _customRollQuat
        );
        this.controls.target.copy(_customCamTarget);
      } else {
        this.camera.up.set(0, 1, 0);
        if (this.camTransitionActive) {
          const dampAlpha = 1 - Math.exp(-9 * rawDt);
          this.controls.target.lerp(_camGoalTarget, dampAlpha);
          this.camera.position.lerp(_camGoalPos, dampAlpha);
          if (
            this.camera.position.distanceToSquared(_camGoalPos) < 0.0004 &&
            this.controls.target.distanceToSquared(_camGoalTarget) < 0.0004
          ) {
            this.camera.position.copy(_camGoalPos);
            this.controls.target.copy(_camGoalTarget);
            this.camTransitionActive = false;
            if (this.camPendingTransitionCommit) {
              this.camPendingTransitionCommit = false;
              this.commitCameraSnapshot();
            }
          }
        }
        this.controls.update();

        // Track horizontal camera orbit velocity around target for free look swipe jiggle
        const camTarget = this.controls.target;
        const camRelX = this.camera.position.x - camTarget.x;
        const camRelZ = this.camera.position.z - camTarget.z;
        const currentCamAzimuth = Math.atan2(camRelX, camRelZ);

        if (!this.camAzimuthInitialized || this.camTransitionActive) {
          this.prevCamAzimuth = currentCamAzimuth;
          this.camAzimuthInitialized = true;
          this.smoothOrbitYawVel = 0;
        }

        let dAzimuth = currentCamAzimuth - this.prevCamAzimuth;
        while (dAzimuth > Math.PI) dAzimuth -= Math.PI * 2;
        while (dAzimuth < -Math.PI) dAzimuth += Math.PI * 2;

        if (Math.abs(dAzimuth) > 0.45) {
          this.prevCamAzimuth = currentCamAzimuth;
          this.smoothOrbitYawVel = 0;
          dAzimuth = 0;
        }

        const rawOrbitYawVel = rawDt > 0.001 ? dAzimuth / rawDt : 0;
        const orbitAlpha = 1 - Math.exp(-22 * rawDt);
        this.smoothOrbitYawVel += (rawOrbitYawVel - this.smoothOrbitYawVel) * orbitAlpha;
        this.prevCamAzimuth = currentCamAzimuth;
      }

      // Swiping left and right in free look triggers inertial jiggle on all soft-body parts
      const isFreeLookSwipe =
        !this.useVMDCamera &&
        this.cameraMode === 'free360' &&
        Math.abs(this.smoothOrbitYawVel) > 0.035;

      if (isFreeLookSwipe) {
        this.swipeDriveActive = true;
        this.camera.getWorldDirection(_camLookDir);
        _camRightVec.crossVectors(_camLookDir, this.camera.up).normalize();

        const swipeMult =
          this.physicsEngineMode === 'softbody_50'
            ? THREE.MathUtils.clamp(this.secondPhysics.cameraSwipeInertia, 0, 2.5)
            : 1.0;

        // Tangential acceleration opposite to orbit direction
        _camSwipeAccel.copy(_camRightVec).multiplyScalar(-this.smoothOrbitYawVel * 8.2 * swipeMult);
        const swipeYaw = -this.smoothOrbitYawVel * 5.4 * swipeMult;

        for (const slot of this.characters) {
          if (!this.holdGesture.holdActive) {
            if (this.physicsEngineMode === 'softbody_50') {
              slot.secondJiggleEngine.setExternalHoldDrive(
                swipeMult > 0.01,
                'all',
                _camSwipeAccel.x,
                _camSwipeAccel.y,
                _camSwipeAccel.z,
                swipeYaw
              );
            } else {
              slot.jiggleEngine.setExternalHoldDrive(
                true,
                'all',
                _camSwipeAccel.x,
                _camSwipeAccel.y,
                _camSwipeAccel.z,
                swipeYaw
              );
            }
            slot.holdTargetYaw = THREE.MathUtils.clamp(-this.smoothOrbitYawVel * 0.065, -0.22, 0.22);
          }
        }
      } else if (this.swipeDriveActive) {
        this.swipeDriveActive = false;
        for (const slot of this.characters) {
          if (!this.holdGesture.holdActive) {
            slot.jiggleEngine.setExternalHoldDrive(false, 'all', 0, 0, 0, 0);
            slot.secondJiggleEngine.setExternalHoldDrive(false, 'all', 0, 0, 0, 0);
            slot.holdTargetYaw = 0;
          }
        }
      }

      // Sync camera world matrix inverse once per frame so GPU shaders skip per-fragment viewMatrix math
      this.camera.updateMatrixWorld();
      this.camera.matrixWorldInverse.copy(this.camera.matrixWorld).invert();

      const hasFootIK = Boolean(this.activeVMD?.hasFootIKMotion);

      for (let cIdx = 0; cIdx < this.characters.length; cIdx++) {
        const slot = this.characters[cIdx];
        slot.uniforms.uTime.value = nowSec;
        slot.uniforms.uLightDirView.value
          .copy(slot.uniforms.uLightDir.value)
          .transformDirection(this.camera.matrixWorldInverse)
          .normalize();
        this.resetBonesToRest(slot);
        const gr = slot.gazeRig;
        for (let bi = 0; bi < gr.blinkMorphs.length; bi++) {
          const bm = gr.blinkMorphs[bi];
          bm.influences[bm.index] = 0;
        }

        // Hold-on-model left/right sway + look spring (works even when motion playback is paused)
        if (this.holdGesture.holdActive && slot.id === this.holdGesture.slotId) {
          if (this.physicsEngineMode === 'softbody_50') {
            slot.secondJiggleEngine.setExternalHoldDrive(
              true,
              this.holdGesture.zone,
              this.holdGesture.driveX,
              this.holdGesture.driveY,
              this.holdGesture.driveZ,
              this.holdGesture.yawDrive
            );
          } else {
            slot.jiggleEngine.setExternalHoldDrive(
              true,
              this.holdGesture.zone,
              this.holdGesture.driveX,
              this.holdGesture.driveY,
              this.holdGesture.driveZ,
              this.holdGesture.yawDrive
            );
          }
        }
        const axSway = swayK * (slot.holdTargetSway.x - slot.holdSwayPos.x) - swayC * slot.holdSwayVel.x;
        const aySway = swayK * (slot.holdTargetSway.y - slot.holdSwayPos.y) - swayC * slot.holdSwayVel.y;
        const azSway = swayK * (slot.holdTargetSway.z - slot.holdSwayPos.z) - swayC * slot.holdSwayVel.z;
        slot.holdSwayVel.x += axSway * rawDt;
        slot.holdSwayVel.y += aySway * rawDt;
        slot.holdSwayVel.z += azSway * rawDt;
        slot.holdSwayPos.addScaledVector(slot.holdSwayVel, rawDt);

        const ayYaw = swayK * (slot.holdTargetYaw - slot.holdYaw) - swayC * slot.holdYawVel;
        slot.holdYawVel += ayYaw * rawDt;
        slot.holdYaw += slot.holdYawVel * rawDt;

        slot.model.root.visible = slot.visible;
        slot.contactShadow.visible = slot.visible;
        if (!slot.visible) continue;

        slot.model.root.scale.setScalar(slot.scale);
        slot.model.root.position.set(
          slot.posX + slot.holdSwayPos.x,
          slot.model.baseY * slot.scale + slot.posY + slot.holdSwayPos.y,
          slot.posZ + slot.holdSwayPos.z
        );
        slot.model.root.rotation.y = slot.rotationY + slot.holdYaw;
        slot.contactShadow.scale.setScalar(slot.scale * Math.max(0.5, 1.0 - Math.max(0, slot.posY) * 0.25));
        slot.contactShadow.position.set(
          slot.posX + slot.holdSwayPos.x,
          0.008,
          slot.posZ + slot.holdSwayPos.z
        );

        if (slot.id === this.activeCharacterId && this.activeCharRing.visible) {
          this.activeCharRing.position.set(
            slot.posX + slot.holdSwayPos.x,
            0.012,
            slot.posZ + slot.holdSwayPos.z
          );
          this.activeCharRing.scale.setScalar(slot.scale);
        }

        if (slot.compiledVMD) {
          evaluateCompiledVMDAtTime(slot.compiledVMD, this.currentTime);
        }

        const cPoses = slot.compiledPoseOverrides;
        for (let pIdx = 0, pLen = cPoses.length; pIdx < pLen; pIdx++) {
          const entry = cPoses[pIdx];
          entry.bone.quaternion.multiply(entry.quat);
        }

        const cMorphs = slot.compiledMorphOverrides;
        for (let mIdx = 0, mLen = cMorphs.length; mIdx < mLen; mIdx++) {
          const entry = cMorphs[mIdx];
          entry.influences[entry.index] = entry.weight;
        }

        if (this.lipSyncEnabled && this.isPlaying && slot.lipMorphs.length > 0) {
          const energy = audioSyncManager.getAudioEnergy();
          const lipOpen = THREE.MathUtils.clamp((energy.mid * 0.85 + energy.bass * 0.45) * 1.15, 0, 0.92);
          for (let li = 0; li < slot.lipMorphs.length; li++) {
            const lm = slot.lipMorphs[li];
            if (lipOpen > lm.influences[lm.index]) {
              lm.influences[lm.index] = lipOpen;
            }
          }
        }

        // Natural irregular Auto-Blink (layered softly over VMD/manual expressions)
        let blinkVal = 0;
        if (this.autoBlink) {
          gr.blinkTimer -= rawDt;
          if (gr.blinkTimer <= 0) {
            const u = -gr.blinkTimer / gr.blinkDuration;
            if (u >= 1.0) {
              if (gr.doubleBlinkPending) {
                gr.blinkTimer = 0.065;
                gr.doubleBlinkPending = false;
              } else {
                gr.blinkTimer = 2.3 + Math.random() * 2.9;
                gr.doubleBlinkPending = Math.random() < 0.2;
              }
              blinkVal = 0;
            } else if (u < 0.34) {
              const s = u / 0.34;
              blinkVal = s * s * (3 - 2 * s);
            } else if (u < 0.48) {
              blinkVal = 1.0;
            } else {
              const s = (u - 0.48) / 0.52;
              blinkVal = 1.0 - s * s * (3 - 2 * s);
            }
          }
          gr.currentBlink = blinkVal;
          for (let bi = 0; bi < gr.blinkMorphs.length; bi++) {
            const bm = gr.blinkMorphs[bi];
            if (blinkVal > bm.influences[bm.index]) {
              bm.influences[bm.index] = blinkVal;
            }
          }
        } else {
          gr.currentBlink = 0;
        }

        const needsGazeSolve =
          this.eyeTracking ||
          Math.abs(gr.headYaw) > 1e-4 ||
          Math.abs(gr.headPitch) > 1e-4 ||
          Math.abs(gr.eyeYaw) > 1e-4 ||
          Math.abs(gr.eyePitch) > 1e-4;

        if ((slot.ikSolver && hasFootIK) || slot.compiledGrants.length > 0 || needsGazeSolve) {
          slot.model.root.updateMatrixWorld(true);
          if (slot.ikSolver && hasFootIK) {
            const ikEnables = this.activeVMD?.ikEnableFrames;
            const frameNow = (this.currentTime % Math.max(0.1, this.activeVMD?.duration || 1)) * 30;
            const iks = slot.ikSolver.iks;
            for (let k = 0; k < iks.length; k++) {
              const ik = iks[k];
              if (!ik.links || ik.links.length === 0) continue;
              let enabled = true;
              if (ikEnables) {
                const targetName = slot.ikTargetNames[k];
                const track =
                  ikEnables.get(targetName) ||
                  ikEnables.get(targetName.replace(/ＩＫ/g, 'IK')) ||
                  ikEnables.get(targetName.replace(/IK/gi, 'ＩＫ'));
                if (track && track.length > 0) {
                  enabled = track[0].enabled;
                  for (let ti = 0; ti < track.length; ti++) {
                    if (track[ti].frame <= frameNow) enabled = track[ti].enabled;
                    else break;
                  }
                }
              }
              ik.links[0].enabled = enabled;
            }
            slot.ikSolver.update();
          }

          // Camera Look-At Gaze ("Look at Me"): head + neck lead smoothly, eyes lock onto camera
          if (needsGazeSolve) {
            const aimRef = gr.headBone || gr.neckBone;
            let targetHeadYaw = 0;
            let targetHeadPitch = 0;
            let targetEyeYaw = 0;
            let targetEyePitch = 0;
            let vis = 0;

            if (this.eyeTracking && aimRef) {
              aimRef.getWorldPosition(_gazeHeadPos);
              aimRef.getWorldQuaternion(_gazeHeadQuat);
              _gazeToCam.subVectors(this.camera.position, _gazeHeadPos);
              if (_gazeToCam.lengthSq() > 1e-5) {
                _gazeToCam.normalize().applyQuaternion(_gazeHeadQuat.invert());
                vis = THREE.MathUtils.smoothstep(_gazeToCam.z, -0.18, 0.32);
                const rawYaw = Math.atan2(_gazeToCam.x, _gazeToCam.z);
                const rawPitch = -Math.asin(THREE.MathUtils.clamp(_gazeToCam.y, -1, 1));
                targetHeadYaw = THREE.MathUtils.clamp(rawYaw * 0.56 * vis, -0.38, 0.38);
                targetHeadPitch = THREE.MathUtils.clamp(rawPitch * 0.50 * vis, -0.22, 0.22);
              }
            }

            const headAlpha = 1 - Math.exp(-8.5 * rawDt);
            gr.headYaw += (targetHeadYaw - gr.headYaw) * headAlpha;
            gr.headPitch += (targetHeadPitch - gr.headPitch) * headAlpha;

            if (gr.neckBone && (Math.abs(gr.headYaw) > 1e-4 || Math.abs(gr.headPitch) > 1e-4)) {
              _gazeEuler.set(gr.headPitch * 0.30, gr.headYaw * 0.30, 0, 'YXZ');
              _gazeDeltaQ.setFromEuler(_gazeEuler);
              gr.neckBone.quaternion.multiply(_gazeDeltaQ);
            }
            if (gr.headBone && (Math.abs(gr.headYaw) > 1e-4 || Math.abs(gr.headPitch) > 1e-4)) {
              _gazeEuler.set(gr.headPitch * 0.70, gr.headYaw * 0.70, 0, 'YXZ');
              _gazeDeltaQ.setFromEuler(_gazeEuler);
              gr.headBone.quaternion.multiply(_gazeDeltaQ);
            }

            if (this.eyeTracking && aimRef) {
              (gr.neckBone || aimRef).updateMatrixWorld(true);
              aimRef.getWorldPosition(_gazeHeadPos);
              aimRef.getWorldQuaternion(_gazeHeadQuat);
              _gazeToCam.subVectors(this.camera.position, _gazeHeadPos);
              if (_gazeToCam.lengthSq() > 1e-5) {
                _gazeToCam.normalize().applyQuaternion(_gazeHeadQuat.invert());
                const eyeVis = THREE.MathUtils.smoothstep(_gazeToCam.z, -0.15, 0.28);
                const remYaw = Math.atan2(_gazeToCam.x, _gazeToCam.z);
                const remPitch = -Math.asin(THREE.MathUtils.clamp(_gazeToCam.y, -1, 1));
                targetEyeYaw = THREE.MathUtils.clamp(remYaw * eyeVis, -0.19, 0.19);
                targetEyePitch = THREE.MathUtils.clamp(remPitch * eyeVis, -0.13, 0.13);
              }
            }

            const eyeAlpha = 1 - Math.exp(-22 * rawDt);
            gr.eyeYaw += (targetEyeYaw - gr.eyeYaw) * eyeAlpha;
            gr.eyePitch += (targetEyePitch - gr.eyePitch) * eyeAlpha;

            if (
              gr.bothEyesBone &&
              !gr.leftEyeBone &&
              !gr.rightEyeBone &&
              (Math.abs(gr.eyeYaw) > 1e-4 || Math.abs(gr.eyePitch) > 1e-4)
            ) {
              _gazeEuler.set(gr.eyePitch, gr.eyeYaw, 0, 'YXZ');
              _gazeDeltaQ.setFromEuler(_gazeEuler);
              gr.bothEyesBone.quaternion.multiply(_gazeDeltaQ);
            }
          }

          this.applyGrants(slot);

          if (Math.abs(gr.eyeYaw) > 1e-4 || Math.abs(gr.eyePitch) > 1e-4) {
            _gazeEuler.set(gr.eyePitch, gr.eyeYaw, 0, 'YXZ');
            _gazeDeltaQ.setFromEuler(_gazeEuler);
            if (gr.leftEyeBone) gr.leftEyeBone.quaternion.multiply(_gazeDeltaQ);
            if (gr.rightEyeBone) gr.rightEyeBone.quaternion.multiply(_gazeDeltaQ);
          }
        }

        const updateFace = slot.model.root.userData.updateProceduralFace as
          | ((b: number, gx: number, gy: number) => void)
          | undefined;
        if (updateFace) {
          updateFace(
            gr.currentBlink,
            this.eyeTracking ? THREE.MathUtils.clamp(gr.eyeYaw / 0.19, -1, 1) : 0,
            this.eyeTracking ? THREE.MathUtils.clamp(-gr.eyePitch / 0.13, -1, 1) : 0
          );
        }

        // Single clean world matrix sync post-IK so physics engines & hitboxes read exact transforms
        slot.model.root.updateMatrixWorld(true);
        if (!this.physicsFrozen) {
          if (this.physicsEngineMode === 'softbody_50') {
            slot.secondJiggleEngine.update(rawDt, this.secondPhysics, slot.uniforms, slot.model.modelHeight);
          } else {
            slot.jiggleEngine.update(rawDt, this.zzzPhysics, slot.uniforms, slot.model.modelHeight);
          }
        }
      }

      // External Parent Camera (attach camera to follow a specific bone on active character)
      if (
        this.cameraParentBone !== 'off' &&
        !this.useVMDCamera &&
        this.cameraMode === 'free360' &&
        !hasCustomCamActive &&
        !this.camTransitionActive
      ) {
        const ac = this.activeCharacter;
        const parentBone = ac && ac.visible ? this.resolveCameraParentBone(ac, this.cameraParentBone) : null;
        if (ac && parentBone) {
          parentBone.getWorldPosition(_parentCurrPos);
          parentBone.getWorldQuaternion(_parentCurrQuat);
          const timeJumped = Math.abs(this.currentTime - this.prevParentTime) > 0.18;
          const posJumped =
            this.hasPrevParentTransform &&
            _parentCurrPos.distanceToSquared(this.prevParentPos) > 0.25;
          if (!this.hasPrevParentTransform || this.prevParentSlotId !== ac.id || timeJumped || posJumped) {
            this.prevParentPos.copy(_parentCurrPos);
            this.prevParentQuat.copy(_parentCurrQuat);
            this.prevParentSlotId = ac.id;
            this.prevParentTime = this.currentTime;
            this.hasPrevParentTransform = true;
          } else {
            if (this.cameraParentFollowRot) {
              _parentInvPrevQ.copy(this.prevParentQuat).invert();
              _parentDeltaQ.copy(_parentCurrQuat).multiply(_parentInvPrevQ);
              _parentRelVec.subVectors(this.camera.position, this.prevParentPos).applyQuaternion(_parentDeltaQ);
              this.camera.position.copy(_parentCurrPos).add(_parentRelVec);
              _parentRelVec.subVectors(this.controls.target, this.prevParentPos).applyQuaternion(_parentDeltaQ);
              this.controls.target.copy(_parentCurrPos).add(_parentRelVec);
            } else {
              _parentDeltaPos.subVectors(_parentCurrPos, this.prevParentPos);
              this.camera.position.add(_parentDeltaPos);
              this.controls.target.add(_parentDeltaPos);
            }
            this.prevParentPos.copy(_parentCurrPos);
            this.prevParentQuat.copy(_parentCurrQuat);
            this.prevParentTime = this.currentTime;
            this.camera.updateMatrixWorld();
            this.camera.matrixWorldInverse.copy(this.camera.matrixWorld).invert();
          }
        } else {
          this.hasPrevParentTransform = false;
        }
        this.hasPrevAutoCenter = false;
        this.hasPrevFollowPos = false;
      } else {
        this.hasPrevParentTransform = false;
        // Keep model(s) centered on screen cleanly (works even without Camera Motion Creator)
        if (this.autoCenterMode !== 'off' && !hasCustomCamActive) {
          const liveCenter = this.computeLiveStageCenter(_liveCenter);
          if (liveCenter) {
            if (this.useVMDCamera) {
              // Even under external VMD Camera, softly keep the model inside the center of the screen
              _camViewFwd.subVectors(liveCenter, this.camera.position);
              if (_camViewFwd.lengthSq() > 0.01) {
                this.camera.lookAt(liveCenter);
              }
            } else if (!this.camTransitionActive) {
              if (!this.hasPrevAutoCenter) {
                this.prevAutoCenter.copy(liveCenter);
                this.hasPrevAutoCenter = true;
              }
              const dX = liveCenter.x - this.prevAutoCenter.x;
              const dY = liveCenter.y - this.prevAutoCenter.y;
              const dZ = liveCenter.z - this.prevAutoCenter.z;
              if (Math.abs(dX) > 1e-4 || Math.abs(dZ) > 1e-4 || Math.abs(dY) > 1e-4) {
                this.controls.target.x += dX;
                this.controls.target.y += dY;
                this.controls.target.z += dZ;
                this.camera.position.x += dX;
                this.camera.position.y += dY;
                this.camera.position.z += dZ;
              }
              this.prevAutoCenter.copy(liveCenter);
            }
          }
        } else if (this.followActiveChar && !this.useVMDCamera && !hasCustomCamActive && this.activeCharacter) {
          const ac = this.activeCharacter;
          if (!this.hasPrevFollowPos) {
            this.prevFollowPos.set(ac.posX, ac.posY, ac.posZ);
            this.hasPrevFollowPos = true;
          } else {
            _followCharDelta.set(
              ac.posX - this.prevFollowPos.x,
              ac.posY - this.prevFollowPos.y,
              ac.posZ - this.prevFollowPos.z
            );
            if (_followCharDelta.lengthSq() > 1e-7) {
              this.controls.target.add(_followCharDelta);
              this.camera.position.add(_followCharDelta);
              this.controls.update();
            }
            this.prevFollowPos.set(ac.posX, ac.posY, ac.posZ);
          }
        }
      }

      const audioTime = Math.max(0, this.currentTime + this.audioOffsetSec);
      audioSyncManager.syncPlayback(this.isPlaying, audioTime, this.playbackSpeed, this.loopPlayback);

      if (now - this.lastHudNotifyMs > 85) {
        this.lastHudNotifyMs = now;
        const hudDur = this.getEffectiveTimelineDuration(hasCustomCamActive);
        this.callbacks.onTimeUpdate?.(this.currentTime, hudDur);
      }

      if (this.isExportRecording) {
        this.recordingFrameSkip = !this.recordingFrameSkip;
      }

      this.shadowFrameParity = !this.shadowFrameParity;
      if (this.renderer.shadowMap.enabled) {
        const isHalfRateShadow = this.performanceMode === 'helio_60fps' && this.isMobileDevice;
        const allowShadowTick = !isHalfRateShadow || this.shadowFrameParity || this.shadowDirty;
        if (allowShadowTick && (this.isPlaying || this.holdGesture.holdActive || this.swipeDriveActive || this.shadowDirty)) {
          if (!this.isExportRecording || this.recordingFrameSkip || this.shadowDirty) {
            this.renderer.shadowMap.needsUpdate = true;
            this.shadowDirty = false;
          }
        }
      }

      // Scale camera.near gently with zoom distance so depth buffer precision stays sharp when zoomed out
      const acForNear = this.activeCharacter;
      if (this.useVMDCamera && acForNear) {
        _nearRefPos.set(acForNear.posX, acForNear.posY + 0.85, acForNear.posZ);
      } else {
        _nearRefPos.copy(this.controls.target);
      }
      const camDistToFocus = this.camera.position.distanceTo(_nearRefPos);
      const desiredNear = THREE.MathUtils.clamp(0.08 + Math.max(0, camDistToFocus - 1.6) * 0.048, 0.08, 0.85);
      if (Math.abs(desiredNear - this.camera.near) > 0.015) {
        this.camera.near = desiredNear;
        this.camera.updateProjectionMatrix();
      }

      const sp = this.shadersPlus;
      const mCfg = sp.models;
      const sCfg = sp.stage;
      const mActive = (mCfg.bloomEnabled || mCfg.motionBlurEnabled) && !this.isSoftwareGl;
      const sActive = (sCfg.bloomEnabled || sCfg.motionBlurEnabled) && !this.isSoftwareGl;

      if (mActive || sActive) {
        const quad = this.ensureCompositeQuad();
        if (!this.mainPipeline) {
          this.mainPipeline = this.createLayerPipeline(sActive ? sCfg : mCfg);
        }

        if (mActive && sActive && sameLayerPostSettings(mCfg, sCfg)) {
          // Fast unified single-pass render when Models & Stage use identical Bloom/Blur parameters
          this.syncLayerPipelineSettings(this.mainPipeline, mCfg);
          this.mainPipeline.stageDepthPass.enabled = false;
          this.mainPipeline.renderPass.clear = true;
          this.mainPipeline.renderPass.clearColor = null;
          this.mainPipeline.renderPass.clearAlpha = null;
          this.mainPipeline.fxaaPass.enabled = true;
          this.camera.layers.enableAll();
          this.mainPipeline.composer.renderToScreen = true;
          this.mainPipeline.composer.render();
        } else if (mActive && sActive) {
          // Independent Models + Stage Post-Processing passes (each with its own Bloom & Motion Blur!)
          if (!this.modelsPipeline) {
            this.modelsPipeline = this.createLayerPipeline(mCfg);
          }

          // 1. Render Stage (Layer 1) with Stage's own Bloom/Blur -> blit to canvas
          this.syncLayerPipelineSettings(this.mainPipeline, sCfg);
          this.mainPipeline.stageDepthPass.enabled = false;
          this.mainPipeline.renderPass.clear = true;
          this.mainPipeline.renderPass.clearColor = null;
          this.mainPipeline.renderPass.clearAlpha = null;
          this.mainPipeline.fxaaPass.enabled = true;
          this.camera.layers.set(1);
          this.mainPipeline.composer.renderToScreen = false;
          this.mainPipeline.composer.render();

          const blitMat = quad.material as THREE.ShaderMaterial;
          blitMat.transparent = false;
          blitMat.premultipliedAlpha = false;
          blitMat.blending = THREE.NoBlending;
          blitMat.uniforms.tDiffuse.value = this.mainPipeline.composer.readBuffer.texture;
          this.renderer.setRenderTarget(null);
          this.renderer.clear();
          quad.render(this.renderer);

          // 2. Render Models (Layer 0) with Stage Depth Occlusion & Models' own Bloom/Blur
          this.syncLayerPipelineSettings(this.modelsPipeline, mCfg);
          const savedBg = this.scene.background;
          const savedFog = this.scene.fog;
          this.scene.background = null;
          this.scene.fog = null;
          this.modelsPipeline.stageDepthPass.enabled = true;
          this.modelsPipeline.renderPass.clear = false;
          this.modelsPipeline.renderPass.clearColor = null;
          this.modelsPipeline.renderPass.clearAlpha = null;
          this.modelsPipeline.fxaaPass.enabled = false;

          this.camera.layers.set(0);
          this.modelsPipeline.composer.renderToScreen = false;
          this.modelsPipeline.composer.render();

          this.scene.background = savedBg;
          this.scene.fog = savedFog;

          // 3. Premultiplied alpha composite Models over post-processed Stage
          blitMat.transparent = true;
          blitMat.premultipliedAlpha = true;
          blitMat.blending = THREE.NormalBlending;
          blitMat.uniforms.tDiffuse.value = this.modelsPipeline.composer.readBuffer.texture;
          this.renderer.setRenderTarget(null);
          quad.render(this.renderer);
          this.camera.layers.enableAll();
        } else if (mActive) {
          // Models Only: crisp native MSAA Stage + depth-occluded post-processed Models on top
          this.camera.layers.set(1);
          this.renderer.setRenderTarget(null);
          this.renderer.clear();
          this.renderer.render(this.scene, this.camera);

          this.syncLayerPipelineSettings(this.mainPipeline, mCfg);
          const savedBg = this.scene.background;
          const savedFog = this.scene.fog;
          this.scene.background = null;
          this.scene.fog = null;
          this.mainPipeline.stageDepthPass.enabled = true;
          this.mainPipeline.renderPass.clear = false;
          this.mainPipeline.renderPass.clearColor = null;
          this.mainPipeline.renderPass.clearAlpha = null;
          this.mainPipeline.fxaaPass.enabled = false;

          this.camera.layers.set(0);
          this.mainPipeline.composer.renderToScreen = false;
          this.mainPipeline.composer.render();

          this.scene.background = savedBg;
          this.scene.fog = savedFog;

          const blitMat = quad.material as THREE.ShaderMaterial;
          blitMat.transparent = true;
          blitMat.premultipliedAlpha = true;
          blitMat.blending = THREE.NormalBlending;
          blitMat.uniforms.tDiffuse.value = this.mainPipeline.composer.readBuffer.texture;
          this.renderer.setRenderTarget(null);
          quad.render(this.renderer);
          this.camera.layers.enableAll();
        } else {
          // Stage Only: post-processed Stage + crisp native MSAA Models on top
          this.syncLayerPipelineSettings(this.mainPipeline, sCfg);
          this.mainPipeline.stageDepthPass.enabled = false;
          this.mainPipeline.renderPass.clear = true;
          this.mainPipeline.renderPass.clearColor = null;
          this.mainPipeline.renderPass.clearAlpha = null;
          this.mainPipeline.fxaaPass.enabled = true;
          this.camera.layers.set(1);
          this.mainPipeline.composer.renderToScreen = false;
          this.mainPipeline.composer.render();

          const blitMat = quad.material as THREE.ShaderMaterial;
          blitMat.transparent = false;
          blitMat.premultipliedAlpha = false;
          blitMat.blending = THREE.NoBlending;
          blitMat.uniforms.tDiffuse.value = this.mainPipeline.composer.readBuffer.texture;
          this.renderer.setRenderTarget(null);
          this.renderer.clear();
          quad.render(this.renderer);

          const savedBg = this.scene.background;
          const savedFog = this.scene.fog;
          this.scene.background = null;
          this.scene.fog = null;
          this.camera.layers.set(0);
          this.renderer.autoClear = false;
          this.renderer.clearDepth();
          this.renderer.render(this.scene, this.camera);
          this.renderer.autoClear = true;
          this.scene.background = savedBg;
          this.scene.fog = savedFog;
          this.camera.layers.enableAll();
        }
      } else {
        this.camera.layers.enableAll();
        this.renderer.render(this.scene, this.camera);
      }

      if (this.isExportRecording && this.activeRecordTrack?.requestFrame) {
        if (this.recordingTargetFps >= 60 || this.recordingFrameSkip) {
          this.activeRecordTrack.requestFrame();
        }
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    this.frameId = requestAnimationFrame(tick);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private onWindowResize = () => {
    if (!this.container || this.disposed || this.isExportRecording) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const targetDpr = this.computeTargetPixelRatio();
    this.renderer.setPixelRatio(targetDpr);
    this.renderer.setSize(w, h);
    this.syncComposerSize(w, h, targetDpr);
  };

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onWindowResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestored);
    this.renderer.domElement.removeEventListener('pointerdown', this.onPointerDown);
    this.renderer.domElement.removeEventListener('pointermove', this.onPointerMove);
    this.renderer.domElement.removeEventListener('pointerup', this.onPointerUp);
    this.renderer.domElement.removeEventListener('pointercancel', this.onPointerUp);
    if (this.camOrbitCommitTimer !== null) {
      window.clearTimeout(this.camOrbitCommitTimer);
      this.camOrbitCommitTimer = null;
    }
    if (this.camFovCommitTimer !== null) {
      window.clearTimeout(this.camFovCommitTimer);
      this.camFovCommitTimer = null;
    }
    this.controls.removeEventListener('start', this.onCameraControlStart);
    this.controls.removeEventListener('end', this.onCameraControlEnd);
    this.controls.dispose();
    const allSlots = [...this.characters];
    this.characters = [];
    allSlots.forEach((slot) => this.disposeSlot(slot));
    if (this.customStage) {
      disposeStage(this.customStage, this.scene);
      this.customStage = null;
    }
    this.contactShadowTex.dispose();
    this.activeCharRing.geometry.dispose();
    (this.activeCharRing.material as THREE.Material).dispose();
    this.compositeQuad?.dispose();
    this.disposeLayerPipeline(this.mainPipeline);
    this.disposeLayerPipeline(this.modelsPipeline);
    this.mainPipeline = null;
    this.modelsPipeline = null;
    audioSyncManager.stopProceduralGroove();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
