import * as THREE from 'three';
import { LoadedMMDStage, ModelPartInfo } from '../types';
import { classifyPartCategory, translateMMDName } from './AutoTranslator';

const utf16Decoder = new TextDecoder('utf-16le', { fatal: false });
const utf8Decoder = new TextDecoder('utf-8', { fatal: false });
const shiftJisDecoder = new TextDecoder('shift-jis', { fatal: false });

const MMD_SCALE = 0.08;

class BinaryReader {
  private view: DataView;
  private bytes: Uint8Array;
  offset = 0;

  constructor(buffer: ArrayBuffer) {
    this.view = new DataView(buffer);
    this.bytes = new Uint8Array(buffer);
  }

  readUint8() {
    const v = this.view.getUint8(this.offset);
    this.offset += 1;
    return v;
  }

  readInt8() {
    const v = this.view.getInt8(this.offset);
    this.offset += 1;
    return v;
  }

  readUint16() {
    const v = this.view.getUint16(this.offset, true);
    this.offset += 2;
    return v;
  }

  readInt16() {
    const v = this.view.getInt16(this.offset, true);
    this.offset += 2;
    return v;
  }

  readUint32() {
    const v = this.view.getUint32(this.offset, true);
    this.offset += 4;
    return v;
  }

  readInt32() {
    const v = this.view.getInt32(this.offset, true);
    this.offset += 4;
    return v;
  }

  readFloat32() {
    const v = this.view.getFloat32(this.offset, true);
    this.offset += 4;
    return v;
  }

  readIndex(size: number, signed = true): number {
    if (size === 1) return signed ? this.readInt8() : this.readUint8();
    if (size === 2) return signed ? this.readInt16() : this.readUint16();
    return signed ? this.readInt32() : this.readUint32();
  }

  readPMXText(encoding: number): string {
    const len = this.readInt32();
    if (len <= 0) return '';
    const slice = this.bytes.subarray(this.offset, this.offset + len);
    this.offset += len;
    return (encoding === 0 ? utf16Decoder : utf8Decoder).decode(slice);
  }

  readShiftJisFixed(len: number): string {
    const slice = this.bytes.subarray(this.offset, this.offset + len);
    this.offset += len;
    const zero = slice.indexOf(0);
    return shiftJisDecoder.decode(zero >= 0 ? slice.subarray(0, zero) : slice).trim();
  }
}

function normalizeTexKey(path: string): string {
  return path.replace(/\\/g, '/').split('/').pop()?.toLowerCase().trim() || '';
}

function findStageTexture(texPath: string, textureMap: Map<string, THREE.Texture>): THREE.Texture | null {
  if (!texPath) return null;
  const clean = texPath.split('*')[0].trim();
  if (!clean) return null;
  const full = clean.replace(/\\/g, '/').toLowerCase();
  let found: THREE.Texture | null = null;
  if (textureMap.has(full)) {
    found = textureMap.get(full)!;
  } else {
    const base = normalizeTexKey(clean);
    if (textureMap.has(base)) {
      found = textureMap.get(base)!;
    } else {
      for (const [k, v] of textureMap.entries()) {
        if (k.endsWith('/' + base) || k === base) {
          found = v;
          break;
        }
      }
    }
  }
  if (found) {
    found.wrapS = THREE.RepeatWrapping;
    found.wrapT = THREE.RepeatWrapping;
    found.needsUpdate = true;
  }
  return found;
}

