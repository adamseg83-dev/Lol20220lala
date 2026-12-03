import JSZip from 'jszip';
import SOURCE_FILES from 'virtual:source-archive';

interface CompiledAPKPayload {
  indexHtml: string;
  appJs: string;
  styleCss: string;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function readTextOffline(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, { cache: 'no-store' });
    if (res.ok) {
      return await res.text();
    }
  } catch {
    // fetch() rejects file:// URLs inside Android WebView; fall back to XHR below
  }

  return await new Promise<string | null>((resolve) => {
    try {
      const xhr = new XMLHttpRequest();
      xhr.open('GET', url, true);
      xhr.onload = () => {
        if (xhr.status === 200 || (xhr.status === 0 && xhr.responseText.length > 0)) {
          resolve(xhr.responseText);
        } else {
          resolve(null);
        }
      };
      xhr.onerror = () => resolve(null);
      xhr.send();
    } catch {
      resolve(null);
    }
  });
}

async function fetchCompiledFreeWebToAPKPayload(): Promise<CompiledAPKPayload> {
  try {
    const rawBundle = await readTextOffline('./freewebtoapk-bundle.json');
    if (rawBundle) {
      const data = JSON.parse(rawBundle) as Partial<CompiledAPKPayload>;
      if (data.indexHtml && data.appJs) {
        return {
          indexHtml: data.indexHtml,
          appJs: data.appJs,
          styleCss: data.styleCss || '',
        };
      }
    }
  } catch {
    // Fallback below when running inside an already-compiled offline FreeWebToAPK bundle
  }

  const [indexHtml, appJs, styleCss] = await Promise.all([
    readTextOffline('./index.html'),
    readTextOffline('./app.js'),
    readTextOffline('./style.css'),
  ]);

  if (!indexHtml || !appJs) {
    throw new Error('Offline packager unavailable — could not read compiled app.js/index.html.');
  }
  return { indexHtml, appJs, styleCss: styleCss || '' };
}

function createOfflineManifest(): string {
  return JSON.stringify(
    {
      name: 'MMD Studio',
      short_name: 'MMD Studio',
      description: 'Offline MMD 3D Model, Camera Motion, Shaders & ZZZ Hybrid Physics Studio',
      start_url: './index.html',
      display: 'standalone',
      orientation: 'any',
      background_color: '#0b0d12',
      theme_color: '#0b0d12',
      icons: [
        {
          src: './icon.png',
          sizes: '512x512',
          type: 'image/png',
        },
      ],
    },
    null,
    2
  );
}

async function renderAppIconPng(): Promise<Uint8Array | null> {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    ctx.fillStyle = '#0b0d12';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 40;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(128, 368);
    ctx.lineTo(128, 144);
    ctx.lineTo(256, 256);
    ctx.lineTo(384, 144);
    ctx.lineTo(384, 368);
    ctx.stroke();
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(256, 144, 24, 0, Math.PI * 2);
    ctx.fill();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
    return blob ? new Uint8Array(await blob.arrayBuffer()) : null;
  } catch {
    return null;
  }
}

async function populateAPKRootFiles(zip: JSZip, payload: CompiledAPKPayload | null): Promise<number> {
  let count = 0;
  if (payload) {
    zip.file('index.html', payload.indexHtml);
    count++;
    zip.file('app.js', payload.appJs);
    count++;
    zip.file('style.css', payload.styleCss);
    count++;
  }
  zip.file('manifest.json', createOfflineManifest());
  count++;
  const iconPng = await renderAppIconPng();
  if (iconPng) {
    zip.file('icon.png', iconPng);
    count++;
  }
  return count;
}

export async function downloadFreeWebToAPKBundle(): Promise<{ fileCount: number }> {
  const payload = await fetchCompiledFreeWebToAPKPayload();
  const zip = new JSZip();
  const fileCount = await populateAPKRootFiles(zip, payload);
  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
    platform: 'UNIX',
  });
  triggerBlobDownload(blob, `mmd-studio-freewebtoapk-${Date.now()}.zip`);
  return { fileCount };
}

export async function downloadFullSourceZip(): Promise<{ fileCount: number }> {
  const zip = new JSZip();
  let fileCount = 0;

  let payload: CompiledAPKPayload | null = null;
  try {
    payload = await fetchCompiledFreeWebToAPKPayload();
  } catch {
    // Allow exporting the complete editable source/ project even if file:// blocks reading parent assets
    payload = null;
  }
  fileCount += await populateAPKRootFiles(zip, payload);

  for (const [rawPath, content] of Object.entries(SOURCE_FILES)) {
    if (typeof content === 'string') {
      const cleanPath = rawPath.startsWith('/') ? rawPath.slice(1) : rawPath;
      zip.file(`source/${cleanPath}`, content);
      fileCount++;
    }
  }

  zip.file(
    'README.txt',
    `MMD Studio - Offline FreeWebToAPK Bundle + Complete Source Code
===========================================================================
Root files (index.html, app.js, style.css, icon.png, manifest.json):
- 100% offline compiled HTML5 bundle ready to upload directly to FreeWebToAPK / WebFreeAPK.
- Zero external CDN fonts or internet dependencies required.
- In FreeWebToAPK: enable JavaScript, DOM Storage, File Access, and Hardware Acceleration.
- Set Minimum Android SDK to Android 7.0 (API 24) or 5.0 (API 21).

Editable TypeScript/Vite source code is located in the source/ folder:
1. cd source
2. npm install
3. npm run build`
  );
  fileCount++;

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
    platform: 'UNIX',
  });
  triggerBlobDownload(blob, `mmd-studio-source-${Date.now()}.zip`);
  return { fileCount };
}
