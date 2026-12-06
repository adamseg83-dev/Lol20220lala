import React, { useCallback, useRef } from 'react';
import { Check, Grid, Lock, PenTool, RotateCcw, Unlock } from 'lucide-react';
import { LightPresetTint, ShaderId, ShaderParams, StageBackdrop } from '../../types';
import { DEFAULT_PER_SHADER_PARAMS, SHADER_PRESETS } from '../../mmd/ShaderLibrary';
import { SliderRow } from './SliderRow';

export interface ShadersTabProps {
  shaderId: ShaderId;
  shaderParams: ShaderParams;
  backdrop: StageBackdrop;
  showGrid: boolean;
  showAxes: boolean;
  shadowsEnabled: boolean;
  fogEnabled: boolean;
  locked: boolean;
  onToggleLock: () => void;
  onSelectShader: (id: ShaderId) => void;
  onShaderChange: (id: ShaderId, params: ShaderParams) => void;
  onResetShader: (id: ShaderId) => void;
  onBackdropChange: (b: StageBackdrop) => void;
  onToggleGrid: () => void;
  onToggleAxes: () => void;
  onToggleShadows: () => void;
  onToggleFog: () => void;
}

const LIGHT_TINTS: { id: LightPresetTint; label: string; hex: string }[] = [
  { id: 'warm', label: 'Warm', hex: '#fff5ea' },
  { id: 'daylight', label: 'Day', hex: '#ffffff' },
  { id: 'cyan', label: 'Cyan', hex: '#bdf4ff' },
  { id: 'magenta', label: 'Neon', hex: '#ffd1f2' },
  { id: 'sunset', label: 'Sunset', hex: '#ffcca8' },
];