function createStageMaterial(opts: {
  name: string;
  dr: number;
  dg: number;
  db: number;
  da: number;
  ar?: number;
  ag?: number;
  ab?: number;
  sr?: number;
  sg?: number;
  sb?: number;
  shininess?: number;
  map: THREE.Texture | null;
  doubleSided: boolean;
}): {
  mat: THREE.Material;
  original: {
    color: THREE.Color;
    map: THREE.Texture | null;
    emissive: THREE.Color;
    transparent: boolean;
    opacity: number;
    alphaTest: number;
    side: THREE.Side;
    roughness: number;
    metalness: number;
  };
} {
  const { name, dr, dg, db, da, ar = 0.5, ag = 0.5, ab = 0.5, sr = 0, sg = 0, sb = 0, shininess = 10, map, doubleSided } = opts;
  const baseColor = map
    ? new THREE.Color(
        Math.min(1, 0.85 + dr * 0.15),
        Math.min(1, 0.85 + dg * 0.15),
        Math.min(1, 0.85 + db * 0.15)
      )
    : new THREE.Color(dr, dg, db);

  const isSkydome = /sky|dome|スカイドーム|空|背景|bg|cloud|star|horizon/i.test(name);
  const specAvg = (sr + sg + sb) / 3;
  const ambAvg = (ar + ag + ab) / 3;
  const roughness = THREE.MathUtils.clamp(1.0 - Math.min(1, shininess / 80) * 0.55 - Math.min(0.3, specAvg * 0.25), 0.18, 0.92);
  const metalness = THREE.MathUtils.clamp(specAvg * 0.22, 0.0, 0.45);

  const transparent = da < 0.99;
  const alphaTest = !transparent && map ? 0.35 : 0.0;
  const side = doubleSided ? THREE.DoubleSide : THREE.FrontSide;

  // Skydomes / luminous screens render cleanly without getting darkened by directional shadow angles
  const emissive = isSkydome
    ? baseColor.clone().multiplyScalar(0.85)
    : ambAvg > 0.65 && (dr + dg + db) < 0.35
    ? new THREE.Color(ar * 0.5, ag * 0.5, ab * 0.5)
    : new THREE.Color(0, 0, 0);

  const mat = new THREE.MeshStandardMaterial({
    color: baseColor,
    map,
    emissive,
    emissiveMap: isSkydome ? map : null,
    emissiveIntensity: isSkydome ? 1.0 : 0.6,
    transparent,
    opacity: THREE.MathUtils.clamp(da, 0, 1),
    alphaTest,
    side,
    roughness: isSkydome ? 1.0 : roughness,
    metalness: isSkydome ? 0.0 : metalness,
    depthWrite: !transparent,
  });

  return {
    mat,
    original: {
      color: baseColor.clone(),
      map,
      emissive: emissive.clone(),
      transparent,
      opacity: THREE.MathUtils.clamp(da, 0, 1),
      alphaTest,
      side,
      roughness: mat.roughness,
      metalness: mat.metalness,
    },
  };
}

export function parseStageFile(
  buffer: ArrayBuffer,
  fileName: string,
  textureMap: Map<string, THREE.Texture>,
  cacheId?: string
): LoadedMMDStage {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  const magic = String.fromCharCode(...new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength)));

  let stage: LoadedMMDStage;
  if (magic.startsWith('PMX')) {
    stage = parseStagePMX(buffer, fileName, textureMap);
  } else if (magic.startsWith('Pmd')) {
    stage = parseStagePMD(buffer, fileName, textureMap);
  } else if (ext === 'x' || magic.startsWith('xof')) {
    stage = parseStageDirectX(buffer, fileName, textureMap);
  } else {
    throw new Error(`Unsupported stage format "${magic}" in ${fileName}`);
  }

  if (cacheId) stage.cacheId = cacheId;
  return stage;
}

