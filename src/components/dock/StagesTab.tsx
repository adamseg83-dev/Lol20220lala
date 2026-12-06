import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  CloudMoon,
  Eye,
  EyeOff,
  Landmark,
  Lock,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import {
  BuiltinStagePreset,
  FloorShaderMode,
  NeonLineColorPreset,
  SkyboxPreset,
  StageSettings,
} from '../../types';
import { BUILTIN_STAGE_CATALOG } from '../../mmd/StagePresets';
import { SliderRow } from './SliderRow';

export interface StagesTabProps {
  stageSettings: StageSettings;
  activeStageInfo: {
    id: string;
    name: string;
    vertexCount: number;
    triangleCount: number;
    visible: boolean;
  } | null;
  locked: boolean;
  onToggleLock: () => void;
  onSelectBuiltinStage: (preset: BuiltinStagePreset) => void;
  onClearStage: () => void;
  onStageSettingsChange: (next: StageSettings) => void;
  onUploadStageFiles: (files: FileList | File[], target?: 'model' | 'stage') => void;
}

const FLOOR_SHADER_OPTIONS: { id: FloorShaderMode; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'cyber_pulse', label: 'Cyber Pulse' },
  { id: 'mirror_gloss', label: 'Mirror Gloss' },
  { id: 'holo_grid', label: 'Holo Grid' },
  { id: 'velvet_matte', label: 'Velvet Matte' },
  { id: 'disco_wave', label: 'Disco Wave' },
];

const SKYBOX_OPTIONS: { id: SkyboxPreset; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 'tokyo_midnight', label: 'Tokyo Night' },
  { id: 'cosmic_nebula', label: 'Cosmic' },
  { id: 'cyber_horizon', label: 'Cyber Grid' },
  { id: 'sakura_twilight', label: 'Sakura Sky' },
  { id: 'aurora_borealis', label: 'Aurora' },
  { id: 'golden_sunset', label: 'Sunset' },
  { id: 'crimson_eclipse', label: 'Crimson' },
  { id: 'pastel_dream', label: 'Pastel' },
  { id: 'emerald_mist', label: 'Emerald' },
  { id: 'off', label: 'Off' },
];

const NEON_LINE_COLORS: { id: NeonLineColorPreset; label: string }[] = [
  { id: 'electric_blue', label: 'Blue' },
  { id: 'cyan', label: 'Cyan' },
  { id: 'magenta', label: 'Pink' },
  { id: 'gold', label: 'Gold' },
  { id: 'emerald', label: 'Green' },
  { id: 'rainbow', label: 'RGB' },
];

