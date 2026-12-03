import { UiHudSettings, UiThemePresetId } from '../types';

export const ORIGINAL_RGB_COLORS: readonly string[] = [
  '#ff2a6d',
  '#ff9e00',
  '#ffe135',
  '#00ffaa',
  '#18ffff',
  '#6c63ff',
  '#ff4fd8',
];

export const DEFAULT_UI_HUD_SETTINGS: UiHudSettings = {
  presetId: 'cyber_neon',
  textColor: '#f4feff',
  accentColor: '#18ffff',
  secondaryColor: '#ff4fd8',
  textGlow: 1.0,
  textShadowDepth: 1.0,
  neonStrength: 1.0,
  panelBgOpacity: 0,
  panelBgColor: '#0b0d12',
  panelBlur: 0,
  borderOpacity: 0.85,
  panelRadius: 12,
  hudScale: 1.0,
  floatingPauseOpacity: 0.95,
  neonPulseEnabled: true,
  neonPulseSpeed: 0.75,
  rgbEnabled: false,
  rgbUseCustom: false,
  rgbCustomColors: ['#18ffff', '#ff4fd8', '#ffe135'],
  rgbSpeed: 0.65,
  rgbTextEnabled: false,
  showTopStats: true,
};

export interface UiThemePresetOption {
  id: UiThemePresetId;
  label: string;
  swatch: string;
  patch: Partial<UiHudSettings>;
}

export const UI_THEME_PRESETS: readonly UiThemePresetOption[] = [
  {
    id: 'cyber_neon',
    label: 'Cyber Neon',
    swatch: '#18ffff',
    patch: {
      ...DEFAULT_UI_HUD_SETTINGS,
      presetId: 'cyber_neon',
    },
  },
  {
    id: 'crystal_clear',
    label: '0% Clear',
    swatch: '#9dfcff',
    patch: {
      presetId: 'crystal_clear',
      textColor: '#ffffff',
      accentColor: '#18ffff',
      secondaryColor: '#ff4fd8',
      textGlow: 1.35,
      textShadowDepth: 1.25,
      neonStrength: 1.25,
      panelBgOpacity: 0,
      panelBlur: 0,
      borderOpacity: 0.8,
      neonPulseEnabled: true,
      neonPulseSpeed: 0.75,
    },
  },
  {
    id: 'obsidian_glass',
    label: 'Dark Glass',
    swatch: '#00ffaa',
    patch: {
      presetId: 'obsidian_glass',
      textColor: '#f1f5f9',
      accentColor: '#00ffaa',
      secondaryColor: '#38bdf8',
      textGlow: 0.9,
      textShadowDepth: 0.9,
      neonStrength: 1.1,
      panelBgOpacity: 0.62,
      panelBgColor: '#0b0d12',
      panelBlur: 0,
      borderOpacity: 0.75,
      panelRadius: 14,
      neonPulseEnabled: true,
      neonPulseSpeed: 0.75,
    },
  },
  {
    id: 'sakura_glow',
    label: 'Sakura Glow',
    swatch: '#ff4fd8',
    patch: {
      presetId: 'sakura_glow',
      textColor: '#fff1fa',
      accentColor: '#ff4fd8',
      secondaryColor: '#ffe135',
      textGlow: 1.5,
      textShadowDepth: 1.05,
      neonStrength: 1.45,
      panelBgOpacity: 0.34,
      panelBgColor: '#170918',
      panelBlur: 0,
      borderOpacity: 0.9,
      panelRadius: 16,
      neonPulseEnabled: true,
      neonPulseSpeed: 0.65,
    },
  },
  {
    id: 'stealth_minimal',
    label: 'Stealth',
    swatch: '#94a3b8',
    patch: {
      presetId: 'stealth_minimal',
      textColor: '#e2e8f0',
      accentColor: '#94a3b8',
      secondaryColor: '#cbd5e1',
      textGlow: 0.2,
      textShadowDepth: 1.0,
      neonStrength: 0.3,
      panelBgOpacity: 0.55,
      panelBgColor: '#090b10',
      panelBlur: 0,
      borderOpacity: 0.35,
      panelRadius: 8,
      neonPulseEnabled: false,
      rgbEnabled: false,
    },
  },
];

export const UI_TEXT_COLOR_SWATCHES: readonly { label: string; hex: string }[] = [
  { label: 'Ice', hex: '#f4feff' },
  { label: 'Pure', hex: '#ffffff' },
  { label: 'Cyan', hex: '#7df9ff' },
  { label: 'Pink', hex: '#ffb8ec' },
  { label: 'Mint', hex: '#a7ffdf' },
  { label: 'Gold', hex: '#fff099' },
  { label: 'Lilac', hex: '#e0c3ff' },
];