function parseStagePMX(
  buffer: ArrayBuffer,
  fileName: string,
  textureMap: Map<string, THREE.Texture>
): LoadedMMDStage {
  const r = new BinaryReader(buffer);
  r.offset = 4; // skip "PMX "
  r.readFloat32();
  const globalsCount = r.readUint8();
  const globals: number[] = [];
  for (let i = 0; i < globalsCount; i++) globals.push(r.readUint8());

  const encoding = globals[0] ?? 0;
  const additionalVec4 = globals[1] ?? 0;
  const vertexIndexSize = globals[2] ?? 2;
  const textureIndexSize = globals[3] ?? 1;
  const materialIndexSize = globals[4] ?? 1;
  const boneIndexSize = globals[5] ?? 2;

  const modelNameJp = r.readPMXText(encoding);
  const modelNameEn = r.readPMXText(encoding);
  r.readPMXText(encoding);
  r.readPMXText(encoding);

  // 1. Vertices
  const vertexCount = r.readInt32();
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);
  const skinIndices = new Uint16Array(vertexCount * 4);
  const skinWeights = new Float32Array(vertexCount * 4);

  for (let i = 0; i < vertexCount; i++) {
    positions[i * 3] = r.readFloat32() * MMD_SCALE;
    positions[i * 3 + 1] = r.readFloat32() * MMD_SCALE;
    positions[i * 3 + 2] = -r.readFloat32() * MMD_SCALE;

    normals[i * 3] = r.readFloat32();
    normals[i * 3 + 1] = r.readFloat32();
    normals[i * 3 + 2] = -r.readFloat32();

    uvs[i * 2] = r.readFloat32();
    uvs[i * 2 + 1] = 1.0 - r.readFloat32();

    if (additionalVec4 > 0) r.offset += additionalVec4 * 16;

    const weightType = r.readUint8();
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0;
    let w0 = 1, w1 = 0, w2 = 0, w3 = 0;

    if (weightType === 0) {
      const raw0 = r.readIndex(boneIndexSize, true);
      b0 = raw0 >= 0 ? raw0 : 0;
    } else if (weightType === 1) {
      const raw0 = r.readIndex(boneIndexSize, true);
      const raw1 = r.readIndex(boneIndexSize, true);
      const rawW0 = r.readFloat32();
      b0 = raw0 >= 0 ? raw0 : 0;
      b1 = raw1 >= 0 ? raw1 : 0;
      w0 = raw0 >= 0 && Number.isFinite(rawW0) ? Math.max(0, rawW0) : 0;
      w1 = raw1 >= 0 && Number.isFinite(rawW0) ? Math.max(0, 1 - rawW0) : 0;
    } else if (weightType === 2 || weightType === 4) {
      const raw0 = r.readIndex(boneIndexSize, true);
      const raw1 = r.readIndex(boneIndexSize, true);
      const raw2 = r.readIndex(boneIndexSize, true);
      const raw3 = r.readIndex(boneIndexSize, true);
      const rw0 = r.readFloat32();
      const rw1 = r.readFloat32();
      const rw2 = r.readFloat32();
      const rw3 = r.readFloat32();
      b0 = raw0 >= 0 ? raw0 : 0;
      b1 = raw1 >= 0 ? raw1 : 0;
      b2 = raw2 >= 0 ? raw2 : 0;
      b3 = raw3 >= 0 ? raw3 : 0;
      w0 = raw0 >= 0 && Number.isFinite(rw0) ? Math.max(0, rw0) : 0;
      w1 = raw1 >= 0 && Number.isFinite(rw1) ? Math.max(0, rw1) : 0;
      w2 = raw2 >= 0 && Number.isFinite(rw2) ? Math.max(0, rw2) : 0;
      w3 = raw3 >= 0 && Number.isFinite(rw3) ? Math.max(0, rw3) : 0;
    } else if (weightType === 3) {
      const raw0 = r.readIndex(boneIndexSize, true);
      const raw1 = r.readIndex(boneIndexSize, true);
      const rawW0 = r.readFloat32();
      b0 = raw0 >= 0 ? raw0 : 0;
      b1 = raw1 >= 0 ? raw1 : 0;
      w0 = raw0 >= 0 && Number.isFinite(rawW0) ? Math.max(0, rawW0) : 0;
      w1 = raw1 >= 0 && Number.isFinite(rawW0) ? Math.max(0, 1 - rawW0) : 0;
      r.offset += 36;
    }

    const wSum = w0 + w1 + w2 + w3;
    skinIndices[i * 4] = b0;
    skinIndices[i * 4 + 1] = b1;
    skinIndices[i * 4 + 2] = b2;
    skinIndices[i * 4 + 3] = b3;
    if (wSum > 1e-6) {
      skinWeights[i * 4] = w0 / wSum;
      skinWeights[i * 4 + 1] = w1 / wSum;
      skinWeights[i * 4 + 2] = w2 / wSum;
      skinWeights[i * 4 + 3] = w3 / wSum;
    } else {
      skinWeights[i * 4] = 1;
    }

    r.readFloat32(); // edge scale
  }

  // 2. Indices
  const indexCount = r.readInt32();
  const indices = new Uint32Array(indexCount);
  for (let i = 0; i < indexCount; i += 3) {
    const i0 = r.readIndex(vertexIndexSize, false);
    const i1 = r.readIndex(vertexIndexSize, false);
    const i2 = r.readIndex(vertexIndexSize, false);
    indices[i] = i0;
    indices[i + 1] = i2;
    indices[i + 2] = i1;
  }

  // 3. Textures
  const texCount = r.readInt32();
  const texturePaths: string[] = [];
  for (let i = 0; i < texCount; i++) {
    texturePaths.push(r.readPMXText(encoding));
  }

  // 4. Materials
  const materialCount = r.readInt32();
  const materials: THREE.Material[] = [];
  const parts: ModelPartInfo[] = [];
  const originalMaterials = new Map<THREE.Material, any>();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));

  let faceOffset = 0;
  for (let m = 0; m < materialCount; m++) {
    const matNameJp = r.readPMXText(encoding);
    const matNameEn = r.readPMXText(encoding);
    const dr = r.readFloat32();
    const dg = r.readFloat32();
    const db = r.readFloat32();
    const da = r.readFloat32();
    const sr = r.readFloat32();
    const sg = r.readFloat32();
    const sb = r.readFloat32();
    const shininess = r.readFloat32();
    const ar = r.readFloat32();
    const ag = r.readFloat32();
    const ab = r.readFloat32();
    const bitFlags = r.readUint8();
    r.offset += 20; // edge color + size

    const texIdx = r.readIndex(textureIndexSize, true);
    r.readIndex(textureIndexSize, true); // sphere tex
    r.readUint8(); // sphere mode
    const toonFlag = r.readUint8();
    if (toonFlag === 0) r.readIndex(textureIndexSize, true);
    else r.readUint8();
    r.readPMXText(encoding); // memo
    const matFaceCount = r.readInt32();

    const texPath = texIdx >= 0 && texIdx < texturePaths.length ? texturePaths[texIdx] : '';
    const map = findStageTexture(texPath, textureMap);
    const doubleSided = (bitFlags & 0x01) !== 0;

    const rawMatName = matNameJp || matNameEn || texPath.split(/[\\/]/).pop()?.replace(/\.[^.]+$/, '') || `Stage Part ${m + 1}`;
    const englishMatName =
      matNameEn && !/[^\x20-\x7E]/.test(matNameEn.trim())
        ? matNameEn.trim()
        : translateMMDName(rawMatName, 'Stage Part', m + 1);

    const { mat, original } = createStageMaterial({
      name: `${rawMatName} ${englishMatName}`,
      dr, dg, db, da, ar, ag, ab, sr, sg, sb, shininess, map, doubleSided,
    });

    originalMaterials.set(mat, original);
    materials.push(mat);
    parts.push({
      id: `stage_part_${m}`,
      materialIndex: m,
      meshIndex: 0,
      rawName: rawMatName,
      name: englishMatName,
      category: classifyPartCategory(rawMatName, englishMatName),
      visible: true,
    });

    geometry.addGroup(faceOffset, matFaceCount, m);
    faceOffset += matFaceCount;
  }

  // Unused in static stages, kept only if needed
  void materialIndexSize;
  void skinIndices;
  void skinWeights;

  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const mesh = new THREE.Mesh(geometry, materials);
  mesh.layers.set(1);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  const root = new THREE.Group();
  const displayName = translateMMDName(
    (modelNameEn || modelNameJp || fileName).replace(/\.(pmx|pmd|x)$/i, ''),
    'MMD Stage'
  );
  root.name = displayName;
  root.add(mesh);

  return {
    id: `stage_pmx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: displayName,
    source: 'pmx',
    root,
    meshes: [mesh],
    materials,
    parts,
    vertexCount,
    triangleCount: Math.floor(indexCount / 3),
    posX: 0,
    posY: 0,
    posZ: 0,
    rotationY: 0,
    scale: 1.0,
    visible: true,
    hideDefaultFloor: true,
    hideDefaultGrid: false,
    stageShadows: true,
    originalMaterials,
  };
}

function parseStagePMD(
  buffer: ArrayBuffer,
  fileName: string,
  textureMap: Map<string, THREE.Texture>
): LoadedMMDStage {
  const r = new BinaryReader(buffer);
  r.offset = 3; // "Pmd"
  r.readFloat32();
  const modelName = r.readShiftJisFixed(20);
  r.readShiftJisFixed(256);

  const vertexCount = r.readUint32();
  const positions = new Float32Array(vertexCount * 3);
  const normals = new Float32Array(vertexCount * 3);
  const uvs = new Float32Array(vertexCount * 2);

  for (let i = 0; i < vertexCount; i++) {
    positions[i * 3] = r.readFloat32() * MMD_SCALE;
    positions[i * 3 + 1] = r.readFloat32() * MMD_SCALE;
    positions[i * 3 + 2] = -r.readFloat32() * MMD_SCALE;
    normals[i * 3] = r.readFloat32();
    normals[i * 3 + 1] = r.readFloat32();
    normals[i * 3 + 2] = -r.readFloat32();
    uvs[i * 2] = r.readFloat32();
    uvs[i * 2 + 1] = 1 - r.readFloat32();
    r.offset += 6; // bone0 + bone1 + weight + edge
  }

  const indexCount = r.readUint32();
  const indices = new Uint32Array(indexCount);
  for (let i = 0; i < indexCount; i += 3) {
    const i0 = r.readUint16();
    const i1 = r.readUint16();
    const i2 = r.readUint16();
    indices[i] = i0;
    indices[i + 1] = i2;
    indices[i + 2] = i1;
  }

  const materialCount = r.readUint32();
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(indices, 1));

  const materials: THREE.Material[] = [];
  const parts: ModelPartInfo[] = [];
  const originalMaterials = new Map<THREE.Material, any>();
  let faceOffset = 0;

  for (let m = 0; m < materialCount; m++) {
    const dr = r.readFloat32();
    const dg = r.readFloat32();
    const db = r.readFloat32();
    const da = r.readFloat32();
    const shininess = r.readFloat32();
    const sr = r.readFloat32();
    const sg = r.readFloat32();
    const sb = r.readFloat32();
    const ar = r.readFloat32();
    const ag = r.readFloat32();
    const ab = r.readFloat32();
    r.offset += 2; // toon + edge
    const matFaceCount = r.readUint32();
    const texFile = r.readShiftJisFixed(20).split('*')[0];
    const map = findStageTexture(texFile, textureMap);

    const rawMatName = texFile.replace(/\.[^.]+$/, '') || `Stage Part ${m + 1}`;
    const englishMatName = translateMMDName(rawMatName, 'Stage Part', m + 1);

    const { mat, original } = createStageMaterial({
      name: `${rawMatName} ${englishMatName}`,
      dr, dg, db, da, ar, ag, ab, sr, sg, sb, shininess, map, doubleSided: true,
    });

    originalMaterials.set(mat, original);
    materials.push(mat);
    parts.push({
      id: `stage_part_${m}`,
      materialIndex: m,
      meshIndex: 0,
      rawName: rawMatName,
      name: englishMatName,
      category: classifyPartCategory(rawMatName, englishMatName),
      visible: true,
    });

    geometry.addGroup(faceOffset, matFaceCount, m);
    faceOffset += matFaceCount;
  }

  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();

  const mesh = new THREE.Mesh(geometry, materials);
  mesh.layers.set(1);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;

  const root = new THREE.Group();
  const displayName = translateMMDName((modelName || fileName).replace(/\.(pmx|pmd|x)$/i, ''), 'MMD Stage');
  root.name = displayName;
  root.add(mesh);

  return {
    id: `stage_pmd_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: displayName,
    source: 'pmd',
    root,
    meshes: [mesh],
    materials,
    parts,
    vertexCount,
    triangleCount: Math.floor(indexCount / 3),
    posX: 0,
    posY: 0,
    posZ: 0,
    rotationY: 0,
    scale: 1.0,
    visible: true,
    hideDefaultFloor: true,
    hideDefaultGrid: false,
    stageShadows: true,
    originalMaterials,
  };
}

