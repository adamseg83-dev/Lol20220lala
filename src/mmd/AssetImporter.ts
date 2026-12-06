import * as THREE from 'three';
import JSZip from 'jszip';
import { TGALoader } from 'three/examples/jsm/loaders/TGALoader.js';
import { saveCachedAsset } from './AssetCache';

export interface ImportedBundleResult {
  modelFile?: { name: string; buffer: ArrayBuffer; textures: Map<string, THREE.Texture>; cacheId: string };
  modelFiles: { name: string; buffer: ArrayBuffer; textures: Map<string, THREE.Texture>; cacheId: string }[];
  stageFiles: { name: string; buffer: ArrayBuffer; textures: Map<string, THREE.Texture>; cacheId: string }[];
  vmdFiles: { name: string; buffer: ArrayBuffer; cacheId: string }[];
  audioFiles: {
    name: string;
    file?: Blob;
    buffer?: ArrayBuffer;
    mimeType: string;
    cacheId: string;
    skippedCache?: boolean;
  }[];
  summary: string;
}

const IMAGE_EXTS = new Set(['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'tga']);
const AUDIO_EXTS = new Set(['mp3', 'wav', 'ogg', 'm4a', 'aac', 'flac', 'webm', 'opus']);
const MAX_AUDIO_CACHE_BYTES = 80 * 1024 * 1024;

function extOf(name: string): string {
  return name.split('.').pop()?.toLowerCase() || '';
}

function guessAudioMime(ext: string): string {
  if (ext === 'wav') return 'audio/wav';
  if (ext === 'ogg' || ext === 'opus') return 'audio/ogg';
  if (ext === 'm4a') return 'audio/mp4';
  if (ext === 'aac') return 'audio/aac';
  if (ext === 'flac') return 'audio/flac';
  if (ext === 'webm') return 'audio/webm';
  return 'audio/mpeg';
}

function guessImageMime(ext: string): string {
  if (ext === 'png') return 'image/png';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'bmp') return 'image/bmp';
  if (ext === 'gif') return 'image/gif';
  return 'image/jpeg';
}

function getMaxTextureDim(): number {
  const isMobile = typeof window !== 'undefined' && (window.innerWidth < 820 || /Android|Mobile/i.test(navigator.userAgent));
  // 1024px on mobile GPUs (Helio G96 / Mali-G57) cuts VRAM usage by up to 16x vs 4K textures with crisp look
  return isMobile ? 1024 : 2048;
}

function downscaleImageIfNeeded(img: HTMLImageElement, maxDim: number): HTMLImageElement | HTMLCanvasElement {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (w <= maxDim && h <= maxDim) return img;
  const scale = maxDim / Math.max(w, h);
  const nw = Math.max(1, Math.round(w * scale));
  const nh = Math.max(1, Math.round(h * scale));
  const canvas = document.createElement('canvas');
  canvas.width = nw;
  canvas.height = nh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return img;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, nw, nh);
  return canvas;
}