export const UI_ACCENT_SWATCHES: readonly { label: string; hex: string }[] = [
  { label: 'Cyan', hex: '#18ffff' },
  { label: 'Pink', hex: '#ff4fd8' },
  { label: 'Mint', hex: '#00ffaa' },
  { label: 'Amber', hex: '#ffe135' },
  { label: 'Violet', hex: '#b366ff' },
  { label: 'Crimson', hex: '#ff4d6d' },
  { label: 'White', hex: '#e2e8f0' },
];

export const UI_PANEL_BG_SWATCHES: readonly { label: string; hex: string }[] = [
  { label: 'Obsidian', hex: '#0b0d12' },
  { label: 'Pitch', hex: '#000000' },
  { label: 'Navy', hex: '#091124' },
  { label: 'Plum', hex: '#170918' },
  { label: 'Slate', hex: '#141a24' },
];

function clampNum(val: unknown, min: number, max: number, fallback: number): number {
  return typeof val === 'number' && Number.isFinite(val) ? Math.max(min, Math.min(max, val)) : fallback;
}

function sanitizeHex(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-fA-F]{6}$/.test(val.trim())) {
    return val.trim();
  }
  return fallback;
}

function parseHexToRgb(hex: string, fallback: [number, number, number]): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return fallback;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if ([r, g, b].some((n) => Number.isNaN(n))) return fallback;
  return [r, g, b];
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function samplePaletteAt(palette: readonly [number, number, number][], phase: number): [number, number, number] {
  if (palette.length === 0) return [24, 255, 255];
  if (palette.length === 1) {
    const [r, g, b] = palette[0];
    // Smooth luminous breathe when a single custom colour is chosen
    const lift = 0.5 + 0.5 * Math.sin(phase * Math.PI * 2);
    return [
      r + (255 - r) * 0.35 * lift,
      g + (255 - g) * 0.35 * lift,
      b + (255 - b) * 0.35 * lift,
    ];
  }
  const wrapped = ((phase % 1) + 1) % 1;
  const scaled = wrapped * palette.length;
  const i0 = Math.floor(scaled) % palette.length;
  const i1 = (i0 + 1) % palette.length;
  const frac = scaled - Math.floor(scaled);
  // Smoothstep easing for ultra-fluid transitions
  const t = frac * frac * (3 - 2 * frac);
  const c0 = palette[i0];
  const c1 = palette[i1];
  return [
    c0[0] + (c1[0] - c0[0]) * t,
    c0[1] + (c1[1] - c0[1]) * t,
    c0[2] + (c1[2] - c0[2]) * t,
  ];
}

export function sanitizeUiHudSettings(
  raw: Partial<UiHudSettings> | undefined,
  fallback: UiHudSettings = DEFAULT_UI_HUD_SETTINGS
): UiHudSettings {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const validPresets = new Set<UiThemePresetId>([
    'cyber_neon',
    'crystal_clear',
    'obsidian_glass',
    'sakura_glow',
    'stealth_minimal',
  ]);
  const presetId =
    typeof raw.presetId === 'string' && validPresets.has(raw.presetId as UiThemePresetId)
      ? (raw.presetId as UiThemePresetId)
      : fallback.presetId;

  const rawColors = Array.isArray(raw.rgbCustomColors)
    ? raw.rgbCustomColors
        .filter((c): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c.trim()))
        .map((c) => c.trim())
        .slice(0, 6)
    : fallback.rgbCustomColors;

  return {
    presetId,
    textColor: sanitizeHex(raw.textColor, fallback.textColor),
    accentColor: sanitizeHex(raw.accentColor, fallback.accentColor),
    secondaryColor: sanitizeHex(raw.secondaryColor, fallback.secondaryColor),
    textGlow: clampNum(raw.textGlow, 0, 2.5, fallback.textGlow),
    textShadowDepth: clampNum(raw.textShadowDepth, 0, 1.5, fallback.textShadowDepth),
    neonStrength: clampNum(raw.neonStrength, 0, 2.5, fallback.neonStrength),
    panelBgOpacity: clampNum(raw.panelBgOpacity, 0, 0.92, fallback.panelBgOpacity),
    panelBgColor: sanitizeHex(raw.panelBgColor, fallback.panelBgColor),
    panelBlur: 0,
    borderOpacity: clampNum(raw.borderOpacity, 0.1, 1.0, fallback.borderOpacity),
    panelRadius: clampNum(raw.panelRadius, 4, 22, fallback.panelRadius),
    hudScale: clampNum(raw.hudScale, 0.75, 1.25, fallback.hudScale),
    floatingPauseOpacity: clampNum(raw.floatingPauseOpacity, 0.25, 1.0, fallback.floatingPauseOpacity),
    neonPulseEnabled:
      typeof raw.neonPulseEnabled === 'boolean' ? raw.neonPulseEnabled : fallback.neonPulseEnabled,
    neonPulseSpeed: clampNum(raw.neonPulseSpeed, 0.3, 2.0, fallback.neonPulseSpeed),
    rgbEnabled: typeof raw.rgbEnabled === 'boolean' ? raw.rgbEnabled : fallback.rgbEnabled,
    rgbUseCustom: typeof raw.rgbUseCustom === 'boolean' ? raw.rgbUseCustom : fallback.rgbUseCustom,
    rgbCustomColors: rawColors.length > 0 ? rawColors : [...DEFAULT_UI_HUD_SETTINGS.rgbCustomColors],
    rgbSpeed: clampNum(raw.rgbSpeed, 0.2, 2.5, fallback.rgbSpeed),
    rgbTextEnabled: typeof raw.rgbTextEnabled === 'boolean' ? raw.rgbTextEnabled : fallback.rgbTextEnabled,
    showTopStats: typeof raw.showTopStats === 'boolean' ? raw.showTopStats : fallback.showTopStats,
  };
}

