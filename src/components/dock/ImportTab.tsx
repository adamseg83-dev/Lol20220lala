import React, { useState } from 'react';
import { Box, Copy, Eye, EyeOff, Landmark, Music, Plus, RotateCcw, Trash2, Users, Video } from 'lucide-react';
import {
  BuiltinMotionPreset,
  CachedAssetEntry,
  ImportedAudioTrack,
  ParsedVMD,
  SceneCharacterSummary,
  StageSettings,
} from '../../types';
import { translateMMDName } from '../../mmd/AutoTranslator';
import { SliderRow } from './SliderRow';

export interface ImportTabProps {
  cast: SceneCharacterSummary[];
  activeCharacterId: string;
  importMode: 'replace' | 'add';
  activeBuiltinModel: 'aria_idol' | 'luna_cyber' | 'custom';
  activeVMD: ParsedVMD | null;
  audioTrack: ImportedAudioTrack | null;
  audioVolume: number;
  audioOffset: number;
  lipSync: boolean;
  importStatus: string;
  cachedAssets: CachedAssetEntry[];
  onImportModeChange: (mode: 'replace' | 'add') => void;
  onUploadFiles: (files: FileList | File[], target?: 'model' | 'stage') => void;
  onSelectBuiltinModel: (v: 'aria_idol' | 'luna_cyber') => void;
  onAddBuiltinModel: (v: 'aria_idol' | 'luna_cyber') => void;
  stageSettings: StageSettings;
  activeStageInfo: { id: string; name: string; vertexCount: number; triangleCount: number; visible: boolean } | null;
  onSelectBuiltinStage: (preset: 'cyber_arena' | 'idol_concert') => void;
  onClearStage: () => void;
  onStageSettingsChange: (next: StageSettings) => void;
  onSelectBuiltinVMD: (preset: BuiltinMotionPreset) => void;
  onClearVMD: () => void;
  onSelectCharacter: (id: string) => void;
  onCloneCharacter: (id: string) => void;
  onToggleCharacterVisible: (id: string, visible: boolean) => void;
  onRemoveCharacter: (id: string) => void;
  onVolumeChange: (v: number) => void;
  onAudioOffsetChange: (sec: number) => void;
  onToggleLipSync: () => void;
  studioBeatEnabled: boolean;
  onRemoveAudio: () => void;
  onToggleStudioBeat: () => void;
  onLoadCachedAsset: (entry: CachedAssetEntry) => void;
  onDeleteCachedAsset: (id: string) => void;
}

