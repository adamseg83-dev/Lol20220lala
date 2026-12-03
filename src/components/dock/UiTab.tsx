import React, { useCallback, useRef } from 'react';
import {
  Activity,
  Lock,
  Pause,
  Plus,
  RotateCcw,
  Sparkles,
  Unlock,
  X,
} from 'lucide-react';
import { UiHudSettings } from '../../types';
import {
  DEFAULT_UI_HUD_SETTINGS,
  ORIGINAL_RGB_COLORS,
  UI_ACCENT_SWATCHES,
  UI_PANEL_BG_SWATCHES,
  UI_TEXT_COLOR_SWATCHES,
  UI_THEME_PRESETS,
} from '../../mmd/UiTheme';
import { SliderRow } from './SliderRow';

export interface UiTabProps {
  uiSettings: UiHudSettings;
  showFreeViewHud: boolean;
  showFloatingPause: boolean;
  locked: boolean;
  onToggleLock: () => void;
  onUiSettingsChange: (next: UiHudSettings) => void;
  onResetUiSettings: () => void;
  onToggleFreeViewHud: () => void;
  onToggleFloatingPause: () => void;
  onResetFloatingPausePos: () => void;
}

export const UiTab: React.FC<UiTabProps> = React.memo((props) => {
  const {
    uiSettings,
    showFreeViewHud,
    showFloatingPause,
    locked,
    onToggleLock,
    onUiSettingsChange,
    onResetUiSettings,
    onToggleFreeViewHud,
    onToggleFloatingPause,
    onResetFloatingPausePos,
  } = props;

  const settingsRef = useRef(uiSettings);
  settingsRef.current = uiSettings;

  const updateField = useCallback(
    <K extends keyof UiHudSettings>(key: K, val: UiHudSettings[K]) => {
      onUiSettingsChange({ ...settingsRef.current, [key]: val });
    },
    [onUiSettingsChange]
  );

  const onTextGlow = useCallback((v: number) => updateField('textGlow', v), [updateField]);
  const onTextShadow = useCallback((v: number) => updateField('textShadowDepth', v), [updateField]);
  const onNeonStrength = useCallback((v: number) => updateField('neonStrength', v), [updateField]);
  const onPulseSpeed = useCallback((v: number) => updateField('neonPulseSpeed', v), [updateField]);
  const onRgbSpeed = useCallback((v: number) => updateField('rgbSpeed', v), [updateField]);
  const onBorderOpacity = useCallback((v: number) => updateField('borderOpacity', v), [updateField]);
  const onBgOpacityPct = useCallback(
    (pct: number) => updateField('panelBgOpacity', Number((pct / 100).toFixed(2))),
    [updateField]
  );
  const onPanelRadius = useCallback((v: number) => updateField('panelRadius', v), [updateField]);
  const onHudScale = useCallback((v: number) => updateField('hudScale', v), [updateField]);
  const onPauseOpacity = useCallback(
    (v: number) => updateField('floatingPauseOpacity', v),
    [updateField]
  );

  const handleUpdateCustomRgbColor = useCallback(
    (index: number, hex: string) => {
      const cur = settingsRef.current;
      const nextList = [...cur.rgbCustomColors];
      nextList[index] = hex;
      onUiSettingsChange({
        ...cur,
        rgbUseCustom: true,
        rgbCustomColors: nextList,
      });
    },
    [onUiSettingsChange]
  );

  const handleAddCustomRgbColor = useCallback(
    (hex = '#00ffaa') => {
      const cur = settingsRef.current;
      if (cur.rgbCustomColors.length >= 6) return;
      onUiSettingsChange({
        ...cur,
        rgbUseCustom: true,
        rgbCustomColors: [...cur.rgbCustomColors, hex],
      });
    },
    [onUiSettingsChange]
  );

  const handleRemoveCustomRgbColor = useCallback(
    (index: number) => {
      const cur = settingsRef.current;
      if (cur.rgbCustomColors.length <= 1) return;
      const nextList = cur.rgbCustomColors.filter((_, i) => i !== index);
      onUiSettingsChange({
        ...cur,
        rgbCustomColors: nextList,
      });
    },
    [onUiSettingsChange]
  );

  const activeRgbPreviewList =
    uiSettings.rgbUseCustom && uiSettings.rgbCustomColors.length > 0
      ? uiSettings.rgbCustomColors
      : ORIGINAL_RGB_COLORS;

  return (
    <div className="space-y-2">
      {/* UI Theme Presets Strip */}
      <div className="flex items-center gap-1 overflow-x-auto studio-hscroll bg-transparent p-1 rounded-lg border border-cyan-300/40">
        {UI_THEME_PRESETS.map((preset) => {
          const active = uiSettings.presetId === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() =>
                onUiSettingsChange({
                  ...settingsRef.current,
                  ...preset.patch,
                  presetId: preset.id,
                })
              }
              className={`shrink-0 whitespace-nowrap min-h-[26px] px-2.5 rounded border bg-transparent flex items-center gap-1.5 text-[10.5px] font-semibold ${
                active ? 'border-[#00f5ff] neon-cyan' : 'border-cyan-300/35 neon-ui hover:border-[#00f5ff]/75'
              }`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: preset.swatch }}
              />
              <span>{preset.label}</span>
            </button>
          );
        })}
      </div>

      {/* RGB Neon Cycle & Slow Smooth Glow Blink */}
      <div className="bg-transparent p-2 rounded-lg border border-[#00f5ff]/55 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5">
            <span className="text-[11px] font-bold neon-cyan">RGB &amp; Slow Glow</span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={() => updateField('rgbEnabled', !uiSettings.rgbEnabled)}
              className={`min-h-[24px] px-2.5 rounded text-[10px] font-bold border bg-transparent flex items-center gap-1 ${
                uiSettings.rgbEnabled
                  ? 'border-[#00ffaa] neon-green'
                  : 'border-cyan-300/35 neon-ui opacity-70'
              }`}
            >
              <span>RGB {uiSettings.rgbEnabled ? 'ON' : 'OFF'}</span>
            </button>
            <button
              onClick={() => updateField('neonPulseEnabled', !uiSettings.neonPulseEnabled)}
              title="Smooth zero-lag neon glow breathing"
              className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
                uiSettings.neonPulseEnabled
                  ? 'border-[#ff4fd8] neon-pink'
                  : 'border-cyan-300/35 neon-ui opacity-70'
              }`}
            >
              <Sparkles className="w-2.5 h-2.5" />
              <span>Glow {uiSettings.neonPulseEnabled ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        {/* Original RGB vs Custom RGB Selector */}
        <div className="flex flex-wrap items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            <button
              onClick={() => updateField('rgbUseCustom', false)}
              className={`min-h-[22px] px-2 rounded text-[9.5px] font-semibold border bg-transparent ${
                !uiSettings.rgbUseCustom
                  ? 'border-[#00f5ff] neon-cyan'
                  : 'border-cyan-300/30 neon-ui opacity-70'
              }`}
            >
              Original RGB
            </button>
            <button
              onClick={() => updateField('rgbUseCustom', true)}
              className={`min-h-[22px] px-2 rounded text-[9.5px] font-semibold border bg-transparent ${
                uiSettings.rgbUseCustom
                  ? 'border-[#ff4fd8] neon-pink'
                  : 'border-cyan-300/30 neon-ui opacity-70'
              }`}
            >
              Custom RGB ({uiSettings.rgbCustomColors.length})
            </button>
          </div>

          <button
            onClick={() => updateField('rgbTextEnabled', !uiSettings.rgbTextEnabled)}
            title="Also cycle main text colour in RGB mode"
            className={`min-h-[22px] px-2 rounded text-[9.5px] font-semibold border bg-transparent ${
              uiSettings.rgbTextEnabled
                ? 'border-[#ffe135] neon-amber'
                : 'border-cyan-300/30 neon-ui opacity-70'
            }`}
          >
            RGB Text {uiSettings.rgbTextEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        {/* Live Gradient Preview Strip */}
        <div
          className="h-1.5 w-full rounded-full border border-white/20"
          style={{
            background:
              activeRgbPreviewList.length > 1
                ? `linear-gradient(90deg, ${activeRgbPreviewList.join(', ')})`
                : activeRgbPreviewList[0],
          }}
        />

        {/* Custom RGB Palette Pickers */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-1 text-[10px]">
            <span className="neon-ui/85">
              {uiSettings.rgbUseCustom
                ? 'Pilih warna RGB anda (tap warna untuk ubah):'
                : 'Menggunakan Original RGB (tap Custom atau pilih warna di bawah):'}
            </span>
            {uiSettings.rgbCustomColors.length < 6 && (
              <button
                onClick={() => handleAddCustomRgbColor('#00ffaa')}
                className="shrink-0 min-h-[20px] px-1.5 rounded border border-[#00f5ff]/75 neon-cyan bg-transparent text-[9.5px] font-semibold flex items-center gap-0.5"
              >
                <Plus className="w-2.5 h-2.5" /> Add
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {uiSettings.rgbCustomColors.map((hex, idx) => (
              <div
                key={`rgb-slot-${idx}`}
                className={`flex items-center gap-1 px-1 py-0.5 rounded border bg-transparent ${
                  uiSettings.rgbUseCustom ? 'border-[#ff4fd8]/70' : 'border-cyan-300/30 opacity-80'
                }`}
              >
                <input
                  type="color"
                  value={hex}
                  onChange={(e) => handleUpdateCustomRgbColor(idx, e.target.value)}
                  aria-label={`RGB colour ${idx + 1}`}
                  className="w-6 h-5 p-0 rounded border-0 bg-transparent cursor-pointer"
                />
                <span className="font-mono-tabular text-[9px] neon-ui uppercase">{hex}</span>
                {uiSettings.rgbCustomColors.length > 1 && (
                  <button
                    onClick={() => handleRemoveCustomRgbColor(idx)}
                    aria-label={`Remove RGB colour ${idx + 1}`}
                    className="p-0.5 neon-pink hover:opacity-80"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {uiSettings.rgbCustomColors.length < 6 && (
            <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
              <span className="text-[9px] neon-ui/70 shrink-0">Quick add:</span>
              {UI_ACCENT_SWATCHES.map((sw) => (
                <button
                  key={`qrgb-${sw.hex}`}
                  onClick={() => handleAddCustomRgbColor(sw.hex)}
                  className="shrink-0 min-h-[20px] px-1.5 rounded border border-cyan-300/30 bg-transparent flex items-center gap-1 text-[9px] neon-ui"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <span>{sw.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className={`flex flex-col gap-1.5 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
          <SliderRow
            label="RGB Cycle Speed"
            value={uiSettings.rgbSpeed}
            defaultValue={DEFAULT_UI_HUD_SETTINGS.rgbSpeed}
            min={0.2}
            max={2.5}
            step={0.05}
            unit="x"
            locked={locked}
            onChange={onRgbSpeed}
          />
          <SliderRow
            label="Glow Blink Speed"
            value={uiSettings.neonPulseSpeed}
            defaultValue={DEFAULT_UI_HUD_SETTINGS.neonPulseSpeed}
            min={0.3}
            max={2.0}
            step={0.05}
            unit="x"
            rose
            locked={locked}
            onChange={onPulseSpeed}
          />
        </div>
      </div>

      {/* Text & Neon Colour Changer */}
      <div className="bg-transparent p-2 rounded-lg border border-cyan-300/45 space-y-2">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[11px] font-bold neon-cyan">Text &amp; Static Neon Colours</span>
          <div className="flex items-center gap-1 shrink-0">
            <button
              onClick={onToggleLock}
              className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
                locked ? 'border-[#00f5ff]/80 neon-cyan' : 'border-[#ffe135] neon-amber'
              }`}
            >
              {locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
              <span>{locked ? 'Locked' : 'Unlocked'}</span>
            </button>
            <button
              onClick={onResetUiSettings}
              title="Reset all UI & HUD customisations to default"
              className="min-h-[24px] px-1.5 rounded bg-transparent border border-[#ff4fd8]/75 text-[10px] font-semibold neon-pink flex items-center gap-1"
            >
              <RotateCcw className="w-2.5 h-2.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Text Colour */}
        <div className="space-y-1">
          <div className="flex items-center justify-between gap-2 text-[10.5px]">
            <span className="neon-ui font-semibold">Text Colour</span>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <span className="font-mono-tabular text-[10px] neon-cyan uppercase">
                {uiSettings.textColor}
              </span>
              <input
                type="color"
                value={uiSettings.textColor}
                onChange={(e) => updateField('textColor', e.target.value)}
                aria-label="Pick UI text colour"
                className="w-6 h-5 p-0 rounded border border-cyan-300/50 bg-transparent cursor-pointer"
              />
            </label>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
            {UI_TEXT_COLOR_SWATCHES.map((sw) => {
              const active = uiSettings.textColor.toLowerCase() === sw.hex.toLowerCase();
              return (
                <button
                  key={sw.hex}
                  onClick={() => updateField('textColor', sw.hex)}
                  className={`shrink-0 min-h-[22px] px-2 rounded border bg-transparent flex items-center gap-1 text-[9.5px] font-semibold ${
                    active ? 'border-[#00f5ff] neon-cyan' : 'border-cyan-300/30 neon-ui'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <span>{sw.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary Neon Colour */}
        <div className="space-y-1 pt-1 border-t border-cyan-300/25">
          <div className="flex items-center justify-between gap-2 text-[10.5px]">
            <span className="neon-ui font-semibold">Primary Neon Colour</span>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <span className="font-mono-tabular text-[10px] neon-cyan uppercase">
                {uiSettings.accentColor}
              </span>
              <input
                type="color"
                value={uiSettings.accentColor}
                onChange={(e) => updateField('accentColor', e.target.value)}
                aria-label="Pick primary neon colour"
                className="w-6 h-5 p-0 rounded border border-cyan-300/50 bg-transparent cursor-pointer"
              />
            </label>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
            {UI_ACCENT_SWATCHES.map((sw) => {
              const active = uiSettings.accentColor.toLowerCase() === sw.hex.toLowerCase();
              return (
                <button
                  key={`pri-${sw.hex}`}
                  onClick={() => updateField('accentColor', sw.hex)}
                  className={`shrink-0 min-h-[22px] px-2 rounded border bg-transparent flex items-center gap-1 text-[9.5px] font-semibold ${
                    active ? 'border-[#00f5ff] neon-cyan' : 'border-cyan-300/30 neon-ui'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <span>{sw.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Secondary Neon Colour */}
        <div className="space-y-1 pt-1 border-t border-cyan-300/25">
          <div className="flex items-center justify-between gap-2 text-[10.5px]">
            <span className="neon-ui font-semibold">Secondary Neon Colour</span>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <span className="font-mono-tabular text-[10px] neon-pink uppercase">
                {uiSettings.secondaryColor}
              </span>
              <input
                type="color"
                value={uiSettings.secondaryColor}
                onChange={(e) => updateField('secondaryColor', e.target.value)}
                aria-label="Pick secondary neon colour"
                className="w-6 h-5 p-0 rounded border border-cyan-300/50 bg-transparent cursor-pointer"
              />
            </label>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
            {UI_ACCENT_SWATCHES.map((sw) => {
              const active = uiSettings.secondaryColor.toLowerCase() === sw.hex.toLowerCase();
              return (
                <button
                  key={`sec-${sw.hex}`}
                  onClick={() => updateField('secondaryColor', sw.hex)}
                  className={`shrink-0 min-h-[22px] px-2 rounded border bg-transparent flex items-center gap-1 text-[9.5px] font-semibold ${
                    active ? 'border-[#ff4fd8] neon-pink' : 'border-cyan-300/30 neon-ui'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <span>{sw.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Glow, Neon Strong & Background Surface Sliders */}
      <div
        className={`bg-transparent p-2 rounded-lg border ${
          locked ? 'border-cyan-300/45' : 'border-[#ffe135]'
        } space-y-2`}
      >
        <div className="text-[11px] font-bold neon-pink">Glow, Neon Strong &amp; Backdrop</div>

        <div className={`flex flex-col gap-1.5 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
          <SliderRow
            label="Text Glow"
            value={uiSettings.textGlow}
            defaultValue={DEFAULT_UI_HUD_SETTINGS.textGlow}
            min={0}
            max={2.5}
            step={0.05}
            unit="x"
            locked={locked}
            onChange={onTextGlow}
          />
          <SliderRow
            label="Overall Neon Strong"
            value={uiSettings.neonStrength}
            defaultValue={DEFAULT_UI_HUD_SETTINGS.neonStrength}
            min={0}
            max={2.5}
            step={0.05}
            unit="x"
            rose
            locked={locked}
            onChange={onNeonStrength}
          />
          <SliderRow
            label="Text Readability Shadow"
            value={uiSettings.textShadowDepth}
            defaultValue={DEFAULT_UI_HUD_SETTINGS.textShadowDepth}
            min={0}
            max={1.5}
            step={0.05}
            unit="x"
            locked={locked}
            onChange={onTextShadow}
          />
          <SliderRow
            label="Background Opacity"
            value={Math.round(uiSettings.panelBgOpacity * 100)}
            defaultValue={Math.round(DEFAULT_UI_HUD_SETTINGS.panelBgOpacity * 100)}
            min={0}
            max={92}
            step={2}
            unit="%"
            locked={locked}
            onChange={onBgOpacityPct}
          />
          <SliderRow
            label="Border Opacity"
            value={uiSettings.borderOpacity}
            defaultValue={DEFAULT_UI_HUD_SETTINGS.borderOpacity}
            min={0.1}
            max={1.0}
            step={0.05}
            locked={locked}
            onChange={onBorderOpacity}
          />
          <SliderRow
            label="Panel Corner Radius"
            value={uiSettings.panelRadius}
            defaultValue={DEFAULT_UI_HUD_SETTINGS.panelRadius}
            min={4}
            max={22}
            step={1}
            unit="px"
            locked={locked}
            onChange={onPanelRadius}
          />
        </div>

        {/* Panel BG Tint */}
        <div className="space-y-1 pt-1 border-t border-cyan-300/25">
          <div className="flex items-center justify-between gap-2 text-[10.5px]">
            <span className="neon-ui font-semibold">Backdrop Tint</span>
            <label className="flex items-center gap-1.5 cursor-pointer">
              <span className="font-mono-tabular text-[10px] neon-cyan uppercase">
                {uiSettings.panelBgColor}
              </span>
              <input
                type="color"
                value={uiSettings.panelBgColor}
                onChange={(e) => updateField('panelBgColor', e.target.value)}
                aria-label="Pick panel backdrop tint colour"
                className="w-6 h-5 p-0 rounded border border-cyan-300/50 bg-transparent cursor-pointer"
              />
            </label>
          </div>
          <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
            {UI_PANEL_BG_SWATCHES.map((sw) => {
              const active = uiSettings.panelBgColor.toLowerCase() === sw.hex.toLowerCase();
              return (
                <button
                  key={sw.hex}
                  onClick={() => updateField('panelBgColor', sw.hex)}
                  className={`shrink-0 min-h-[22px] px-2 rounded border bg-transparent flex items-center gap-1 text-[9.5px] font-semibold ${
                    active ? 'border-[#00f5ff] neon-cyan' : 'border-cyan-300/30 neon-ui'
                  }`}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full border border-white/40 shrink-0"
                    style={{ backgroundColor: sw.hex }}
                  />
                  <span>{sw.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* HUD Visibility & Floating Control Settings */}
      <div className="bg-transparent p-2 rounded-lg border border-cyan-300/45 space-y-2">
        <div className="text-[11px] font-bold neon-green">HUD Elements &amp; Scale</div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            onClick={onToggleFloatingPause}
            className={`min-h-[24px] px-2 rounded text-[9.5px] font-semibold border bg-transparent flex items-center gap-1 ${
              showFloatingPause ? 'border-[#00f5ff] neon-cyan' : 'border-cyan-300/35 neon-ui opacity-65'
            }`}
          >
            <Pause className="w-2.5 h-2.5" />
            <span>Floating Pause {showFloatingPause ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={onToggleFreeViewHud}
            className={`min-h-[24px] px-2 rounded text-[9.5px] font-semibold border bg-transparent flex items-center gap-1 ${
              showFreeViewHud ? 'border-[#00f5ff] neon-cyan' : 'border-cyan-300/35 neon-ui opacity-65'
            }`}
          >
            <Activity className="w-2.5 h-2.5" />
            <span>Poly HUD {showFreeViewHud ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={() => updateField('showTopStats', !uiSettings.showTopStats)}
            className={`min-h-[24px] px-2 rounded text-[9.5px] font-semibold border bg-transparent flex items-center gap-1 ${
              uiSettings.showTopStats ? 'border-[#00ffaa] neon-green' : 'border-cyan-300/35 neon-ui opacity-65'
            }`}
          >
            <span>Top Info {uiSettings.showTopStats ? 'ON' : 'OFF'}</span>
          </button>

          <button
            onClick={onResetFloatingPausePos}
            title="Snap moveable Floating Pause button back to bottom-right"
            className="min-h-[24px] px-2 rounded text-[9.5px] font-semibold border border-[#ff4fd8]/70 neon-pink bg-transparent flex items-center gap-1"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>Center Pause Btn</span>
          </button>
        </div>

        <div className={`flex flex-col gap-1.5 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
          <SliderRow
            label="HUD Scale"
            value={uiSettings.hudScale}
            defaultValue={DEFAULT_UI_HUD_SETTINGS.hudScale}
            min={0.75}
            max={1.25}
            step={0.05}
            unit="x"
            locked={locked}
            onChange={onHudScale}
          />
          <SliderRow
            label="Pause Button Opacity"
            value={uiSettings.floatingPauseOpacity}
            defaultValue={DEFAULT_UI_HUD_SETTINGS.floatingPauseOpacity}
            min={0.25}
            max={1.0}
            step={0.05}
            rose
            locked={locked}
            onChange={onPauseOpacity}
          />
        </div>
      </div>
    </div>
  );
});