/**
 * Lightweight DirectX (.x) text parser for classic community MMD stages & accessories.
 * Supports Frame transforms, Mesh vertices/faces (polygons triangulated via fan),
 * MeshNormals, MeshTextureCoords, and MeshMaterialList (Material + TextureFilename).
 */
function parseStageDirectX(
  buffer: ArrayBuffer,
  fileName: string,
  textureMap: Map<string, THREE.Texture>
): LoadedMMDStage {
  const bytes = new Uint8Array(buffer);
  const headerStr = String.fromCharCode(...bytes.subarray(0, Math.min(16, bytes.length)));
  if (headerStr.includes('bin')) {
    throw new Error(`Binary DirectX (.x) files are not supported yet — please convert "${fileName}" to PMX or text .x in PMXEditor.`);
  }

  // Try UTF-8 first, fallback Shift-JIS for Japanese material/texture paths
  let text = utf8Decoder.decode(bytes);
  if (text.includes('\uFFFD')) {
    text = shiftJisDecoder.decode(bytes);
  }

  // Strip // and # comments
  text = text.replace(/\/\/[^\n\r]*/g, '').replace(/#[^\n\r]*/g, '');

  const root = new THREE.Group();
  const displayName = translateMMDName(fileName.replace(/\.x$/i, ''), 'MMD Stage');
  root.name = displayName;

  const meshes: THREE.Mesh[] = [];
  const allMaterials: THREE.Material[] = [];
  const parts: ModelPartInfo[] = [];
  const originalMaterials = new Map<THREE.Material, any>();
  let totalVertices = 0;
  let totalTriangles = 0;

  // Tokenize braces & blocks safely
  let cursor = 0;
  const skipHeader = text.indexOf('xof');
  if (skipHeader >= 0) {
    const nl = text.indexOf('\n', skipHeader);
    cursor = nl >= 0 ? nl + 1 : 16;
  }

  const readBalancedBlock = (startBraceIdx: number): { content: string; endIdx: number } => {
    let depth = 0;
    let inQuotes = false;
    for (let i = startBraceIdx; i < text.length; i++) {
      const ch = text[i];
      if (ch === '"') inQuotes = !inQuotes;
      if (inQuotes) continue;
      if (ch === '{') depth++;
      else if (ch === '}') {
        depth--;
        if (depth === 0) {
          return { content: text.slice(startBraceIdx + 1, i), endIdx: i + 1 };
        }
      }
    }
    return { content: text.slice(startBraceIdx + 1), endIdx: text.length };
  };

  // Global named materials for {matName} references inside MeshMaterialList
  const namedMaterials = new Map<string, THREE.Material>();

  const parseMaterialBlock = (matBody: string, fallbackName: string): THREE.Material => {
    const nums = matBody
      .replace(/TextureFilename\s*\{[^}]*\}/gi, '')
      .match(/[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/g)
      ?.map(Number) || [];

    const dr = nums[0] ?? 0.85;
    const dg = nums[1] ?? 0.85;
    const db = nums[2] ?? 0.85;
    const da = nums[3] ?? 1.0;
    const shininess = nums[4] ?? 10;
    const sr = nums[5] ?? 0.1;
    const sg = nums[6] ?? 0.1;
    const sb = nums[7] ?? 0.1;
    const er = nums[8] ?? 0;
    const eg = nums[9] ?? 0;
    const eb = nums[10] ?? 0;

    const texMatch = matBody.match(/TextureFilename\s*\{[^}]*"([^"]+)"/i);
    const texPath = texMatch ? texMatch[1].replace(/\\\\/g, '\\') : '';
    const map = findStageTexture(texPath, textureMap);

    const { mat, original } = createStageMaterial({
      name: `${fallbackName} ${texPath}`,
      dr, dg, db, da, ar: er, ag: eg, ab: eb, sr, sg, sb, shininess, map, doubleSided: true,
    });
    originalMaterials.set(mat, original);
    return mat;
  };

  // Pre-scan top-level Material declarations
  const topMatRegex = /Material\s+([A-Za-z0-9_]+)\s*\{/g;
  let mMatch: RegExpExecArray | null;
  while ((mMatch = topMatRegex.exec(text)) !== null) {
    const name = mMatch[1];
    const braceIdx = text.indexOf('{', mMatch.index);
    const { content } = readBalancedBlock(braceIdx);
    namedMaterials.set(name, parseMaterialBlock(content, name));
  }

  // Parse all Mesh blocks
  const meshRegex = /\bMesh\s*(?:[A-Za-z0-9_]+)?\s*\{/g;
  let meshMatch: RegExpExecArray | null;
  let meshCounter = 0;

  while ((meshMatch = meshRegex.exec(text)) !== null) {
    const braceIdx = text.indexOf('{', meshMatch.index);
    const { content } = readBalancedBlock(braceIdx);

    // Strip nested sub-blocks to parse vertex & face header cleanly
    const subBlocks: { type: string; body: string }[] = [];
    let cleanHeader = '';
    let i = 0;
    while (i < content.length) {
      const subMatch = content.slice(i).match(/^\s*([A-Za-z0-9_]+)(?:\s+[A-Za-z0-9_]+)?\s*\{/);
      if (subMatch && subMatch.index !== undefined) {
        const type = subMatch[1];
        const openPos = i + content.slice(i).indexOf('{');
        let depth = 0;
        let inQ = false;
        let closePos = openPos + 1;
        for (let k = openPos; k < content.length; k++) {
          if (content[k] === '"') inQ = !inQ;
          if (inQ) continue;
          if (content[k] === '{') depth++;
          else if (content[k] === '}') {
            depth--;
            if (depth === 0) {
              closePos = k + 1;
              break;
            }
          }
        }
        subBlocks.push({ type, body: content.slice(openPos + 1, closePos - 1) });
        i = closePos;
      } else {
        cleanHeader += content[i];
        i++;
      }
    }

    const tokens = cleanHeader.match(/[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/g)?.map(Number) || [];
    if (tokens.length < 4) continue;

    let tIdx = 0;
    const vCount = Math.floor(tokens[tIdx++]);
    if (vCount <= 0 || tIdx + vCount * 3 >= tokens.length) continue;

    // MMD .x stages at Si=1.0 match 1 unit = 1 MMD unit * MMD_SCALE * 10 (~0.8m) or 0.08m depending on exporter.
    // Standard MMD .x accessory Si=1 scale is 0.8 (10 * 0.08) vs PMX 0.08, so use MMD_SCALE * 10 only if small, else MMD_SCALE.
    const rawVerts: number[] = [];
    let maxCoord = 0;
    for (let v = 0; v < vCount; v++) {
      const vx = tokens[tIdx++];
      const vy = tokens[tIdx++];
      const vz = tokens[tIdx++];
      rawVerts.push(vx, vy, vz);
      maxCoord = Math.max(maxCoord, Math.abs(vx), Math.abs(vy), Math.abs(vz));
    }
    const unitScale = maxCoord < 25 ? MMD_SCALE * 10 : MMD_SCALE;

    const faceCount = Math.floor(tokens[tIdx++] || 0);
    const triPos: number[] = [];
    const triUv: number[] = [];
    const triNormal: number[] = [];
    const triMatIds: number[] = [];

    // Parse sub-blocks: UVs, Normals, Materials
    let uvCoords: number[] = [];
    let normVecs: number[] = [];
    let normFaceIndices: number[][] = [];
    let faceMatList: number[] = [];
    const meshMaterials: THREE.Material[] = [];

    for (const sub of subBlocks) {
      if (sub.type === 'MeshTextureCoords') {
        const uvNums = sub.body.match(/[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/g)?.map(Number) || [];
        const uvCnt = Math.floor(uvNums[0] || 0);
        uvCoords = uvNums.slice(1, 1 + uvCnt * 2);
      } else if (sub.type === 'MeshNormals') {
        const nNums = sub.body.match(/[-+]?\d*\.?\d+(?:[eE][-+]?\d+)?/g)?.map(Number) || [];
        let ni = 0;
        const nCnt = Math.floor(nNums[ni++] || 0);
        normVecs = nNums.slice(ni, ni + nCnt * 3);
        ni += nCnt * 3;
        const nfCnt = Math.floor(nNums[ni++] || 0);
        for (let f = 0; f < nfCnt && ni < nNums.length; f++) {
          const deg = Math.floor(nNums[ni++] || 0);
          const fArr: number[] = [];
          for (let d = 0; d < deg && ni < nNums.length; d++) fArr.push(Math.floor(nNums[ni++]));
          normFaceIndices.push(fArr);
        }
      } else if (sub.type === 'MeshMaterialList') {
        // Split header numbers from inline Material {} or {namedMat}
        const mBody = sub.body;
        const firstMatPos = mBody.search(/Material\s*\{|\{[A-Za-z0-9_]+\}/);
        const listHeader = firstMatPos >= 0 ? mBody.slice(0, firstMatPos) : mBody;
        const lNums = listHeader.match(/\d+/g)?.map(Number) || [];
        const numFaces = lNums[1] || 0;
        faceMatList = lNums.slice(2, 2 + numFaces);

        const rest = firstMatPos >= 0 ? mBody.slice(firstMatPos) : '';
        let rIdx = 0;
        while (rIdx < rest.length) {
          const inlineMatch = rest.slice(rIdx).match(/^\s*Material(?:\s+[A-Za-z0-9_]+)?\s*\{/);
          const refMatch = rest.slice(rIdx).match(/^\s*\{([A-Za-z0-9_]+)\}/);
          if (inlineMatch) {
            const openP = rIdx + rest.slice(rIdx).indexOf('{');
            let d = 0, inQ = false, closeP = openP + 1;
            for (let k = openP; k < rest.length; k++) {
              if (rest[k] === '"') inQ = !inQ;
              if (inQ) continue;
              if (rest[k] === '{') d++;
              else if (rest[k] === '}') {
                d--;
                if (d === 0) { closeP = k + 1; break; }
              }
            }
            const mat = parseMaterialBlock(rest.slice(openP + 1, closeP - 1), `StageMat_${meshMaterials.length + 1}`);
            meshMaterials.push(mat);
            rIdx = closeP;
          } else if (refMatch) {
            const refName = refMatch[1];
            meshMaterials.push(namedMaterials.get(refName) || new THREE.MeshStandardMaterial({ color: 0xcccccc, side: THREE.DoubleSide }));
            rIdx += refMatch[0].length;
          } else {
            rIdx++;
          }
        }
      }
    }

    if (meshMaterials.length === 0) {
      meshMaterials.push(new THREE.MeshStandardMaterial({ color: 0xcccccc, side: THREE.DoubleSide }));
    }

    const pushVertex = (vIdx: number, nIdx?: number) => {
      const px = (rawVerts[vIdx * 3] || 0) * unitScale;
      const py = (rawVerts[vIdx * 3 + 1] || 0) * unitScale;
      const pz = -(rawVerts[vIdx * 3 + 2] || 0) * unitScale;
      triPos.push(px, py, pz);

      if (uvCoords.length >= (vIdx + 1) * 2) {
        triUv.push(uvCoords[vIdx * 2], 1.0 - uvCoords[vIdx * 2 + 1]);
      } else {
        triUv.push(0, 0);
      }

      if (nIdx !== undefined && normVecs.length >= (nIdx + 1) * 3) {
        triNormal.push(normVecs[nIdx * 3], normVecs[nIdx * 3 + 1], -normVecs[nIdx * 3 + 2]);
      }
    };

    for (let f = 0; f < faceCount && tIdx < tokens.length; f++) {
      const deg = Math.floor(tokens[tIdx++] || 0);
      if (deg < 3 || tIdx + deg > tokens.length) {
        tIdx += Math.max(0, deg);
        continue;
      }
      const fIndices: number[] = [];
      for (let d = 0; d < deg; d++) fIndices.push(Math.floor(tokens[tIdx++]));
      const fNorms = normFaceIndices[f];
      const matId = Math.min(meshMaterials.length - 1, Math.max(0, faceMatList[f] ?? faceMatList[0] ?? 0));

      // Triangulate polygon via fan and flip winding for Z inversion
      for (let k = 1; k < deg - 1; k++) {
        pushVertex(fIndices[0], fNorms?.[0]);
        pushVertex(fIndices[k + 1], fNorms?.[k + 1]);
        pushVertex(fIndices[k], fNorms?.[k]);
        triMatIds.push(matId);
      }
    }

    if (triPos.length === 0) continue;

    // Group triangles by material for draw-call batching
    const bucketIndices: number[][] = meshMaterials.map(() => []);
    for (let t = 0; t < triMatIds.length; t++) {
      bucketIndices[triMatIds[t]].push(t);
    }

    const orderedPos = new Float32Array(triPos.length);
    const orderedUv = new Float32Array(triUv.length);
    const hasNormals = triNormal.length === triPos.length;
    const orderedNorm = hasNormals ? new Float32Array(triNormal.length) : null;

    const geo = new THREE.BufferGeometry();
    let writeTri = 0;
    const activeMats: THREE.Material[] = [];

    bucketIndices.forEach((tris, matIdx) => {
      if (tris.length === 0) return;
      const groupStart = writeTri * 3;
      const groupCount = tris.length * 3;
      for (const t of tris) {
        for (let corner = 0; corner < 3; corner++) {
          const srcV = t * 3 + corner;
          const dstV = writeTri * 3 + corner;
          orderedPos[dstV * 3] = triPos[srcV * 3];
          orderedPos[dstV * 3 + 1] = triPos[srcV * 3 + 1];
          orderedPos[dstV * 3 + 2] = triPos[srcV * 3 + 2];
          orderedUv[dstV * 2] = triUv[srcV * 2];
          orderedUv[dstV * 2 + 1] = triUv[srcV * 2 + 1];
          if (orderedNorm) {
            orderedNorm[dstV * 3] = triNormal[srcV * 3];
            orderedNorm[dstV * 3 + 1] = triNormal[srcV * 3 + 1];
            orderedNorm[dstV * 3 + 2] = triNormal[srcV * 3 + 2];
          }
        }
        writeTri++;
      }
      geo.addGroup(groupStart, groupCount, activeMats.length);
      const mat = meshMaterials[matIdx];
      activeMats.push(mat);
      allMaterials.push(mat);
      parts.push({
        id: `stage_x_part_${meshCounter}_${matIdx}`,
        materialIndex: allMaterials.length - 1,
        meshIndex: meshCounter,
        rawName: `Stage Mesh ${meshCounter + 1}-${matIdx + 1}`,
        name: `Stage Part ${parts.length + 1}`,
        category: 'clothing',
        visible: true,
      });
    });

    geo.setAttribute('position', new THREE.BufferAttribute(orderedPos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(orderedUv, 2));
    if (orderedNorm) {
      geo.setAttribute('normal', new THREE.BufferAttribute(orderedNorm, 3));
    } else {
      geo.computeVertexNormals();
    }
    geo.computeBoundingBox();
    geo.computeBoundingSphere();

    const m = new THREE.Mesh(geo, activeMats);
    m.layers.set(1);
    m.castShadow = false;
    m.receiveShadow = true;
    m.frustumCulled = false;

    root.add(m);
    meshes.push(m);
    totalVertices += orderedPos.length / 3;
    totalTriangles += writeTri;
    meshCounter++;
  }

  if (meshes.length === 0) {
    throw new Error(`No renderable Mesh geometry found in "${fileName}".`);
  }

  return {
    id: `stage_x_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name: displayName,
    source: 'custom',
    root,
    meshes,
    materials: allMaterials,
    parts,
    vertexCount: totalVertices,
    triangleCount: totalTriangles,
    posX: 0,
    posY: 0,
    posZ: 0,
    rotationY: 0,
    scale: 1.0,
    visible: true,
    hideDefaultFloor: true,
    hideDefaultGrid: false,
    stageShadows: true,
    originalMaterials,
  };
}