export const ImportTab: React.FC<ImportTabProps> = React.memo((props) => {
  const {
    cast,
    activeCharacterId,
    importMode,
    activeBuiltinModel,
    activeVMD,
    audioTrack,
    audioVolume,
    audioOffset,
    lipSync,
    importStatus,
    cachedAssets,
    onImportModeChange,
    onUploadFiles,
    onSelectBuiltinModel,
    onAddBuiltinModel,
    stageSettings,
    activeStageInfo,
    onSelectBuiltinStage,
    onClearStage,
    onStageSettingsChange,
    onSelectBuiltinVMD,
    onClearVMD,
    onSelectCharacter,
    onCloneCharacter,
    onToggleCharacterVisible,
    onRemoveCharacter,
    onVolumeChange,
    onAudioOffsetChange,
    onToggleLipSync,
    studioBeatEnabled,
    onRemoveAudio,
    onToggleStudioBeat,
    onLoadCachedAsset,
    onDeleteCachedAsset,
  } = props;

  const [stageEditExpanded, setStageEditExpanded] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      {/* Load Mode Toggle + Horizontal Import Actions */}
      <div className="flex items-center justify-between gap-1.5 bg-transparent px-2 py-1.5 rounded-lg border border-[#00f5ff]/55">
        <div className="flex items-center gap-1 text-[11px] neon-cyan font-semibold">
          <Users className="w-3.5 h-3.5 shrink-0" />
          <span>Stage ({cast.length})</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onImportModeChange('replace')}
            className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border bg-transparent ${
              importMode === 'replace'
                ? 'border-[#00f5ff] neon-cyan'
                : 'border-cyan-300/35 neon-ui'
            }`}
          >
            Replace
          </button>
          <button
            onClick={() => onImportModeChange('add')}
            className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-0.5 ${
              importMode === 'add'
                ? 'border-[#ff4fd8] neon-pink'
                : 'border-cyan-300/35 neon-ui'
            }`}
          >
            <Plus className="w-2.5 h-2.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Vertical List of Import Pickers */}
      <div className="flex flex-col gap-1">
        <label className="w-full min-h-[30px] px-2.5 rounded-lg bg-transparent border border-[#00f5ff]/85 flex items-center justify-between gap-2 cursor-pointer text-[11px] font-semibold neon-cyan">
          <span className="flex items-center gap-1.5">
            <Box className="w-3.5 h-3.5 shrink-0" />
            <span>{importMode === 'add' ? 'Add Model (.pmx / .zip)' : 'Import Model (.pmx / .zip)'}</span>
          </span>
          <span className="text-[10px]">Browse</span>
          <input
            type="file"
            multiple
            accept=".pmx,.pmd,.zip,.png,.jpg,.jpeg,.webp,.bmp,.tga"
            onChange={(e) => {
              if (e.target.files?.length) onUploadFiles(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </label>

        <label className="w-full min-h-[30px] px-2.5 rounded-lg bg-transparent border border-[#00ffaa]/85 flex items-center justify-between gap-2 cursor-pointer text-[11px] font-semibold neon-green">
          <span className="flex items-center gap-1.5">
            <Landmark className="w-3.5 h-3.5 shrink-0" />
            <span>Import Stage (.pmx / .x / .zip)</span>
          </span>
          <span className="text-[10px]">Browse</span>
          <input
            type="file"
            multiple
            accept=".pmx,.pmd,.x,.zip,.png,.jpg,.jpeg,.webp,.bmp,.tga"
            onChange={(e) => {
              if (e.target.files?.length) onUploadFiles(e.target.files, 'stage');
              e.target.value = '';
            }}
            className="sr-only"
          />
        </label>

        <label className="w-full min-h-[30px] px-2.5 rounded-lg bg-transparent border border-[#ff4fd8]/85 flex items-center justify-between gap-2 cursor-pointer text-[11px] font-semibold neon-pink">
          <span className="flex items-center gap-1.5">
            <Video className="w-3.5 h-3.5 shrink-0" />
            <span>Import Motion (.vmd / .zip)</span>
          </span>
          <span className="text-[10px]">Browse</span>
          <input
            type="file"
            multiple
            accept=".vmd,.zip"
            onChange={(e) => {
              if (e.target.files?.length) onUploadFiles(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </label>

        <label className="w-full min-h-[30px] px-2.5 rounded-lg bg-transparent border border-[#ffe135]/85 flex items-center justify-between gap-2 cursor-pointer text-[11px] font-semibold neon-amber">
          <span className="flex items-center gap-1.5">
            <Music className="w-3.5 h-3.5 shrink-0" />
            <span>Import Audio (.mp3 / .wav)</span>
          </span>
          <span className="text-[10px]">Browse</span>
          <input
            type="file"
            accept=".mp3,.wav,.ogg,.m4a,.aac,.flac,.webm,.opus"
            onChange={(e) => {
              if (e.target.files?.length) onUploadFiles(e.target.files);
              e.target.value = '';
            }}
            className="sr-only"
          />
        </label>
      </div>

      {/* 3D Stages Section */}
      <div className="bg-transparent p-2 rounded-lg border border-[#00ffaa]/45 space-y-1.5">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1 text-[10.5px] font-semibold neon-green min-w-0">
            <Landmark className="w-3 h-3 shrink-0" />
            <span className="truncate">
              {activeStageInfo ? activeStageInfo.name : '3D Stage: Default Floor'}
            </span>
          </div>
          {activeStageInfo && (
            <div className="flex items-center gap-1 shrink-0">
              <button
                onClick={() => onStageSettingsChange({ ...stageSettings, visible: !stageSettings.visible })}
                title={stageSettings.visible ? 'Hide stage' : 'Show stage'}
                className="p-0.5 neon-green bg-transparent"
              >
                {stageSettings.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 opacity-50" />}
              </button>
              <button
                onClick={() => setStageEditExpanded((v) => !v)}
                className={`px-1.5 py-0.5 rounded text-[9px] font-semibold border bg-transparent ${
                  stageEditExpanded ? 'border-[#00ffaa] neon-green' : 'border-cyan-300/40 neon-ui'
                }`}
              >
                Adjust
              </button>
              <button
                onClick={onClearStage}
                title="Remove stage"
                className="p-0.5 neon-pink bg-transparent"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-3 gap-1">
          <button
            onClick={() => onSelectBuiltinStage('cyber_arena')}
            className={`min-h-[26px] px-1.5 rounded text-[10px] font-semibold truncate border bg-transparent ${
              activeStageInfo?.id === 'builtin_cyber_arena'
                ? 'border-[#00ffaa] neon-green'
                : 'border-cyan-300/35 neon-ui'
            }`}
          >
            Cyber Arena
          </button>
          <button
            onClick={() => onSelectBuiltinStage('idol_concert')}
            className={`min-h-[26px] px-1.5 rounded text-[10px] font-semibold truncate border bg-transparent ${
              activeStageInfo?.id === 'builtin_idol_stage'
                ? 'border-[#00ffaa] neon-green'
                : 'border-cyan-300/35 neon-ui'
            }`}
          >
            Idol Concert
          </button>
          <button
            onClick={onClearStage}
            disabled={!activeStageInfo}
            className={`min-h-[26px] px-1.5 rounded text-[10px] font-semibold truncate border bg-transparent ${
              !activeStageInfo
                ? 'border-[#00ffaa]/60 neon-green opacity-65'
                : 'border-cyan-300/35 neon-ui hover:border-[#ff4fd8]'
            }`}
          >
            No Stage
          </button>
        </div>

        {activeStageInfo && stageEditExpanded && (
          <div className="space-y-1.5 pt-1.5 border-t border-[#00ffaa]/30">
            <div className="flex flex-wrap items-center gap-1">
              <button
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
                onClick={() =>
                  onStageSettingsChange({ ...stageSettings, stageShadows: !stageSettings.stageShadows })
                }
                className={`px-2 py-0.5 rounded text-[9.5px] font-semibold border bg-transparent ${
                  stageSettings.stageShadows ? 'border-[#00ffaa] neon-green' : 'border-cyan-300/35 neon-ui'
                }`}
              >
                Shadows
              </button>
              <button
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
                className="px-1.5 py-0.5 rounded text-[9.5px] font-semibold border border-[#00f5ff]/60 neon-cyan bg-transparent flex items-center gap-0.5 ml-auto"
                title="Reset Stage Transform"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Reset</span>
              </button>
            </div>

            <div className="space-y-1">
              <SliderRow
                label="Scale"
                value={stageSettings.scale}
                defaultValue={1.0}
                min={0.05}
                max={5.0}
                step={0.05}
                unit="x"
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
                onChange={(v) => onStageSettingsChange({ ...stageSettings, posZ: v })}
              />
            </div>
          </div>
        )}
      </div>

      {/* Built-In Studio Models List */}
      <div className="bg-transparent p-2 rounded-lg border border-cyan-300/45 space-y-1">
        <div className="text-[10.5px] font-semibold neon-cyan">Built-In Models</div>
        <div className="flex flex-col gap-1">
          <div className="flex gap-1">
            <button
              onClick={() => onSelectBuiltinModel('aria_idol')}
              className={`flex-1 min-h-[28px] px-2 rounded text-[11px] font-semibold text-left truncate border bg-transparent ${
                activeBuiltinModel === 'aria_idol'
                  ? 'border-[#00f5ff] neon-cyan'
                  : 'border-cyan-300/35 neon-ui'
              }`}
            >
              Aria (Idol)
            </button>
            <button
              onClick={() => onAddBuiltinModel('aria_idol')}
              title="Add Aria to stage"
              className="min-h-[28px] px-2 rounded bg-transparent border border-[#ff4fd8]/80 neon-pink text-[10px] font-semibold flex items-center gap-0.5 shrink-0"
            >
              <Plus className="w-3 h-3" /> Add
            </button>
          </div>

          <div className="flex gap-1">
            <button
              onClick={() => onSelectBuiltinModel('luna_cyber')}
              className={`flex-1 min-h-[28px] px-2 rounded text-[11px] font-semibold text-left truncate border bg-transparent ${
                activeBuiltinModel === 'luna_cyber'
                  ? 'border-[#00f5ff] neon-cyan'
                  : 'border-cyan-300/35 neon-ui'
              }`}
            >
              Luna (Cyber)
            </button>
            <button
              onClick={() => onAddBuiltinModel('luna_cyber')}
              title="Add Luna to stage"
              className="min-h-[28px] px-2 rounded bg-transparent border border-[#ff4fd8]/80 neon-pink text-[10px] font-semibold flex items-center gap-0.5 shrink-0"
            >
              <Plus className="w-3 h-3" /> Add
            </button>
          </div>
        </div>
      </div>

      {/* Built-In Motions */}
      <div className="bg-transparent p-2 rounded-lg border border-[#ff4fd8]/45 space-y-1">
        <div className="flex items-center justify-between text-[10.5px] neon-pink">
          <span className="truncate font-semibold min-w-0 flex-1">
            Motion: {activeVMD ? translateMMDName(activeVMD.name, 'Motion') : 'None'}
          </span>
          {activeVMD && (
            <button onClick={onClearVMD} className="neon-pink underline shrink-0 ml-2 text-[10px] bg-transparent">
              Stop
            </button>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onSelectBuiltinVMD('model_walk')}
            className={`w-full min-h-[28px] px-2 rounded text-[11px] font-semibold truncate border bg-transparent ${
              activeVMD?.id === 'builtin_model_walk'
                ? 'border-[#ff4fd8] neon-pink'
                : 'border-cyan-300/35 neon-ui'
            }`}
          >
            Model Walk
          </button>
        </div>
      </div>

      {/* Cast Vertical List */}
      {cast.length > 0 && (
        <div className="bg-transparent p-2 rounded-lg border border-cyan-300/45 space-y-1">
          <div className="text-[10.5px] font-semibold neon-cyan">On Stage</div>
          <div className="flex flex-col gap-1">
            {cast.map((c, idx) => {
              const isSelected = c.id === activeCharacterId;
              return (
                <div
                  key={c.id}
                  className={`flex items-center justify-between gap-1.5 rounded border bg-transparent px-2 py-1 ${
                    isSelected ? 'border-[#00f5ff]' : 'border-cyan-300/35'
                  }`}
                >
                  <button
                    onClick={() => onSelectCharacter(c.id)}
                    className={`text-[10.5px] font-medium truncate text-left flex-1 min-w-0 bg-transparent ${
                      isSelected ? 'neon-cyan' : 'neon-ui'
                    } ${c.visible ? '' : 'opacity-50 line-through'}`}
                  >
                    #{idx + 1} {c.name}
                  </button>
                  <button
                    onClick={() => onToggleCharacterVisible(c.id, !c.visible)}
                    aria-label={c.visible ? `Hide ${c.name}` : `Show ${c.name}`}
                    title={c.visible ? 'Hide' : 'Show'}
                    className="p-0.5 neon-cyan shrink-0 bg-transparent"
                  >
                    {c.visible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 opacity-60" />}
                  </button>
                  <button
                    onClick={() => onCloneCharacter(c.id)}
                    aria-label={`Clone ${c.name}`}
                    title="Duplicate character onto stage"
                    className="p-0.5 neon-amber shrink-0 bg-transparent"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                  {cast.length > 1 && (
                    <button
                      onClick={() => onRemoveCharacter(c.id)}
                      aria-label={`Remove ${c.name}`}
                      className="p-0.5 neon-pink shrink-0 bg-transparent"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Audio & Lip-Sync Bar */}
      <div className="flex flex-col gap-1.5 bg-transparent px-2 py-1.5 rounded-lg border border-cyan-300/45">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0 flex-1">
            <Music className="w-3 h-3 neon-cyan shrink-0" />
            <span className="text-[10.5px] neon-ui truncate">
              {audioTrack ? audioTrack.name : studioBeatEnabled ? 'Studio Beat' : 'No Audio'}
            </span>
          </div>
          {audioTrack ? (
            <button
              onClick={onRemoveAudio}
              title="Stop & remove loaded song"
              aria-label="Remove audio"
              className="min-h-[20px] px-1.5 rounded text-[9.5px] font-semibold border border-[#ff4fd8]/85 neon-pink bg-transparent flex items-center gap-0.5 shrink-0"
            >
              <Trash2 className="w-2.5 h-2.5" />
              <span>Remove</span>
            </button>
          ) : (
            <button
              onClick={onToggleStudioBeat}
              title="Toggle built-in background beat"
              className={`min-h-[20px] px-1.5 rounded text-[9.5px] font-semibold border bg-transparent shrink-0 ${
                studioBeatEnabled ? 'border-[#00ffaa] neon-green' : 'border-cyan-300/35 neon-ui opacity-70'
              }`}
            >
              {studioBeatEnabled ? 'Beat ON' : 'Beat OFF'}
            </button>
          )}
          <button
            onClick={onToggleLipSync}
            className={`min-h-[20px] px-1.5 rounded text-[9.5px] font-semibold border bg-transparent shrink-0 ${
              lipSync ? 'border-[#ff4fd8] neon-pink' : 'border-cyan-300/35 neon-ui opacity-70'
            }`}
          >
            LipSync
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={audioVolume}
            onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
            className="studio-slider w-12 shrink-0"
          />
          <button
            type="button"
            onClick={() => onVolumeChange(0.85)}
            title="Reset volume (85%)"
            aria-label="Reset audio volume"
            className={`w-4 h-4 rounded border bg-transparent flex items-center justify-center shrink-0 ${
              Math.abs(audioVolume - 0.85) < 0.01 ? 'border-cyan-300/25 neon-ui opacity-40' : 'border-[#00f5ff]/75 neon-cyan'
            }`}
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
        </div>
        <div className="flex items-center justify-between gap-1.5">
          <span className="text-[9.5px] neon-ui shrink-0">Sync Offset</span>
          <input
            type="range"
            min={-0.5}
            max={0.5}
            step={0.05}
            value={audioOffset}
            onChange={(e) => onAudioOffsetChange(parseFloat(e.target.value))}
            className="studio-slider flex-1 min-w-0"
          />
          <span className="text-[9.5px] font-mono-tabular neon-cyan w-10 text-right shrink-0">
            {audioOffset > 0 ? `+${audioOffset.toFixed(2)}s` : `${audioOffset.toFixed(2)}s`}
          </span>
          <button
            type="button"
            onClick={() => onAudioOffsetChange(0)}
            title="Reset audio sync offset (0.00s)"
            aria-label="Reset audio sync offset"
            className={`w-4 h-4 rounded border bg-transparent flex items-center justify-center shrink-0 ${
              Math.abs(audioOffset) < 0.01 ? 'border-cyan-300/25 neon-ui opacity-40' : 'border-[#00f5ff]/75 neon-cyan'
            }`}
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
        </div>
      </div>

      {importStatus && (
        <div className="text-[10.5px] neon-cyan bg-transparent border border-[#00f5ff]/75 rounded px-2 py-1 truncate">
          {importStatus}
        </div>
      )}

      {/* Cached Assets Vertical List */}
      {cachedAssets.length > 0 && (
        <div className="space-y-1">
          <div className="text-[10.5px] font-medium neon-cyan">Saved Library</div>
          <div className="flex flex-col gap-1">
            {cachedAssets.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-1.5 bg-transparent px-2 py-1 rounded border border-cyan-300/40"
              >
                <button onClick={() => onLoadCachedAsset(item)} className="flex-1 text-left min-w-0 bg-transparent">
                  <div className="text-[10.5px] font-medium neon-ui truncate">
                    {translateMMDName(item.name, item.kind)}
                  </div>
                  <div className="text-[9.5px] neon-cyan font-mono-tabular">
                    {item.kind.toUpperCase()} · {(item.sizeBytes / (1024 * 1024)).toFixed(2)} MB
                  </div>
                </button>
                <button
                  onClick={() => onDeleteCachedAsset(item.id)}
                  aria-label={`Delete ${item.name}`}
                  className="min-w-[26px] min-h-[26px] flex items-center justify-center neon-pink shrink-0 bg-transparent"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
});