function bleedTransparentEdges(
  data: Uint8ClampedArray | Uint8Array,
  width: number,
  height: number
): boolean {
  const totalPixels = width * height;
  let hasTransparent = false;
  let hasOpaque = false;

  for (let p = 0; p < totalPixels; p++) {
    const a = data[p * 4 + 3];
    if (a <= 12) hasTransparent = true;
    else if (a >= 24) hasOpaque = true;
    if (hasTransparent && hasOpaque) break;
  }
  if (!hasTransparent || !hasOpaque) return false;

  // 2-pass dilation copies adjacent opaque RGB into alpha=0 texels so GPU mipmaps
  // never average dark hair/outfit edges with hidden rgba(255,255,255,0) white pixels.
  const valid = new Uint8Array(totalPixels);
  for (let p = 0; p < totalPixels; p++) {
    valid[p] = data[p * 4 + 3] >= 24 ? 1 : 0;
  }

  const nextValid = new Uint8Array(valid);
  const srcRgb = new Uint8Array(totalPixels * 3);
  for (let p = 0; p < totalPixels; p++) {
    const i4 = p * 4;
    const i3 = p * 3;
    srcRgb[i3] = data[i4];
    srcRgb[i3 + 1] = data[i4 + 1];
    srcRgb[i3 + 2] = data[i4 + 2];
  }

  for (let pass = 0; pass < 2; pass++) {
    let changed = false;
    for (let y = 0; y < height; y++) {
      const yMin = y > 0 ? y - 1 : 0;
      const yMax = y + 1 < height ? y + 1 : height - 1;
      for (let x = 0; x < width; x++) {
        const p = y * width + x;
        if (valid[p]) continue;

        const xMin = x > 0 ? x - 1 : 0;
        const xMax = x + 1 < width ? x + 1 : width - 1;
        let sumR = 0;
        let sumG = 0;
        let sumB = 0;
        let count = 0;

        for (let ny = yMin; ny <= yMax; ny++) {
          const row = ny * width;
          for (let nx = xMin; nx <= xMax; nx++) {
            const np = row + nx;
            if (valid[np]) {
              const ni3 = np * 3;
              sumR += srcRgb[ni3];
              sumG += srcRgb[ni3 + 1];
              sumB += srcRgb[ni3 + 2];
              count++;
            }
          }
        }

        if (count > 0) {
          const r = Math.round(sumR / count);
          const g = Math.round(sumG / count);
          const b = Math.round(sumB / count);
          const i4 = p * 4;
          const i3 = p * 3;
          data[i4] = r;
          data[i4 + 1] = g;
          data[i4 + 2] = b;
          srcRgb[i3] = r;
          srcRgb[i3 + 1] = g;
          srcRgb[i3 + 2] = b;
          nextValid[p] = 1;
          changed = true;
        }
      }
    }
    if (!changed) break;
    valid.set(nextValid);
  }

  return true;
}

function prepareTextureSource(
  source: HTMLImageElement | HTMLCanvasElement,
  ext: string
): HTMLImageElement | HTMLCanvasElement {
  if (ext === 'jpg' || ext === 'jpeg') return source;

  const w = source instanceof HTMLCanvasElement ? source.width : (source.naturalWidth || source.width);
  const h = source instanceof HTMLCanvasElement ? source.height : (source.naturalHeight || source.height);
  if (w <= 0 || h <= 0) return source;

  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D | null;
  if (source instanceof HTMLCanvasElement) {
    canvas = source;
    ctx = canvas.getContext('2d');
  } else {
    canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    ctx = canvas.getContext('2d');
    if (!ctx) return source;
    ctx.drawImage(source, 0, 0, w, h);
  }
  if (!ctx) return source;

  try {
    const imgData = ctx.getImageData(0, 0, w, h);
    if (bleedTransparentEdges(imgData.data, w, h)) {
      ctx.putImageData(imgData, 0, 0);
      return canvas;
    }
  } catch {
    return source;
  }
  return source;
}

