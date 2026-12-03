import React, { useState } from 'react';
import { Copy, Layers, Lock, RotateCcw, Sparkles, Unlock, User } from 'lucide-react';
import {
  DEFAULT_SHADERS_PLUS_LAYER_CONFIG,
  ShadersPlusConfig,
  ShadersPlusLayerConfig,
} from '../../types';
import { SliderRow } from './SliderRow';

export interface ShadersPlusTabProps {
  config: ShadersPlusConfig;
  onChange: (next: ShadersPlusConfig) => void;
  onReset: () => void;
  locked: boolean;
  onToggleLock: () => void;
}

type LayerKey = 'models' | 'stage';

export const ShadersPlusTab: React.FC<ShadersPlusTabProps> = React.memo((props) => {
  const { config, onChange, onReset, locked, onToggleLock } = props;
  const [activeLayer, setActiveLayer] = useState<LayerKey>('models');

  const layerCfg = config[activeLayer];
  const otherLayer: LayerKey = activeLayer === 'models' ? 'stage' : 'models';

  const updateLayerField = <K extends keyof ShadersPlusLayerConfig>(
    key: K,
    val: ShadersPlusLayerConfig[K]
  ) => {
    onChange({
      ...config,
      [activeLayer]: {
        ...layerCfg,
        [key]: val,
      },
    });
  };

  const copyToOtherLayer = () => {
    onChange({
      ...config,
      [otherLayer]: { ...layerCfg },
    });
  };

  const resetActiveLayer = () => {
    onChange({
      ...config,
      [activeLayer]: { ...DEFAULT_SHADERS_PLUS_LAYER_CONFIG },
    });
  };

  const modelsActiveCount =
    (config.models.bloomEnabled ? 1 : 0) + (config.models.motionBlurEnabled ? 1 : 0);
  const stageActiveCount =
    (config.stage.bloomEnabled ? 1 : 0) + (config.stage.motionBlurEnabled ? 1 : 0);

  return (
    <div className="space-y-2.5">
      {/* Header & Lock / Reset Bar */}
      <div className="flex items-center justify-between gap-2 p-1.5 rounded-lg border border-cyan-300/40 bg-transparent">
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 neon-cyan" />
          <span className="text-[11px] font-semibold neon-cyan">Shaders++ Per-Layer FX</span>
        </div>
        <div className="flex items-center gap-1">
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
            onClick={onReset}
            className="min-h-[24px] px-1.5 rounded bg-transparent border border-[#00f5ff]/60 hover:border-[#00f5ff] text-[10px] font-medium neon-cyan shrink-0 flex items-center"
            title="Reset both Models & Stage Shaders++ to default"
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
        </div>
      </div>

      {/* Independent Target Layer Switcher: Models vs Stage */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          onClick={() => setActiveLayer('models')}
          className={`min-h-[30px] px-2 py-1 rounded-lg border bg-transparent flex items-center justify-between gap-1 text-[10.5px] font-semibold ${
            activeLayer === 'models'
              ? 'border-[#ff4fd8] neon-pink'
              : 'border-cyan-300/35 neon-ui opacity-80'
          }`}
        >
          <span className="flex items-center gap-1">
            <User className="w-3 h-3" />
            <span>Models</span>
          </span>
          <span
            className={`text-[9px] px-1 rounded border ${
              modelsActiveCount > 0 ? 'border-[#00ffaa]/75 neon-green' : 'border-cyan-300/30 opacity-65'
            }`}
          >
            {modelsActiveCount > 0 ? `${modelsActiveCount} ON` : 'OFF'}
          </span>
        </button>

        <button
          onClick={() => setActiveLayer('stage')}
          className={`min-h-[30px] px-2 py-1 rounded-lg border bg-transparent flex items-center justify-between gap-1 text-[10.5px] font-semibold ${
            activeLayer === 'stage'
              ? 'border-[#00f5ff] neon-cyan'
              : 'border-cyan-300/35 neon-ui opacity-80'
          }`}
        >
          <span className="flex items-center gap-1">
            <Layers className="w-3 h-3" />
            <span>Stage / Floor</span>
          </span>
          <span
            className={`text-[9px] px-1 rounded border ${
              stageActiveCount > 0 ? 'border-[#00ffaa]/75 neon-green' : 'border-cyan-300/30 opacity-65'
            }`}
          >
            {stageActiveCount > 0 ? `${stageActiveCount} ON` : 'OFF'}
          </span>
        </button>
      </div>

      {/* Layer Utility Strip */}
      <div className="flex items-center justify-between gap-1 px-1">
        <span className="text-[9.5px] neon-ui/80">
          Nilai berasingan untuk{' '}
          <strong className={activeLayer === 'models' ? 'neon-pink' : 'neon-cyan'}>
            {activeLayer === 'models' ? 'Models' : 'Stage / Floor'}
          </strong>
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={copyToOtherLayer}
            title={`Salin nilai ${activeLayer} ke ${otherLayer}`}
            className="min-h-[20px] px-1.5 rounded border border-cyan-300/40 hover:border-[#00f5ff] text-[9px] font-semibold neon-ui bg-transparent flex items-center gap-1"
          >
            <Copy className="w-2.5 h-2.5" />
            <span>Copy ke {otherLayer === 'models' ? 'Models' : 'Stage'}</span>
          </button>
          <button
            onClick={resetActiveLayer}
            title={`Reset ${activeLayer} sahajaa`}
            className="min-h-[20px] px-1.5 rounded border border-cyan-300/35 hover:border-[#ff4fd8] text-[9px] font-semibold neon-ui bg-transparent"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Layer Bloom Section */}
      <div
        className={`p-2.5 rounded-lg border ${
          layerCfg.bloomEnabled ? 'border-[#ff4fd8]' : 'border-cyan-300/35'
        } space-y-2 bg-transparent`}
      >
        <div className="flex items-center justify-between gap-1">
          <button
            onClick={() => updateLayerField('bloomEnabled', !layerCfg.bloomEnabled)}
            className={`min-h-[24px] px-2.5 rounded text-[10.5px] font-semibold border bg-transparent flex items-center gap-1.5 ${
              layerCfg.bloomEnabled ? 'border-[#ff4fd8] neon-pink' : 'border-cyan-300/40 neon-ui opacity-75'
            }`}
          >
            <Sparkles className="w-3 h-3" />
            <span>
              {activeLayer === 'models' ? 'Model' : 'Stage'} Bloom{' '}
              {layerCfg.bloomEnabled ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        {layerCfg.bloomEnabled && (
          <div
            className={`flex flex-col gap-1.5 pt-1 border-t border-[#ff4fd8]/30 ${
              locked ? 'pointer-events-none opacity-75' : ''
            }`}
          >
            <SliderRow
              label="Bloom Strength"
              value={layerCfg.bloomStrength}
              defaultValue={1.35}
              min={0.1}
              max={4.0}
              step={0.05}
              locked={locked}
              onChange={(v) => updateLayerField('bloomStrength', v)}
            />
            <SliderRow
              label="Bloom Radius"
              value={layerCfg.bloomRadius}
              defaultValue={0.65}
              min={0.05}
              max={1.5}
              step={0.05}
              locked={locked}
              onChange={(v) => updateLayerField('bloomRadius', v)}
            />
            <SliderRow
              label="Luma Threshold"
              value={layerCfg.bloomThreshold}
              defaultValue={0.42}
              min={0.05}
              max={0.95}
              step={0.02}
              locked={locked}
              onChange={(v) => updateLayerField('bloomThreshold', v)}
            />
          </div>
        )}
      </div>

      {/* Layer Motion Blur Section */}
      <div
        className={`p-2.5 rounded-lg border ${
          layerCfg.motionBlurEnabled ? 'border-[#00f5ff]' : 'border-cyan-300/35'
        } space-y-2 bg-transparent`}
      >
        <div className="flex items-center justify-between gap-1">
          <button
            onClick={() => updateLayerField('motionBlurEnabled', !layerCfg.motionBlurEnabled)}
            className={`min-h-[24px] px-2.5 rounded text-[10.5px] font-semibold border bg-transparent flex items-center gap-1.5 ${
              layerCfg.motionBlurEnabled ? 'border-[#00f5ff] neon-cyan' : 'border-cyan-300/40 neon-ui opacity-75'
            }`}
          >
            <span>
              {activeLayer === 'models' ? 'Model' : 'Stage'} Motion Blur{' '}
              {layerCfg.motionBlurEnabled ? 'ON' : 'OFF'}
            </span>
          </button>
        </div>

        {layerCfg.motionBlurEnabled && (
          <div
            className={`flex flex-col gap-1.5 pt-1 border-t border-[#00f5ff]/30 ${
              locked ? 'pointer-events-none opacity-75' : ''
            }`}
          >
            <SliderRow
              label="Blur Amount"
              value={layerCfg.motionBlurAmount}
              defaultValue={0.65}
              min={0.1}
              max={1.5}
              step={0.05}
              locked={locked}
              onChange={(v) => updateLayerField('motionBlurAmount', v)}
            />
          </div>
        )}
      </div>
    </div>
  );
});