export const StagesTab: React.FC<StagesTabProps> = React.memo((props) => {
  const {
    stageSettings,
    activeStageInfo,
    locked,
    onToggleLock,
    onSelectBuiltinStage,
    onClearStage,
    onStageSettingsChange,
    onUploadStageFiles,
  } = props;

  const [searchQuery, setSearchQuery] = useState('');

  const hiddenIds = stageSettings.hiddenBuiltinStageIds ?? [];

  const visibleIdolStages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BUILTIN_STAGE_CATALOG.filter((item) => {
      if (item.category !== 'idol') return false;
      if (hiddenIds.includes(item.stageId)) return false;
      if (!q) return true;
      return item.name.toLowerCase().includes(q) || item.shortName.toLowerCase().includes(q);
    });
  }, [hiddenIds, searchQuery]);

  const allVisibleIdolStages = useMemo(
    () => BUILTIN_STAGE_CATALOG.filter((item) => item.category === 'idol' && !hiddenIds.includes(item.stageId)),
    [hiddenIds]
  );

  const handleCycleIdolStage = (dir: -1 | 1) => {
    if (allVisibleIdolStages.length === 0) return;
    const idx = allVisibleIdolStages.findIndex((s) => s.stageId === activeStageInfo?.id);
    const nextIdx =
      dir === -1
        ? idx <= 0
          ? allVisibleIdolStages.length - 1
          : idx - 1
        : idx < 0 || idx >= allVisibleIdolStages.length - 1
          ? 0
          : idx + 1;
    onSelectBuiltinStage(allVisibleIdolStages[nextIdx].preset);
  };

  const handleDeleteIdolStage = (stageId: string) => {
    const nextHidden = Array.from(new Set([...hiddenIds, stageId]));
    const isDeletingActive = activeStageInfo?.id === stageId;
    if (isDeletingActive) {
      onClearStage();
    }
    onStageSettingsChange({
      ...stageSettings,
      activeStageId: isDeletingActive ? null : stageSettings.activeStageId,
      stageName: isDeletingActive ? null : stageSettings.stageName,
      hiddenBuiltinStageIds: nextHidden,
    });
  };

  const handleRestoreDeletedStages = () => {
    onStageSettingsChange({
      ...stageSettings,
      hiddenBuiltinStageIds: [],
    });
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Top Status + Slider Safety Lock + Import Custom Stage */}
      <div className="flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg border border-[#00ffaa]/55 bg-transparent">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <Landmark className="w-3.5 h-3.5 neon-green shrink-0" />
          <span className="text-[11px] font-semibold neon-green truncate">
            {activeStageInfo ? activeStageInfo.name : 'Default Studio Floor'}
          </span>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {activeStageInfo && (
            <>
              <button
                type="button"
                onClick={() => onStageSettingsChange({ ...stageSettings, visible: !stageSettings.visible })}
                title={stageSettings.visible ? 'Hide 3D stage' : 'Show 3D stage'}
                className="min-h-[24px] px-1.5 rounded border border-[#00ffaa]/60 neon-green bg-transparent flex items-center"
              >
                {stageSettings.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 opacity-50" />}
              </button>
              <button
                type="button"
                onClick={onClearStage}
                title="Clear active stage"
                className="min-h-[24px] px-1.5 rounded border border-[#ff4fd8]/60 neon-pink bg-transparent flex items-center"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onToggleLock}
            title={locked ? 'Unlock stage sliders' : 'Lock sliders while scrolling'}
            className={`min-h-[24px] px-1.5 rounded text-[9.5px] font-semibold border bg-transparent flex items-center gap-0.5 ${
              locked ? 'border-[#00f5ff]/75 neon-cyan' : 'border-[#ffe135] neon-amber'
            }`}
          >
            {locked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
            <span>{locked ? 'Safe' : 'Edit'}</span>
          </button>
        </div>
      </div>

      {/* Quick Stage Controls + Custom .PMX/.X Stage Import */}
      <div className="grid grid-cols-4 gap-1">
        <button
          type="button"
          onClick={() => onSelectBuiltinStage('cyber_arena')}
          className={`min-h-[28px] px-1.5 rounded text-[10px] font-semibold truncate border bg-transparent ${
            activeStageInfo?.id === 'builtin_cyber_arena'
              ? 'border-[#00ffaa] neon-green'
              : 'border-cyan-300/35 neon-ui'
          }`}
        >
          Cyber Arena
        </button>
        <button
          type="button"
          onClick={() => handleCycleIdolStage(-1)}
          disabled={allVisibleIdolStages.length === 0}
          className="min-h-[28px] px-1 rounded text-[10px] font-semibold border border-cyan-300/35 neon-cyan bg-transparent flex items-center justify-center gap-0.5 disabled:opacity-40"
        >
          <ChevronLeft className="w-3 h-3" />
          <span>Prev</span>
        </button>
        <button
          type="button"
          onClick={() => handleCycleIdolStage(1)}
          disabled={allVisibleIdolStages.length === 0}
          className="min-h-[28px] px-1 rounded text-[10px] font-semibold border border-cyan-300/35 neon-cyan bg-transparent flex items-center justify-center gap-0.5 disabled:opacity-40"
        >
          <span>Next</span>
          <ChevronRight className="w-3 h-3" />
        </button>
        <button
          type="button"
          onClick={onClearStage}
          disabled={!activeStageInfo}
          className={`min-h-[28px] px-1.5 rounded text-[10px] font-semibold truncate border bg-transparent ${
            !activeStageInfo
              ? 'border-[#00ffaa]/60 neon-green opacity-65'
              : 'border-cyan-300/35 neon-ui hover:border-[#ff4fd8]'
          }`}
        >
          No Stage
        </button>
      </div>

      {/* 45 Built-in 3D Idol Stages Browser with Small Delete Button */}
      <div className="p-2 rounded-lg border border-[#ff4fd8]/50 bg-transparent space-y-1.5">
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[10px] font-semibold neon-pink uppercase tracking-wide">
            Idol Stages ({allVisibleIdolStages.length}/45)
          </span>
          <div className="flex items-center gap-1">
            {hiddenIds.length > 0 && (
              <button
                type="button"
                onClick={handleRestoreDeletedStages}
                className="px-1.5 py-0.5 rounded text-[9px] font-semibold border border-[#00f5ff]/75 neon-cyan bg-transparent flex items-center gap-0.5"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Restore ({hiddenIds.length})</span>
              </button>
            )}
            <label className="px-1.5 py-0.5 rounded text-[9px] font-semibold border border-[#00ffaa]/70 neon-green bg-transparent cursor-pointer">
              + .PMX/.X
              <input
                type="file"
                multiple
                accept=".pmx,.pmd,.x,.zip,.png,.jpg,.jpeg,.webp,.bmp,.tga"
                onChange={(e) => {
                  if (e.target.files?.length) onUploadStageFiles(e.target.files, 'stage');
                  e.target.value = '';
                }}
                className="sr-only"
              />
            </label>
          </div>
        </div>

        {/* Search Stages */}
        <div className="flex items-center gap-1.5 px-2 py-1 rounded border border-cyan-300/35 bg-transparent">
          <Search className="w-3 h-3 neon-cyan shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search 45 stages..."
            className="w-full bg-transparent text-[10.5px] neon-ui placeholder:text-cyan-200/40 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="neon-pink bg-transparent"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Stage Grid with Small Delete Button per Idol Stage */}
        <div className="grid grid-cols-2 gap-1 max-h-[188px] overflow-y-auto pr-0.5 studio-scroll">
          {visibleIdolStages.map((item) => {
            const isActive = activeStageInfo?.id === item.stageId;
            return (
              <div
                key={item.preset}
                className={`flex items-stretch rounded border bg-transparent overflow-hidden min-h-[28px] ${
                  isActive ? 'border-[#ff4fd8]' : 'border-cyan-300/35 hover:border-[#00f5ff]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectBuiltinStage(item.preset)}
                  title={item.name}
                  className={`flex-1 min-w-0 px-1.5 py-1 text-left text-[9.5px] font-semibold truncate bg-transparent ${
                    isActive ? 'neon-pink' : 'neon-ui'
                  }`}
                >
                  {item.shortName}
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteIdolStage(item.stageId);
                  }}
                  title={`Delete ${item.name}`}
                  aria-label={`Delete ${item.name}`}
                  className="px-1.5 border-l border-cyan-300/20 text-[#ff4fd8]/75 hover:text-[#ff4fd8] hover:bg-[#ff4fd8]/10 bg-transparent flex items-center justify-center shrink-0"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            );
          })}
          {visibleIdolStages.length === 0 && (
            <div className="col-span-2 text-center py-3 text-[10px] neon-ui opacity-70">
              No matching stages found.
            </div>
          )}
        </div>
      </div>

      {/* Animated Blue Neon Stage Line Particles */}
      <div className="p-2 rounded-lg border border-[#00f5ff]/55 bg-transparent space-y-1.5">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 text-[10.5px] font-semibold neon-cyan">
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Neon Line Particles</span>
          </div>
          <button
            type="button"
            onClick={() =>
              onStageSettingsChange({ ...stageSettings, neonLinesEnabled: !stageSettings.neonLinesEnabled })
            }
            className={`px-2 py-0.5 rounded text-[9.5px] font-semibold border bg-transparent ${
              stageSettings.neonLinesEnabled ? 'border-[#00f5ff] neon-cyan' : 'border-cyan-300/35 neon-ui opacity-65'
            }`}
          >
            {stageSettings.neonLinesEnabled ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="grid grid-cols-6 gap-1">
          {NEON_LINE_COLORS.map((opt) => {
            const active = stageSettings.neonLinesColor === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onStageSettingsChange({ ...stageSettings, neonLinesColor: opt.id })}
                className={`min-h-[24px] px-1 rounded text-[9px] font-semibold border bg-transparent truncate ${
                  active ? 'border-[#00f5ff] neon-cyan' : 'border-cyan-300/30 neon-ui opacity-75'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <SliderRow
          label="Particle Speed"
          value={stageSettings.neonLinesSpeed}
          defaultValue={1.2}
          min={0.2}
          max={3.5}
          step={0.1}
          unit="x"
          locked={locked}
          onChange={(v) => onStageSettingsChange({ ...stageSettings, neonLinesSpeed: v })}
        />
        <SliderRow
          label="Neon Glow"
          value={stageSettings.neonLinesGlow}
          defaultValue={1.2}
          min={0.2}
          max={2.5}
          step={0.1}
          unit="x"
          locked={locked}
          onChange={(v) => onStageSettingsChange({ ...stageSettings, neonLinesGlow: v })}
        />
      </div>

      {/* Floor Shaders & Floor Reflection */}
      <div className="p-2 rounded-lg border border-[#00ffaa]/50 bg-transparent space-y-1.5">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 text-[10.5px] font-semibold neon-green">
            <Sun className="w-3.5 h-3.5 shrink-0" />
            <span>Floor Shaders & Reflection</span>
          </div>
          <button
            type="button"
            onClick={() =>
              onStageSettingsChange({ ...stageSettings, floorReflection: !stageSettings.floorReflection })
            }
            className={`px-2 py-0.5 rounded text-[9.5px] font-semibold border bg-transparent ${
              stageSettings.floorReflection ? 'border-[#00ffaa] neon-green' : 'border-cyan-300/35 neon-ui opacity-65'
            }`}
          >
            Mirror {stageSettings.floorReflection ? 'ON' : 'OFF'}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {FLOOR_SHADER_OPTIONS.map((opt) => {
            const active = stageSettings.floorShaderMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onStageSettingsChange({ ...stageSettings, floorShaderMode: opt.id })}
                className={`min-h-[25px] px-1.5 rounded text-[9.5px] font-semibold border bg-transparent truncate ${
                  active ? 'border-[#00ffaa] neon-green' : 'border-cyan-300/35 neon-ui'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <SliderRow
          label="Floor Shader Intensity"
          value={stageSettings.floorShaderIntensity}
          defaultValue={1.0}
          min={0.1}
          max={2.5}
          step={0.05}
          unit="x"
          locked={locked}
          onChange={(v) => onStageSettingsChange({ ...stageSettings, floorShaderIntensity: v })}
        />
        <SliderRow
          label="Floor Reflection"
          value={stageSettings.floorReflectionStrength}
          defaultValue={0.55}
          min={0.0}
          max={1.5}
          step={0.05}
          unit="x"
          locked={locked}
          onChange={(v) => onStageSettingsChange({ ...stageSettings, floorReflectionStrength: v })}
        />
      </div>

      {/* 3D Skybox Customisation */}
      <div className="p-2 rounded-lg border border-[#ffe135]/50 bg-transparent space-y-1.5">
        <div className="flex items-center gap-1 text-[10.5px] font-semibold neon-amber">
          <CloudMoon className="w-3.5 h-3.5 shrink-0" />
          <span>3D Skybox Environment</span>
        </div>

        <div className="grid grid-cols-3 gap-1">
          {SKYBOX_OPTIONS.map((opt) => {
            const active = stageSettings.skyboxPreset === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onStageSettingsChange({ ...stageSettings, skyboxPreset: opt.id })}
                className={`min-h-[25px] px-1.5 rounded text-[9.5px] font-semibold border bg-transparent truncate ${
                  active ? 'border-[#ffe135] neon-amber' : 'border-cyan-300/35 neon-ui'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <SliderRow
          label="Skybox Brightness"
          value={stageSettings.skyboxBrightness}
          defaultValue={1.0}
          min={0.2}
          max={2.0}
          step={0.05}
          unit="x"
          locked={locked}
          onChange={(v) => onStageSettingsChange({ ...stageSettings, skyboxBrightness: v })}
        />
        <SliderRow
          label="Skybox Rotation"
          value={stageSettings.skyboxRotation}
          defaultValue={0}
          min={-180}
          max={180}
          step={5}
          unit="°"
          locked={locked}
          onChange={(v) => onStageSettingsChange({ ...stageSettings, skyboxRotation: v })}
        />
      </div>

      {/* Stage Size, Floor Visibility, Shadows & Placement */}
      <div className="p-2 rounded-lg border border-cyan-300/45 bg-transparent space-y-1.5">
        <div className="flex items-center justify-between gap-1">
          <span className="text-[10.5px] font-semibold neon-cyan">Stage Size & Transform</span>
          <button
            type="button"
            onClick={() =>
              onStageSettingsChange({
                ...stageSettings,
                posX: 0,
                posY: 0,
                posZ: 0,
                rotationY: 0,
                scale: 1.0,
              })
            }
            className="px-1.5 py-0.5 rounded text-[9.5px] font-semibold border border-[#00f5ff]/60 neon-cyan bg-transparent flex items-center gap-0.5"
          >
            <RotateCcw className="w-2.5 h-2.5" />
            <span>Reset</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            onClick={() =>
              onStageSettingsChange({ ...stageSettings, hideDefaultFloor: !stageSettings.hideDefaultFloor })
            }
            className={`px-2 py-0.5 rounded text-[9.5px] font-semibold border bg-transparent ${
              stageSettings.hideDefaultFloor ? 'border-[#00ffaa] neon-green' : 'border-cyan-300/35 neon-ui'
            }`}
          >
            {stageSettings.hideDefaultFloor ? 'Hide Studio Floor' : 'Show Studio Floor'}
          </button>
          <button
            type="button"
            onClick={() =>
              onStageSettingsChange({ ...stageSettings, hideDefaultGrid: !stageSettings.hideDefaultGrid })
            }
            className={`px-2 py-0.5 rounded text-[9.5px] font-semibold border bg-transparent ${
              stageSettings.hideDefaultGrid ? 'border-[#00ffaa] neon-green' : 'border-cyan-300/35 neon-ui'
            }`}
          >
            {stageSettings.hideDefaultGrid ? 'Hide Grid' : 'Show Grid'}
          </button>
          <button
            type="button"
            onClick={() =>
              onStageSettingsChange({ ...stageSettings, stageShadows: !stageSettings.stageShadows })
            }
            className={`px-2 py-0.5 rounded text-[9.5px] font-semibold border bg-transparent ${
              stageSettings.stageShadows ? 'border-[#00ffaa] neon-green' : 'border-cyan-300/35 neon-ui'
            }`}
          >
            Shadows
          </button>
        </div>

        <SliderRow
          label="Stage Size"
          value={stageSettings.scale}
          defaultValue={1.0}
          min={0.1}
          max={5.0}
          step={0.05}
          unit="x"
          locked={locked}
          onChange={(v) => onStageSettingsChange({ ...stageSettings, scale: v })}
        />
        <SliderRow
          label="Height Y"
          value={stageSettings.posY}
          defaultValue={0}
          min={-5.0}
          max={5.0}
          step={0.05}
          unit="m"
          locked={locked}
          onChange={(v) => onStageSettingsChange({ ...stageSettings, posY: v })}
        />
        <SliderRow
          label="Rotate Y"
          value={stageSettings.rotationY}
          defaultValue={0}
          min={-180}
          max={180}
          step={5}
          unit="°"
          locked={locked}
          onChange={(v) => onStageSettingsChange({ ...stageSettings, rotationY: v })}
        />
        <SliderRow
          label="Offset X"
          value={stageSettings.posX}
          defaultValue={0}
          min={-10}
          max={10}
          step={0.1}
          unit="m"
          locked={locked}
          onChange={(v) => onStageSettingsChange({ ...stageSettings, posX: v })}
        />
        <SliderRow
          label="Offset Z"
          value={stageSettings.posZ}
          defaultValue={0}
          min={-10}
          max={10}
          step={0.1}
          unit="m"
          locked={locked}
          onChange={(v) => onStageSettingsChange({ ...stageSettings, posZ: v })}
        />
      </div>
    </div>
  );
});