const appliedRootVars = new Map<string, string>();
let lastPulseAttr = '';
let lastRgbAttr = '';
let lastRgbModeAttr = '';
let lastRgbTextAttr = '';
let sliderDragActive = false;

function setRootVar(root: HTMLElement, name: string, value: string): void {
  if (appliedRootVars.get(name) === value) return;
  appliedRootVars.set(name, value);
  root.style.setProperty(name, value);
}

function setRootAttr(root: HTMLElement, name: string, value: string, prev: string): string {
  if (prev === value) return prev;
  root.setAttribute(name, value);
  return value;
}

export function setUiSliderDragging(dragging: boolean): void {
  sliderDragActive = dragging;
}

export function applyUiHudCssVars(s: UiHudSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const [ar, ag, ab] = parseHexToRgb(s.accentColor, [24, 255, 255]);
  const [sr, sg, sb] = parseHexToRgb(s.secondaryColor, [255, 79, 216]);
  const [pr, pg, pb] = parseHexToRgb(s.panelBgColor, [11, 13, 18]);
  const hudAlpha = Math.max(s.panelBgOpacity, 0.58);
  const pulseDuration = (3.2 / Math.max(0.25, s.neonPulseSpeed)).toFixed(2);
  const rgbDuration = (7.14 / Math.max(0.2, s.rgbSpeed)).toFixed(2);
  const isCustomRgb = s.rgbEnabled && s.rgbUseCustom;
  const isHueRgb = s.rgbEnabled && !s.rgbUseCustom;

  if (!s.rgbEnabled || !s.rgbTextEnabled) {
    setRootVar(root, '--ui-text-color', s.textColor);
  }
  if (!isCustomRgb) {
    const baseAccent = isHueRgb ? '#18ffff' : s.accentColor;
    const baseAccentRgb = isHueRgb ? '24, 255, 255' : `${ar}, ${ag}, ${ab}`;
    const baseSecondary = isHueRgb ? '#ff4fd8' : s.secondaryColor;
    const baseSecondaryRgb = isHueRgb ? '255, 79, 216' : `${sr}, ${sg}, ${sb}`;
    setRootVar(root, '--ui-accent-color', baseAccent);
    setRootVar(root, '--ui-accent-rgb', baseAccentRgb);
    setRootVar(root, '--ui-secondary-color', baseSecondary);
    setRootVar(root, '--ui-secondary-rgb', baseSecondaryRgb);
  }

  setRootVar(root, '--ui-text-glow', String(s.textGlow));
  setRootVar(root, '--ui-text-shadow', String(s.textShadowDepth));
  setRootVar(root, '--ui-neon-strong', String(s.neonStrength));
  setRootVar(root, '--ui-panel-bg', `rgba(${pr}, ${pg}, ${pb}, ${s.panelBgOpacity})`);
  setRootVar(root, '--ui-hud-bg', `rgba(${pr}, ${pg}, ${pb}, ${hudAlpha})`);
  setRootVar(root, '--ui-border-opacity', String(s.borderOpacity));
  setRootVar(root, '--ui-panel-radius', `${s.panelRadius}px`);
  setRootVar(root, '--ui-hud-scale', String(s.hudScale));
  setRootVar(root, '--ui-pulse-duration', `${pulseDuration}s`);
  setRootVar(root, '--ui-rgb-duration', `${rgbDuration}s`);

  lastPulseAttr = setRootAttr(root, 'data-neon-pulse', s.neonPulseEnabled ? 'on' : 'off', lastPulseAttr);
  lastRgbAttr = setRootAttr(root, 'data-rgb', s.rgbEnabled ? 'on' : 'off', lastRgbAttr);
  lastRgbModeAttr = setRootAttr(
    root,
    'data-rgb-mode',
    !s.rgbEnabled ? 'off' : s.rgbUseCustom ? 'custom' : 'hue',
    lastRgbModeAttr
  );
  lastRgbTextAttr = setRootAttr(
    root,
    'data-rgb-text',
    s.rgbEnabled && s.rgbTextEnabled ? 'on' : 'off',
    lastRgbTextAttr
  );
}