async function decodeTexture(name: string, buffer: ArrayBuffer): Promise<THREE.Texture | null> {
  const ext = extOf(name);
  if (ext === 'tga') {
    try {
      const loader = new TGALoader();
      const parsed = loader.parse(buffer);
      if (
        parsed.width &&
        parsed.height &&
        (parsed.data instanceof Uint8Array || parsed.data instanceof Uint8ClampedArray)
      ) {
        bleedTransparentEdges(parsed.data, parsed.width, parsed.height);
      }
      const tex = new THREE.DataTexture(
        parsed.data,
        parsed.width,
        parsed.height,
        THREE.RGBAFormat
      );
      tex.flipY = true;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      return tex;
    } catch {
      return null;
    }
  }

  const maxDim = getMaxTextureDim();

  return new Promise((resolve) => {
    const blob = new Blob([buffer], { type: guessImageMime(ext) });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      const scaled = downscaleImageIfNeeded(img, maxDim);
      const source = prepareTextureSource(scaled, ext);
      const tex = new THREE.Texture(source);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.generateMipmaps = true;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.anisotropy = 4;
      tex.needsUpdate = true;
      URL.revokeObjectURL(url);
      resolve(tex);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

async function decodeTexturesBatched(
  rawImages: { path: string; buffer: ArrayBuffer }[],
  batchSize = 4
): Promise<Map<string, THREE.Texture>> {
  const textures = new Map<string, THREE.Texture>();
  for (let i = 0; i < rawImages.length; i += batchSize) {
    const batch = rawImages.slice(i, i + batchSize);
    await Promise.all(
      batch.map(async (img) => {
        const tex = await decodeTexture(img.path, img.buffer);
        if (tex) {
          textures.set(img.path, tex);
          const base = img.path.split('/').pop();
          if (base && !textures.has(base)) textures.set(base, tex);
        }
      })
    );
  }
  return textures;
}

export async function processImportedFiles(
  fileList: FileList | File[],
  importTarget: 'model' | 'stage' | 'camera' = 'model'
): Promise<ImportedBundleResult> {
  const files = Array.from(fileList);
  const rawImages: { path: string; buffer: ArrayBuffer; mimeType: string }[] = [];
  const rawModels: { name: string; buffer: ArrayBuffer }[] = [];
  const rawStages: { name: string; buffer: ArrayBuffer }[] = [];
  const rawVmds: { name: string; buffer: ArrayBuffer }[] = [];
  const rawAudios: { name: string; buffer?: ArrayBuffer; file?: File; sizeBytes: number; mimeType: string }[] = [];

  for (const file of files) {
    const ext = extOf(file.name);

    if (ext === 'zip') {
      const zip = await JSZip.loadAsync(await file.arrayBuffer());
      const entries = Object.values(zip.files).filter((entry) => !entry.dir);
      for (const entry of entries) {
        const eExt = extOf(entry.name);
        const entryBase = entry.name.split('/').pop() || entry.name;
        if (importTarget === 'camera') {
          if (eExt === 'vmd') {
            rawVmds.push({ name: entryBase, buffer: await entry.async('arraybuffer') });
          }
          continue;
        }
        if (eExt === 'pmx' || eExt === 'pmd') {
          const buf = await entry.async('arraybuffer');
          if (importTarget === 'stage') rawStages.push({ name: entryBase, buffer: buf });
          else rawModels.push({ name: entryBase, buffer: buf });
        } else if (eExt === 'x') {
          rawStages.push({ name: entryBase, buffer: await entry.async('arraybuffer') });
        } else if (eExt === 'vmd' && importTarget !== 'stage') {
          rawVmds.push({ name: entryBase, buffer: await entry.async('arraybuffer') });
        } else if (IMAGE_EXTS.has(eExt)) {
          rawImages.push({
            path: entry.name.replace(/\\/g, '/').toLowerCase(),
            buffer: await entry.async('arraybuffer'),
            mimeType: guessImageMime(eExt),
          });
        } else if (AUDIO_EXTS.has(eExt) && importTarget !== 'stage') {
          const buf = await entry.async('arraybuffer');
          rawAudios.push({
            name: entryBase,
            buffer: buf,
            sizeBytes: buf.byteLength,
            mimeType: guessAudioMime(eExt),
          });
        }
      }
    } else if (importTarget === 'camera') {
      if (ext === 'vmd') {
        rawVmds.push({ name: file.name, buffer: await file.arrayBuffer() });
      }
    } else if (ext === 'pmx' || ext === 'pmd') {
      const buf = await file.arrayBuffer();
      if (importTarget === 'stage') rawStages.push({ name: file.name, buffer: buf });
      else rawModels.push({ name: file.name, buffer: buf });
    } else if (ext === 'x') {
      rawStages.push({ name: file.name, buffer: await file.arrayBuffer() });
    } else if (ext === 'vmd' && importTarget !== 'stage') {
      rawVmds.push({ name: file.name, buffer: await file.arrayBuffer() });
    } else if (IMAGE_EXTS.has(ext)) {
      const relPath = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name;
      rawImages.push({
        path: relPath.replace(/\\/g, '/').toLowerCase(),
        buffer: await file.arrayBuffer(),
        mimeType: guessImageMime(ext),
      });
    } else if (AUDIO_EXTS.has(ext)) {
      // Stream standalone audio files directly from File/Blob (zero upfront ArrayBuffer duplication)
      rawAudios.push({
        name: file.name,
        file,
        sizeBytes: file.size,
        mimeType: file.type || guessAudioMime(ext),
      });
    }
  }

  // Batched texture decode + mobile VRAM size cap to prevent OOM reloads on low-RAM phones
  const textures = await decodeTexturesBatched(rawImages, 4);

  // Cache imported assets in IndexedDB for offline library
  const modelFiles: ImportedBundleResult['modelFiles'] = [];
  for (const mod of rawModels) {
    const cacheId = `model_${mod.name}_${mod.buffer.byteLength}`;
    modelFiles.push({ name: mod.name, buffer: mod.buffer, textures, cacheId });
    await saveCachedAsset({
      id: cacheId,
      name: mod.name,
      kind: 'model',
      mimeType: 'application/octet-stream',
      buffer: mod.buffer,
      textures: rawImages,
      createdAt: Date.now(),
    });
  }

  const stageFiles: ImportedBundleResult['stageFiles'] = [];
  for (const stg of rawStages) {
    const cacheId = `stage_${stg.name}_${stg.buffer.byteLength}`;
    stageFiles.push({ name: stg.name, buffer: stg.buffer, textures, cacheId });
    await saveCachedAsset({
      id: cacheId,
      name: stg.name,
      kind: 'stage',
      mimeType: 'application/octet-stream',
      buffer: stg.buffer,
      textures: rawImages,
      createdAt: Date.now(),
    });
  }

  const vmdFiles: ImportedBundleResult['vmdFiles'] = [];
  for (const vmd of rawVmds) {
    const cacheId = `vmd_${vmd.name}_${vmd.buffer.byteLength}`;
    vmdFiles.push({ name: vmd.name, buffer: vmd.buffer, cacheId });
    await saveCachedAsset({
      id: cacheId,
      name: vmd.name,
      kind: 'motion',
      mimeType: 'application/octet-stream',
      buffer: vmd.buffer,
      createdAt: Date.now(),
    });
  }

  const audioFiles: ImportedBundleResult['audioFiles'] = [];
  for (const audio of rawAudios) {
    const cacheId = `audio_${audio.name}_${audio.sizeBytes}`;
    const canCache = audio.sizeBytes > 0 && audio.sizeBytes <= MAX_AUDIO_CACHE_BYTES;

    if (audio.file) {
      audioFiles.push({
        name: audio.name,
        file: audio.file,
        mimeType: audio.mimeType,
        cacheId,
        skippedCache: !canCache,
      });
      if (canCache) {
        try {
          // Store Blob/File directly in IndexedDB so large MP3/WAV songs save without extra RAM buffer copies
          await saveCachedAsset({
            id: cacheId,
            name: audio.name,
            kind: 'audio',
            mimeType: audio.mimeType,
            blob: audio.file,
            sizeBytes: audio.sizeBytes,
            createdAt: Date.now(),
          });
        } catch {
          // Ignore cache write errors so playback still continues cleanly
        }
      }
    } else if (audio.buffer) {
      audioFiles.push({
        name: audio.name,
        buffer: audio.buffer,
        mimeType: audio.mimeType,
        cacheId,
        skippedCache: !canCache,
      });
      if (canCache) {
        await saveCachedAsset({
          id: cacheId,
          name: audio.name,
          kind: 'audio',
          mimeType: audio.mimeType,
          buffer: audio.buffer,
          sizeBytes: audio.sizeBytes,
          createdAt: Date.now(),
        });
      }
    }
  }

  const modelFile = modelFiles[0];
  const summaryParts: string[] = [];
  if (modelFiles.length > 0) {
    summaryParts.push(`Model: ${modelFiles.map((m) => m.name).join(', ')} (${textures.size} tex)`);
  }
  if (stageFiles.length > 0) {
    summaryParts.push(`Stage: ${stageFiles.map((s) => s.name).join(', ')} (${textures.size} tex)`);
  }
  if (vmdFiles.length > 0) {
    summaryParts.push(
      `${importTarget === 'camera' ? 'Camera' : 'Motion'}: ${vmdFiles.map((v) => v.name).join(', ')}`
    );
  }
  if (audioFiles.length > 0) {
    const hasUncached = audioFiles.some((a) => a.skippedCache);
    summaryParts.push(
      `Audio: ${audioFiles.map((a) => a.name).join(', ')}${hasUncached ? ' (streamed)' : ''}`
    );
  }

  return {
    modelFile,
    modelFiles,
    stageFiles,
    vmdFiles,
    audioFiles,
    summary: summaryParts.length > 0 ? summaryParts.join(' · ') : 'No supported PMX/PMD/X, VMD, or audio files detected.',
  };
}

export async function decodeTexturesFromCache(
  rawImages: { path: string; buffer: ArrayBuffer }[]
): Promise<Map<string, THREE.Texture>> {
  return decodeTexturesBatched(rawImages, 4);
}
