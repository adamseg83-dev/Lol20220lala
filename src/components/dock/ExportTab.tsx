import React, { useRef, useState } from 'react';
import { Download, FileArchive, Image as ImageIcon, Save, ShieldCheck, Upload, Video } from 'lucide-react';
import { VideoFpsOption, VideoResolutionOption } from '../../types';

export interface ExportTabProps {
  videoResolution: VideoResolutionOption;
  videoFps: VideoFpsOption;
  isRecording: boolean;
  recordingSeconds: number;
  transparentSnapshot: boolean;
  exportStatus: string;
  onResolutionChange: (r: VideoResolutionOption) => void;
  onFpsChange: (fps: VideoFpsOption) => void;
  onToggleRecording: () => void;
  onToggleTransparentSnapshot: () => void;
  onCapturePNG: () => void;
  onDownloadAPKBundle: () => void;
  onDownloadSourceZip: () => void;
  onSaveAllSettingsNow: () => void;
  onExportSettingsBackup: () => void;
  onImportSettingsBackup: (file: File) => Promise<void>;
}

function formatTime(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const ExportTab: React.FC<ExportTabProps> = React.memo((props) => {
  const {
    videoResolution,
    videoFps,
    isRecording,
    recordingSeconds,
    transparentSnapshot,
    exportStatus,
    onResolutionChange,
    onFpsChange,
    onToggleRecording,
    onToggleTransparentSnapshot,
    onCapturePNG,
    onDownloadAPKBundle,
    onDownloadSourceZip,
    onSaveAllSettingsNow,
    onExportSettingsBackup,
    onImportSettingsBackup,
  } = props;

  const settingsInputRef = useRef<HTMLInputElement>(null);
  const [settingsNotice, setSettingsNotice] = useState<{ text: string; ok: boolean } | null>(null);

  return (
    <div className="flex flex-col gap-2">
      {/* Save, Export & Import All Studio Settings to Device Storage */}
      <div className="bg-transparent p-2 rounded-lg border border-[#00ffaa]/70 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold neon-green">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span>Settings Save &amp; Device Backup (.json)</span>
        </div>
        <div className="text-[9.5px] neon-ui/80 leading-snug">
          Auto-saves live edits across browser updates. Save immediately, export to device storage, or import anytime.
        </div>
        <button
          onClick={() => {
            onSaveAllSettingsNow();
            setSettingsNotice({
              text: `Saved all physics, shaders, camera & stage settings (${new Date().toLocaleTimeString()}).`,
              ok: true,
            });
          }}
          className="min-h-[28px] w-full px-2 rounded-md bg-transparent border border-[#ffe135]/85 neon-amber text-[10px] font-semibold flex items-center justify-center gap-1"
        >
          <Save className="w-3 h-3 shrink-0" />
          <span>Save Changes to Settings</span>
        </button>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            onClick={() => {
              onExportSettingsBackup();
              setSettingsNotice({ text: 'Exported full settings .json to device storage.', ok: true });
            }}
            className="min-h-[28px] px-1.5 rounded-md bg-transparent border border-[#00ffaa]/85 neon-green text-[10px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Download className="w-3 h-3 shrink-0" />
            <span>Export Settings</span>
          </button>
          <button
            onClick={() => settingsInputRef.current?.click()}
            className="min-h-[28px] px-1.5 rounded-md bg-transparent border border-[#00f5ff]/85 neon-cyan text-[10px] font-semibold flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <Upload className="w-3 h-3 shrink-0" />
            <span>Import Settings</span>
          </button>
          <input
            ref={settingsInputRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              try {
                await onImportSettingsBackup(file);
                setSettingsNotice({ text: `Imported & applied settings from ${file.name}!`, ok: true });
              } catch (err) {
                setSettingsNotice({
                  text: err instanceof Error ? err.message : 'Failed to import settings file.',
                  ok: false,
                });
              }
            }}
          />
        </div>
        {settingsNotice && (
          <div
            className={`text-[9.5px] px-2 py-1 rounded border bg-transparent leading-snug ${
              settingsNotice.ok ? 'border-[#00ffaa]/75 neon-green' : 'border-[#ff4fd8]/85 neon-pink'
            }`}
          >
            {settingsNotice.text}
          </div>
        )}
      </div>

      {/* Video Record with Resolution & FPS Selectors */}
      <div className="bg-transparent p-2 rounded-lg border border-[#ff4fd8]/55 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold neon-pink">
          <Video className="w-3.5 h-3.5" />
          <span>Video Record Settings</span>
        </div>

        <div className="space-y-1">
          <div className="text-[10px] neon-ui/80 font-medium">Resolution Selector</div>
          <div className="grid grid-cols-3 gap-1">
            {(
              [
                ['720p', '720p HD'],
                ['1080p', '1080p FHD'],
                ['native', 'Native'],
              ] as const
            ).map(([resId, resLabel]) => (
              <button
                key={resId}
                disabled={isRecording}
                onClick={() => onResolutionChange(resId)}
                className={`min-h-[26px] px-1 rounded text-[10px] font-semibold border bg-transparent whitespace-nowrap ${
                  videoResolution === resId
                    ? 'border-[#ff4fd8] neon-pink'
                    : 'border-cyan-300/35 neon-ui'
                }`}
              >
                {resLabel}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1">
          <div className="text-[10px] neon-ui/80 font-medium">FPS Selector</div>
          <div className="grid grid-cols-2 gap-1">
            {(
              [
                [30, '30 FPS'],
                [60, '60 FPS'],
              ] as const
            ).map(([fpsVal, fpsLabel]) => (
              <button
                key={fpsVal}
                disabled={isRecording}
                onClick={() => onFpsChange(fpsVal)}
                className={`min-h-[26px] px-1 rounded text-[10px] font-semibold border bg-transparent whitespace-nowrap ${
                  videoFps === fpsVal
                    ? 'border-[#00ffaa] neon-green'
                    : 'border-cyan-300/35 neon-ui'
                }`}
              >
                {fpsLabel}
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={onToggleRecording}
          className={`min-h-[30px] w-full rounded-lg text-[11px] font-semibold border bg-transparent flex items-center justify-center ${
            isRecording
              ? 'border-[#ff4fd8] neon-pink neon-frame-anim'
              : 'border-[#ff4fd8]/85 neon-pink'
          }`}
        >
          {isRecording ? `Stop Record (${formatTime(recordingSeconds)})` : 'Start Video Record'}
        </button>
      </div>

      <div className="bg-transparent p-2 rounded-lg border border-[#00f5ff]/55 space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold neon-cyan">
            <ImageIcon className="w-3.5 h-3.5" />
            <span>PNG Capture</span>
          </div>
          <label className="flex items-center gap-1 text-[10.5px] neon-ui cursor-pointer">
            <input
              type="checkbox"
              checked={transparentSnapshot}
              onChange={onToggleTransparentSnapshot}
              className="accent-[#18ffff] w-3.5 h-3.5"
            />
            <span>Alpha</span>
          </label>
        </div>
        <button
          onClick={onCapturePNG}
          className="min-h-[30px] w-full rounded-lg bg-transparent border border-[#00f5ff]/85 neon-cyan text-[11px] font-semibold"
        >
          Save PNG
        </button>
      </div>

      <div className="bg-transparent p-2 rounded-lg border border-[#ffe135]/60 space-y-1.5">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold neon-amber">
          <FileArchive className="w-3.5 h-3.5" />
          <span>WebFreeAPK &amp; Source</span>
        </div>
        <div className="flex flex-col gap-1">
          <button
            onClick={onDownloadAPKBundle}
            className="min-h-[30px] w-full rounded-lg bg-transparent border border-[#ffe135] neon-amber text-[11px] font-semibold px-2"
          >
            FreeWebToAPK .ZIP
          </button>
          <button
            onClick={onDownloadSourceZip}
            className="min-h-[30px] w-full rounded-lg bg-transparent border border-[#00f5ff]/75 neon-cyan text-[11px] font-semibold px-2"
          >
            Full Source .ZIP
          </button>
        </div>
      </div>

      {exportStatus && (
        <div className="text-[10.5px] neon-cyan bg-transparent border border-[#00f5ff]/75 rounded px-2 py-1 break-words leading-snug">
          {exportStatus}
        </div>
      )}
    </div>
  );
});
