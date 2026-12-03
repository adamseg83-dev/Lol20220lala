import React from 'react';
import { Gauge, Lock, Sparkles, Unlock, Zap } from 'lucide-react';
import { PerformanceMode } from '../../types';
import { SliderRow } from './SliderRow';

export interface FpsBoostTabProps {
  perfMode: PerformanceMode;
  onSelectPerfMode: (mode: PerformanceMode) => void;
  maxDprFpsLock: number;
  onMaxDprFpsLockChange: (fps: number) => void;
  liveFps: number;
  pixelRatio: number;
}

const FPS_PRESETS = [24, 30, 40, 45, 50, 60];

export const FpsBoostTab: React.FC<FpsBoostTabProps> = React.memo((props) => {
  const {
    perfMode,
    onSelectPerfMode,
    maxDprFpsLock,
    onMaxDprFpsLockChange,
    liveFps,
    pixelRatio,
  } = props;

  const isG96 = perfMode === 'helio_60fps';
  const isMax = perfMode === 'native_max';
  const isLocked = maxDprFpsLock > 0;

  return (
    <div className="space-y-2.5">
      {/* Header & Live Telemetry */}
      <div className="flex items-center justify-between gap-2 p-1.5 rounded-lg border border-cyan-300/40 bg-transparent">
        <div className="flex items-center gap-1.5">
          <Zap className="w-3.5 h-3.5 neon-green" />
          <span className="text-[11px] font-semibold neon-green">FPS Boost &amp; Frame Lock</span>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono-tabular">
          <span className="neon-pink font-semibold">{liveFps} FPS</span>
          <span className="neon-cyan">{pixelRatio.toFixed(2)}x DPR</span>
        </div>
      </div>

      {/* Mode Cards: G96 60FPS vs Max DPR */}
      <div className="grid grid-cols-2 gap-1.5">
        <button
          onClick={() => onSelectPerfMode('helio_60fps')}
          className={`p-2 rounded-lg border text-left transition-colors bg-transparent ${
            isG96
              ? 'border-[#00ffaa] neon-green'
              : 'border-cyan-300/35 neon-ui opacity-75 hover:opacity-100'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-bold">G96 60FPS</span>
            <Zap className="w-3 h-3 shrink-0" />
          </div>
          <div className="text-[9.5px] neon-ui/80 mt-1 leading-snug">
            Adaptive DPR, 30Hz shadow &amp; half-res bloom untuk 60 FPS lancar.
          </div>
        </button>

        <button
          onClick={() => onSelectPerfMode('native_max')}
          className={`p-2 rounded-lg border text-left transition-colors bg-transparent ${
            isMax
              ? 'border-[#00f5ff] neon-cyan'
              : 'border-cyan-300/35 neon-ui opacity-75 hover:opacity-100'
          }`}
        >
          <div className="flex items-center justify-between gap-1">
            <span className="text-[11px] font-bold">Max DPR</span>
            <Sparkles className="w-3 h-3 shrink-0" />
          </div>
          <div className="text-[9.5px] neon-ui/80 mt-1 leading-snug">
            Resolusi penuh (hingga 2.0x) + sokongan FPS Lock (default 40 FPS).
          </div>
        </button>
      </div>

      {/* Max DPR FPS Lock Controls */}
      <div
        className={`p-2.5 rounded-lg border space-y-2 bg-transparent ${
          isMax ? 'border-[#00f5ff]' : 'border-cyan-300/35'
        }`}
      >
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <Gauge className="w-3.5 h-3.5 neon-cyan shrink-0" />
            <span className="text-[10.5px] font-semibold neon-cyan truncate">
              Max DPR FPS Lock
            </span>
          </div>

          <button
            onClick={() => onMaxDprFpsLockChange(isLocked ? 0 : 40)}
            className={`min-h-[24px] px-2 rounded text-[10px] font-semibold border bg-transparent flex items-center gap-1 shrink-0 ${
              isLocked
                ? 'border-[#ffe135] neon-amber'
                : 'border-[#00ffaa]/75 neon-green'
            }`}
          >
            {isLocked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
            <span>{isLocked ? `${maxDprFpsLock} FPS Lock` : 'Unlocked'}</span>
          </button>
        </div>

        <div className="text-[9.5px] neon-ui/80 leading-snug">
          {isMax
            ? isLocked
              ? `Max DPR dikunci pada ${maxDprFpsLock} FPS supaya visual kekal tajam tanpa panas berlebihan.`
              : 'Max DPR tidak dikunci (render sepantas keupayaan GPU peranti).'
            : `Aktif apabila mod Max DPR dipilih. Nilai sekarang disimpan: ${
                isLocked ? `${maxDprFpsLock} FPS` : 'Unlocked'
              }.`}
        </div>

        {/* Quick FPS Value Presets */}
        <div className="flex flex-wrap items-center gap-1">
          {FPS_PRESETS.map((val) => {
            const active = maxDprFpsLock === val;
            return (
              <button
                key={val}
                onClick={() => onMaxDprFpsLockChange(val)}
                className={`min-h-[22px] px-2 rounded text-[9.5px] font-semibold font-mono-tabular border bg-transparent ${
                  active
                    ? 'border-[#ffe135] neon-amber'
                    : 'border-cyan-300/35 neon-ui hover:border-[#00f5ff]/75'
                }`}
              >
                {val} FPS{val === 40 ? ' · Default' : ''}
              </button>
            );
          })}
          <button
            onClick={() => onMaxDprFpsLockChange(0)}
            className={`min-h-[22px] px-2 rounded text-[9.5px] font-semibold border bg-transparent ${
              maxDprFpsLock === 0
                ? 'border-[#00ffaa] neon-green'
                : 'border-cyan-300/35 neon-ui hover:border-[#00f5ff]/75'
            }`}
          >
            Unlimited
          </button>
        </div>

        {/* Custom FPS Lock Slider (15 - 60 FPS) */}
        <SliderRow
          label="Custom FPS Target"
          value={isLocked ? maxDprFpsLock : 60}
          defaultValue={40}
          min={15}
          max={60}
          step={1}
          unit=" FPS"
          decimals={0}
          onChange={(v) => onMaxDprFpsLockChange(Math.round(v))}
        />
      </div>
    </div>
  );
});