export const ShadersTab: React.FC<ShadersTabProps> = React.memo((props) => {
  const {
    shaderId,
    shaderParams,
    showGrid,
    showAxes,
    locked,
    onToggleLock,
    onSelectShader,
    onShaderChange,
    onResetShader,
    onToggleGrid,
    onToggleAxes,
  } = props;

  const stateRef = useRef({ shaderId, shaderParams });
  stateRef.current = { shaderId, shaderParams };

  const updateField = useCallback(
    <K extends keyof ShaderParams>(key: K, val: ShaderParams[K]) => {
      const cur = stateRef.current;
      onShaderChange(cur.shaderId, { ...cur.shaderParams, [key]: val });
    },
    [onShaderChange]
  );

  const onMetallic = useCallback((v: number) => updateField('metallic', v), [updateField]);
  const onGloss = useCallback((v: number) => updateField('glossiness', v), [updateField]);
  const onSpec = useCallback((v: number) => updateField('specularIntensity', v), [updateField]);
  const onRim = useCallback((v: number) => updateField('rimIntensity', v), [updateField]);
  const onAnimeWarmth = useCallback((v: number) => updateField('animeWarmth', v), [updateField]);
  const onAnimeHairSpec = useCallback((v: number) => updateField('animeHairSpec', v), [updateField]);
  const onAnimeOutlineWidth = useCallback((v: number) => updateField('animeOutlineWidth', v), [updateField]);
  const onToggleOutline = useCallback(() => {
    const cur = stateRef.current;
    onShaderChange(cur.shaderId, {
      ...cur.shaderParams,
      animeOutlineEnabled: !cur.shaderParams.animeOutlineEnabled,
    });
  }, [onShaderChange]);
  const onSaturation = useCallback((v: number) => updateField('saturation', v), [updateField]);
  const onContrast = useCallback((v: number) => updateField('contrast', v), [updateField]);
  const onLightAzimuth = useCallback((v: number) => updateField('lightAzimuth', v), [updateField]);
  const onLightElevation = useCallback((v: number) => updateField('lightElevation', v), [updateField]);

  const def = DEFAULT_PER_SHADER_PARAMS[shaderId] ?? DEFAULT_PER_SHADER_PARAMS.simple_anime;
  const outlineOn = Boolean(shaderParams.animeOutlineEnabled);

  return (
    <div className="space-y-2">
      {/* Shader Selector (Simple Anime & Metallic) */}
      <div className="grid grid-cols-2 gap-1.5 bg-transparent p-1 rounded-lg border border-cyan-300/40">
        {SHADER_PRESETS.map((preset) => {
          const isSelected = shaderId === preset.id;
          return (
            <button
              key={preset.id}
              onClick={() => onSelectShader(preset.id)}
              title={preset.summary}
              className={`min-h-[30px] px-2.5 rounded text-left border bg-transparent flex items-center justify-between gap-1.5 ${
                isSelected
                  ? preset.id === 'simple_anime'
                    ? 'border-[#ff4fd8] neon-pink'
                    : 'border-[#ffe135] neon-amber'
                  : 'border-cyan-300/30 hover:border-[#00f5ff]/75 neon-ui'
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    preset.id === 'simple_anime' ? 'bg-[#f472b6]' : 'bg-[#facc15]'
                  }`}
                />
                <span className="text-[11px] font-semibold truncate">{preset.name}</span>
              </span>
              {isSelected && <Check className="w-3.5 h-3.5 shrink-0" />}
            </button>
          );
        })}
      </div>

      {/* Simple Anime Black Outlines Feature (ON / OFF) */}
      {shaderId === 'simple_anime' && (
        <div className="bg-transparent p-2 rounded-lg border border-[#ff4fd8]/55 space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <PenTool className="w-3.5 h-3.5 neon-pink shrink-0" />
              <div className="min-w-0">
                <div className="text-[11px] font-bold neon-pink truncate">Model Black Outlines</div>
                <div className="text-[9.5px] neon-ui/75 truncate">
                  Crisp anime ink outline on body, face &amp; outfit
                </div>
              </div>
            </div>
            <button
              onClick={onToggleOutline}
              disabled={locked}
              className={`shrink-0 min-h-[28px] px-3 rounded text-[10.5px] font-bold border bg-transparent ${
                outlineOn
                  ? 'border-[#00ffaa] neon-green'
                  : 'border-cyan-300/40 neon-ui opacity-80'
              } ${locked ? 'opacity-60 pointer-events-none' : ''}`}
            >
              {outlineOn ? 'ON' : 'OFF'}
            </button>
          </div>
          {outlineOn && (
            <div className={locked ? 'pointer-events-none opacity-75' : ''}>
              <SliderRow
                label="Outline Thickness"
                value={shaderParams.animeOutlineWidth ?? def.animeOutlineWidth}
                defaultValue={def.animeOutlineWidth}
                min={0.4}
                max={2.4}
                step={0.05}
                rose
                locked={locked}
                onChange={onAnimeOutlineWidth}
              />
            </div>
          )}
        </div>
      )}

      {/* Stage Helper Toggles (Grid & Axis) */}
      <div className="bg-transparent p-2 rounded-lg border border-cyan-300/40 flex items-center gap-1.5">
        <button
          onClick={onToggleGrid}
          className={`shrink-0 whitespace-nowrap min-h-[24px] px-2.5 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 ${
            showGrid ? 'border-[#00f5ff] neon-cyan' : 'border-cyan-300/30 neon-ui opacity-70'
          }`}
        >
          <Grid className="w-3 h-3" />
          <span>Grid</span>
        </button>
        <button
          onClick={onToggleAxes}
          className={`shrink-0 whitespace-nowrap min-h-[24px] px-2.5 rounded text-[10px] font-semibold border bg-transparent ${
            showAxes ? 'border-[#ffe135] neon-amber' : 'border-cyan-300/30 neon-ui opacity-70'
          }`}
        >
          XYZ Axis
        </button>
      </div>

      {/* Per-Shader Independent Settings */}
      <div className={`bg-transparent p-2 rounded-lg border ${locked ? 'border-cyan-300/45' : 'border-[#ffe135]'} space-y-2`}>
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 overflow-x-auto studio-hscroll">
            {LIGHT_TINTS.map((lt) => {
              const active = (shaderParams.keyLightTint || '#fff5ea').toLowerCase() === lt.hex.toLowerCase();
              const dotClass =
                lt.id === 'warm'
                  ? 'bg-[#fff5ea]'
                  : lt.id === 'daylight'
                    ? 'bg-white'
                    : lt.id === 'cyan'
                      ? 'bg-[#bdf4ff]'
                      : lt.id === 'magenta'
                        ? 'bg-[#ffd1f2]'
                        : 'bg-[#ffcca8]';
              return (
                <button
                  key={lt.id}
                  onClick={() => updateField('keyLightTint', lt.hex)}
                  className={`shrink-0 whitespace-nowrap min-h-[24px] px-2 rounded text-[9.5px] font-semibold border bg-transparent flex items-center gap-1 ${
                    active ? 'border-[#ffe135] neon-amber' : 'border-cyan-300/30 neon-ui'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full shrink-0 ${dotClass}`} />
                  <span>{lt.label}</span>
                </button>
              );
            })}
          </div>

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
              onClick={() => onResetShader(shaderId)}
              className="min-h-[24px] px-1.5 rounded bg-transparent border border-[#00f5ff]/60 hover:border-[#00f5ff] text-[10px] font-medium neon-cyan shrink-0 flex items-center"
              title="Reset current shader settings to default"
            >
              <RotateCcw className="w-2.5 h-2.5" />
            </button>
          </div>
        </div>

        <div className={`flex flex-col gap-1.5 ${locked ? 'pointer-events-none opacity-75' : ''}`}>
          {shaderId === 'metallic' && (
            <>
              <SliderRow label="Metallic" value={shaderParams.metallic} defaultValue={def.metallic} min={0} max={1.0} step={0.02} locked={locked} onChange={onMetallic} />
              <SliderRow label="Glossiness" value={shaderParams.glossiness} defaultValue={def.glossiness} min={0} max={1.0} step={0.02} locked={locked} onChange={onGloss} />
              <SliderRow label="Specular" value={shaderParams.specularIntensity} defaultValue={def.specularIntensity} min={0.2} max={2.2} step={0.05} locked={locked} onChange={onSpec} />
              <SliderRow label="Fresnel Rim" value={shaderParams.rimIntensity} defaultValue={def.rimIntensity} min={0} max={1.5} step={0.02} locked={locked} onChange={onRim} />
            </>
          )}

          {shaderId === 'simple_anime' && (
            <>
              <SliderRow label="Warm Skin" value={shaderParams.animeWarmth} defaultValue={def.animeWarmth} min={0} max={1.5} step={0.05} rose locked={locked} onChange={onAnimeWarmth} />
              <SliderRow label="Hair/Cloth Sheen" value={shaderParams.animeHairSpec} defaultValue={def.animeHairSpec} min={0} max={1.8} step={0.05} locked={locked} onChange={onAnimeHairSpec} />
              <SliderRow label="Highlight Gloss" value={shaderParams.glossiness} defaultValue={def.glossiness} min={0} max={1.0} step={0.02} locked={locked} onChange={onGloss} />
              <SliderRow label="Specular" value={shaderParams.specularIntensity} defaultValue={def.specularIntensity} min={0} max={2.0} step={0.05} locked={locked} onChange={onSpec} />
              <SliderRow label="Soft Rim" value={shaderParams.rimIntensity} defaultValue={def.rimIntensity} min={0} max={1.5} step={0.02} locked={locked} onChange={onRim} />
            </>
          )}

          <SliderRow label="Saturation" value={shaderParams.saturation} defaultValue={def.saturation} min={0.5} max={2.2} step={0.04} locked={locked} onChange={onSaturation} />
          <SliderRow label="Contrast" value={shaderParams.contrast} defaultValue={def.contrast} min={0.8} max={1.6} step={0.02} locked={locked} onChange={onContrast} />
          <SliderRow label="Light Angle" value={shaderParams.lightAzimuth} defaultValue={def.lightAzimuth} min={-180} max={180} step={5} unit="°" locked={locked} onChange={onLightAzimuth} />
          <SliderRow label="Light Height" value={shaderParams.lightElevation ?? 42} defaultValue={def.lightElevation} min={10} max={85} step={2} unit="°" locked={locked} onChange={onLightElevation} />
        </div>
      </div>
    </div>
  );
});