// JS ticker only runs for Custom RGB palettes (or Hue RGB when RGB Text is enabled);
// Default Original RGB runs 100% on GPU via CSS hue-rotate with zero JS overhead.
let rgbRafId: number | null = null;
let rgbLastTickMs = 0;
let rgbPhase = 0;
let activeRgbConfig: {
  enabled: boolean;
  useCustom: boolean;
  speed: number;
  textEnabled: boolean;
  baseTextColor: string;
  palette: [number, number, number][];
} = {
  enabled: false,
  useCustom: false,
  speed: 0.65,
  textEnabled: false,
  baseTextColor: '#f4feff',
  palette: ORIGINAL_RGB_COLORS.map((c) => parseHexToRgb(c, [24, 255, 255])),
};

export function stopUiRgbLoop(): void {
  if (rgbRafId !== null && typeof window !== 'undefined') {
    window.cancelAnimationFrame(rgbRafId);
    rgbRafId = null;
  }
}

function stepRgbFrame(nowMs: number): void {
  const needsJsLoop =
    activeRgbConfig.enabled && (activeRgbConfig.useCustom || activeRgbConfig.textEnabled);
  if (!needsJsLoop || typeof document === 'undefined') {
    rgbRafId = null;
    return;
  }

  if (rgbLastTickMs === 0) rgbLastTickMs = nowMs;
  const elapsedMs = nowMs - rgbLastTickMs;
  const minIntervalMs = activeRgbConfig.useCustom ? 95 : 115;

  // Throttle DOM var updates gently and pause during slider dragging or hidden tab
  if (!sliderDragActive && !document.hidden && elapsedMs >= minIntervalMs) {
    const dtSec = Math.min(0.25, elapsedMs / 1000);
    rgbLastTickMs = nowMs;
    rgbPhase = (rgbPhase + dtSec * 0.14 * activeRgbConfig.speed) % 1;

    const pal = activeRgbConfig.palette;
    const [r1, g1, b1] = samplePaletteAt(pal, rgbPhase);
    const root = document.documentElement;

    if (activeRgbConfig.useCustom) {
      const [r2, g2, b2] = samplePaletteAt(pal, rgbPhase + 0.35);
      const hex1 = rgbToHex(r1, g1, b1);
      const hex2 = rgbToHex(r2, g2, b2);
      setRootVar(root, '--ui-accent-color', hex1);
      setRootVar(root, '--ui-accent-rgb', `${Math.round(r1)}, ${Math.round(g1)}, ${Math.round(b1)}`);
      setRootVar(root, '--ui-secondary-color', hex2);
      setRootVar(root, '--ui-secondary-rgb', `${Math.round(r2)}, ${Math.round(g2)}, ${Math.round(b2)}`);
    }

    if (activeRgbConfig.textEnabled) {
      // Blend toward luminous pastel white so RGB text stays crisp & legible over 3D models
      const tr = Math.round(r1 * 0.52 + 255 * 0.48);
      const tg = Math.round(g1 * 0.52 + 255 * 0.48);
      const tb = Math.round(b1 * 0.52 + 255 * 0.48);
      setRootVar(root, '--ui-text-color', rgbToHex(tr, tg, tb));
    } else {
      setRootVar(root, '--ui-text-color', activeRgbConfig.baseTextColor);
    }
  }

  rgbRafId = window.requestAnimationFrame(stepRgbFrame);
}

export function syncUiThemeEffects(s: UiHudSettings): void {
  applyUiHudCssVars(s);
  if (typeof window === 'undefined') return;

  const chosenColors =
    s.rgbUseCustom && s.rgbCustomColors.length > 0 ? s.rgbCustomColors : ORIGINAL_RGB_COLORS;

  activeRgbConfig = {
    enabled: s.rgbEnabled,
    useCustom: s.rgbUseCustom,
    speed: s.rgbSpeed,
    textEnabled: s.rgbTextEnabled,
    baseTextColor: s.textColor,
    palette: chosenColors.map((hex) => parseHexToRgb(hex, [24, 255, 255])),
  };

  if (s.rgbEnabled && (s.rgbUseCustom || s.rgbTextEnabled)) {
    if (rgbRafId === null) {
      rgbLastTickMs = 0;
      rgbRafId = window.requestAnimationFrame(stepRgbFrame);
    }
  } else {
    stopUiRgbLoop();
  }
}
