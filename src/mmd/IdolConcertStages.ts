import * as THREE from 'three';
import { LoadedMMDStage, ModelPartInfo } from '../types';

type OriginalMatEntry = {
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

export interface StageBuilder {
  root: THREE.Group;
  registerMesh: (mesh: THREE.Mesh, mat: THREE.Material, partLabel?: string, parentGroup?: THREE.Group) => void;
  addSpot: (
    color: number,
    intensity: number,
    distance: number,
    angle: number,
    pos: [number, number, number],
    target: [number, number, number]
  ) => void;
  addPoint: (color: number, intensity: number, distance: number, pos: [number, number, number]) => void;
  build: () => LoadedMMDStage;
}

export function createStageBuilder(id: string, name: string): StageBuilder {
  const root = new THREE.Group();
  root.name = name;

  const meshes: THREE.Mesh[] = [];
  const materials: THREE.Material[] = [];
  const matSet = new Set<THREE.Material>();
  const originalMaterials = new Map<THREE.Material, OriginalMatEntry>();
  const parts: ModelPartInfo[] = [];
  const partNames = new Set<string>();

  let vertexCount = 0;
  let triangleCount = 0;

  const registerMesh = (mesh: THREE.Mesh, mat: THREE.Material, partLabel?: string, parentGroup?: THREE.Group) => {
    mesh.layers.set(1);
    mesh.receiveShadow = true;
    mesh.castShadow = false;
    meshes.push(mesh);
    if (!matSet.has(mat)) {
      matSet.add(mat);
      materials.push(mat);
      if ((mat as THREE.MeshStandardMaterial).color) {
        const std = mat as THREE.MeshStandardMaterial;
        originalMaterials.set(mat, {
          color: std.color.clone(),
          map: std.map || null,
          emissive: std.emissive ? std.emissive.clone() : new THREE.Color(0, 0, 0),
          transparent: std.transparent,
          opacity: std.opacity,
          alphaTest: std.alphaTest,
          side: std.side,
          roughness: std.roughness ?? 0.5,
          metalness: std.metalness ?? 0.5,
        });
      }
    }

    const posAttr = mesh.geometry.getAttribute('position');
    const instances = (mesh as THREE.InstancedMesh).isInstancedMesh
      ? (mesh as THREE.InstancedMesh).count
      : 1;
    if (posAttr) {
      vertexCount += posAttr.count * instances;
      const idxAttr = mesh.geometry.getIndex();
      triangleCount += (idxAttr ? idxAttr.count / 3 : posAttr.count / 3) * instances;
    }

    if (partLabel && !partNames.has(partLabel)) {
      partNames.add(partLabel);
      const mIdx = materials.indexOf(mat);
      parts.push({
        id: partLabel.toLowerCase().replace(/[^a-z0-9]+/g, '_'),
        materialIndex: Math.max(0, mIdx),
        meshIndex: meshes.length - 1,
        rawName: partLabel,
        name: partLabel,
        category: 'clothing',
        visible: true,
      });
    }

    if (parentGroup) {
      if (parentGroup.parent !== root) {
        root.add(parentGroup);
      }
      parentGroup.add(mesh);
    } else {
      root.add(mesh);
    }
  };

  const addSpot = (
    color: number,
    intensity: number,
    distance: number,
    angle: number,
    pos: [number, number, number],
    target: [number, number, number]
  ) => {
    const spot = new THREE.SpotLight(color, intensity, distance, angle, 0.45, 1.2);
    spot.position.set(pos[0], pos[1], pos[2]);
    spot.target.position.set(target[0], target[1], target[2]);
    spot.layers.set(1);
    spot.castShadow = false;
    root.add(spot);
    root.add(spot.target);
  };

  const addPoint = (color: number, intensity: number, distance: number, pos: [number, number, number]) => {
    const pt = new THREE.PointLight(color, intensity, distance, 1.4);
    pt.position.set(pos[0], pos[1], pos[2]);
    pt.layers.set(1);
    pt.castShadow = false;
    root.add(pt);
  };

  const build = (): LoadedMMDStage => ({
    id,
    name,
    source: 'builtin',
    root,
    meshes,
    materials,
    parts,
    vertexCount: Math.round(vertexCount),
    triangleCount: Math.round(triangleCount),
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
  });

  return { root, registerMesh, addSpot, addPoint, build };
}

export function makeCanvasPair(
  size: number,
  draw: (dCtx: CanvasRenderingContext2D, eCtx: CanvasRenderingContext2D, s: number) => void
): { diffuse: THREE.CanvasTexture; emissive: THREE.CanvasTexture } {
  const dCanvas = document.createElement('canvas');
  dCanvas.width = size;
  dCanvas.height = size;
  const dCtx = dCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = size;
  eCanvas.height = size;
  const eCtx = eCanvas.getContext('2d')!;

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  draw(dCtx, eCtx, size);

  const diffuse = new THREE.CanvasTexture(dCanvas);
  diffuse.colorSpace = THREE.SRGBColorSpace;
  diffuse.generateMipmaps = true;

  const emissive = new THREE.CanvasTexture(eCanvas);
  emissive.generateMipmaps = true;

  return { diffuse, emissive };
}

export function neonOverlayMat(color: number, opacity = 0.94): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color,
    side: THREE.FrontSide,
    transparent: opacity < 1,
    opacity,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
}

// ============================================================================
// 2. SAKURA SHRINE PAVILION (Traditional Japanese Vermilion Torii & Lanterns)
// ============================================================================
export function createSakuraShrineStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_sakura_shrine', 'Sakura Shrine Pavilion');

  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#2d1c19';
    d.fillRect(0, 0, s, s);
    // Hinoki wooden deck planks
    for (let y = 0; y < s; y += 32) {
      d.fillStyle = (y / 32) % 2 === 0 ? '#38221e' : '#2f1c18';
      d.fillRect(0, y, s, 30);
      d.fillStyle = '#1b0f0d';
      d.fillRect(0, y + 30, s, 2);
    }
    // Central cherry blossom kamon crest
    const cx = s / 2;
    const cy = s / 2;
    for (let i = 0; i < 5; i++) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * 68;
      const py = cy + Math.sin(a) * 68;
      [d, e].forEach((ctx) => {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, 0, 42, 24, 0, 0, Math.PI * 2);
        ctx.fillStyle = ctx === d ? 'rgba(255,150,190,0.45)' : 'rgba(255,120,175,0.7)';
        ctx.fill();
        ctx.strokeStyle = '#ff9ecb';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
      });
    }
    // Scattered drifting petals on the floor
    for (let p = 0; p < 34; p++) {
      const ang = p * 2.399;
      const dist = 115 + ((p * 37) % 125);
      const px = cx + Math.cos(ang) * dist;
      const py = cy + Math.sin(ang) * dist;
      d.fillStyle = '#ffb3d1';
      e.fillStyle = '#ff85b8';
      [d, e].forEach((ctx) => {
        ctx.beginPath();
        ctx.ellipse(px, py, 7, 3.5, ang, 0, Math.PI * 2);
        ctx.fill();
      });
    }
    // Vermilion & gold border frame
    [d, e].forEach((ctx) => {
      ctx.strokeStyle = '#e63946';
      ctx.lineWidth = 10;
      ctx.strokeRect(12, 12, s - 24, s - 24);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 3;
      ctx.strokeRect(24, 24, s - 48, s - 48);
    });
  });

  // Lower stone shrine base (top at Y = -0.10)
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x3b3538, roughness: 0.78, metalness: 0.08 });
  const baseStone = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.24, 9.2), stoneMat);
  baseStone.position.set(0, -0.22, -0.8);
  b.registerMesh(baseStone, stoneMat, 'Shrine Stone Base');

  // Wooden main pavilion deck (top at Y = 0.0, bottom seated cleanly inside stone base)
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffb3d1),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.45,
    roughness: 0.36,
    metalness: 0.12,
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.12, 7.2), deckMat);
  deck.position.set(0, -0.06, -0.8);
  b.registerMesh(deck, deckMat, 'Hinoki Deck');

  // Red shrine bridge walkway extending forward (no overlap: starts at Z = 2.8)
  const bridgeMat = new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.42, metalness: 0.15 });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 3.6), bridgeMat);
  bridge.position.set(0, -0.06, 4.6);
  b.registerMesh(bridge, bridgeMat, 'Bridge Walkway');

  // Railings on bridge
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xf4c44e, roughness: 0.28, metalness: 0.78 });
  [-1.02, 1.02].forEach((rx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 3.5), bridgeMat);
    rail.position.set(rx, 0.46, 4.6);
    b.registerMesh(rail, bridgeMat);
    [3.0, 4.6, 6.2].forEach((rz) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.52, 8), bridgeMat);
      post.position.set(rx, 0.26, rz);
      b.registerMesh(post, bridgeMat);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), goldTrimMat);
      cap.position.set(rx, 0.55, rz);
      b.registerMesh(cap, goldTrimMat);
    });
  });

  // Grand Vermilion Torii Gate framing backstage
  const toriiZ = -3.9;
  [-2.5, 2.5].forEach((tx) => {
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.24, 4.6, 14), bridgeMat);
    pillar.position.set(tx, 2.3, toriiZ);
    b.registerMesh(pillar, bridgeMat, 'Torii Gate');

    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.45, 14), stoneMat);
    plinth.position.set(tx, 0.225, toriiZ);
    b.registerMesh(plinth, stoneMat);
  });
  // Kasagi & Nuki beams
  const nukiBeam = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.22, 0.22), bridgeMat);
  nukiBeam.position.set(0, 3.65, toriiZ);
  b.registerMesh(nukiBeam, bridgeMat);

  const darkCapMat = new THREE.MeshStandardMaterial({ color: 0x1b161b, roughness: 0.45, metalness: 0.25 });
  const kasagiBeam = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.28, 0.36), bridgeMat);
  kasagiBeam.position.set(0, 4.55, toriiZ);
  b.registerMesh(kasagiBeam, bridgeMat);
  const kasagiRoof = new THREE.Mesh(new THREE.BoxGeometry(7.9, 0.12, 0.42), darkCapMat);
  kasagiRoof.position.set(0, 4.75, toriiZ);
  b.registerMesh(kasagiRoof, darkCapMat);
  const centerPlaque = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.75, 0.26), darkCapMat);
  centerPlaque.position.set(0, 4.1, toriiZ);
  b.registerMesh(centerPlaque, darkCapMat);

  // Flanking Glowing Paper Lanterns (Chochin)
  const lanternMat = new THREE.MeshBasicMaterial({ color: 0xffc875 });
  [
    [-4.1, -2.5],
    [4.1, -2.5],
    [-4.1, 1.4],
    [4.1, 1.4],
  ].forEach(([lx, lz]) => {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 2.7, 8), darkCapMat);
    stand.position.set(lx, 1.35, lz);
    b.registerMesh(stand, darkCapMat, 'Chochin Lanterns');
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.06, 0.06), darkCapMat);
    arm.position.set(lx + (lx < 0 ? 0.22 : -0.22), 2.65, lz);
    b.registerMesh(arm, darkCapMat);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), lanternMat);
    globe.scale.set(0.85, 1.25, 0.85);
    globe.position.set(lx + (lx < 0 ? 0.42 : -0.42), 2.32, lz);
    b.registerMesh(globe, lanternMat);
  });

  b.addSpot(0xffd6e7, 2.9, 22, Math.PI * 0.45, [0, 7.2, -0.5], [0, 0, -0.5]);
  b.addPoint(0xffaa55, 1.8, 12, [0, 2.8, -3.5]);

  return b.build();
}

// ============================================================================
// 3. PRISM CRYSTAL CATHEDRAL (Hexagonal Faceted Dais & Giant Quartz Spires)
// ============================================================================
export function createPrismCrystalStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_prism_crystal', 'Prism Crystal Cathedral');

  const tex = makeCanvasPair(512, (d, e, s) => {
    const grad = d.createRadialGradient(s / 2, s / 2, 15, s / 2, s / 2, s / 2);
    grad.addColorStop(0, '#2a3763');
    grad.addColorStop(0.55, '#1b2244');
    grad.addColorStop(1, '#0f1328');
    d.fillStyle = grad;
    d.fillRect(0, 0, s, s);

    const cx = s / 2;
    const cy = s / 2;
    // Concentric prism hex polygons
    [70, 125, 185, 240].forEach((r, idx) => {
      const col = idx % 2 === 0 ? '#7df9ff' : '#d896ff';
      [d, e].forEach((ctx) => {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i * Math.PI) / 3;
          const x = cx + Math.cos(a) * r;
          const y = cy + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = col;
        ctx.lineWidth = idx === 1 ? 4 : 2.2;
        ctx.stroke();
      });
    });
    // Prism facet spokes
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      [d, e].forEach((ctx) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * 240, cy + Math.sin(a) * 240);
        ctx.strokeStyle = 'rgba(125,249,255,0.65)';
        ctx.lineWidth = 2;
        ctx.stroke();
      });
    }
  });

  // Outer hexagonal crystal tier (top at Y = -0.08)
  const outerMat = new THREE.MeshStandardMaterial({
    color: 0x263259,
    roughness: 0.18,
    metalness: 0.45,
  });
  const outerHex = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.7, 0.22, 6), outerMat);
  outerHex.position.y = -0.19;
  b.registerMesh(outerHex, outerMat, 'Outer Prism Base');

  // Center faceted luminous hex dais (top at Y = 0.0)
  const centerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xbce8ff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.72,
    roughness: 0.14,
    metalness: 0.3,
  });
  const centerHex = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.9, 0.08, 6), centerMat);
  centerHex.position.y = -0.04;
  b.registerMesh(centerHex, centerMat, 'Prism Dais');

  // Neon cyan crystal trim ring around center hex
  const hexTrim = new THREE.Mesh(new THREE.RingGeometry(4.48, 4.62, 6), neonOverlayMat(0x7df9ff));
  hexTrim.rotation.x = -Math.PI / 2;
  hexTrim.rotation.z = Math.PI / 6;
  hexTrim.position.y = 0.004;
  b.registerMesh(hexTrim, hexTrim.material as THREE.Material);

  // Giant Faceted Quartz Crystal Spires arranged in crescent behind idol
  const crystalMatA = new THREE.MeshStandardMaterial({
    color: 0x7df9ff,
    emissive: new THREE.Color(0x1f6b99),
    emissiveIntensity: 0.65,
    roughness: 0.12,
    metalness: 0.35,
    flatShading: true,
  });
  const crystalMatB = new THREE.MeshStandardMaterial({
    color: 0xe0aaff,
    emissive: new THREE.Color(0x5b248c),
    emissiveIntensity: 0.65,
    roughness: 0.14,
    metalness: 0.35,
    flatShading: true,
  });

  const spireSpecs: Array<{ x: number; z: number; h: number; r: number; tiltZ: number; tiltX: number; b: boolean }> = [
    { x: -5.4, z: -2.4, h: 4.2, r: 0.55, tiltZ: 0.18, tiltX: 0.08, b: false },
    { x: -3.8, z: -4.2, h: 5.8, r: 0.68, tiltZ: 0.1, tiltX: 0.12, b: true },
    { x: -1.8, z: -5.0, h: 6.4, r: 0.72, tiltZ: 0.05, tiltX: 0.15, b: false },
    { x: 0.0, z: -5.4, h: 7.2, r: 0.85, tiltZ: 0.0, tiltX: 0.12, b: true },
    { x: 1.8, z: -5.0, h: 6.4, r: 0.72, tiltZ: -0.05, tiltX: 0.15, b: false },
    { x: 3.8, z: -4.2, h: 5.8, r: 0.68, tiltZ: -0.1, tiltX: 0.12, b: true },
    { x: 5.4, z: -2.4, h: 4.2, r: 0.55, tiltZ: -0.18, tiltX: 0.08, b: false },
  ];

  spireSpecs.forEach((sp) => {
    const mat = sp.b ? crystalMatB : crystalMatA;
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(sp.r * 0.7, sp.r, sp.h * 0.78, 6), mat);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(sp.r * 0.7, sp.h * 0.22, 6), mat);
    const grp = new THREE.Group();
    shaft.position.y = sp.h * 0.39;
    tip.position.y = sp.h * 0.89;
    grp.position.set(sp.x, -0.08, sp.z);
    grp.rotation.set(sp.tiltX, 0, sp.tiltZ);
    b.registerMesh(shaft, mat, 'Crystal Spires', grp);
    b.registerMesh(tip, mat, undefined, grp);
  });

  // Overhead Floating Diamond Prism Halo
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xa5f3fc });
  const haloRing = new THREE.Mesh(new THREE.TorusGeometry(3.8, 0.06, 6, 6), haloMat);
  haloRing.rotation.x = Math.PI * 0.42;
  haloRing.position.set(0, 5.2, -1.6);
  b.registerMesh(haloRing, haloMat, 'Floating Crystal Halo');

  b.addSpot(0xd8f3ff, 3.1, 24, Math.PI * 0.46, [0, 7.6, 0.5], [0, 0, 0]);
  b.addPoint(0xc77dff, 2.0, 14, [0, 3.2, -3.8]);

  return b.build();
}

// ============================================================================
// 4. STARLIGHT SKYSCRAPER ROOFTOP (Tokyo Night Helipad & Neon City Skyline)
// ============================================================================
export function createStarlightRooftopStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_starlight_rooftop', 'Starlight Rooftop Live');

  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#202634';
    d.fillRect(0, 0, s, s);
    // Concrete expansion grid lines
    d.strokeStyle = '#151a24';
    d.lineWidth = 3;
    for (let i = 64; i < s; i += 64) {
      d.beginPath();
      d.moveTo(i, 0);
      d.lineTo(i, s);
      d.stroke();
      d.beginPath();
      d.moveTo(0, i);
      d.lineTo(s, i);
      d.stroke();
    }
    const cx = s / 2;
    const cy = s / 2;
    // Glowing Helipad & Star Emblem
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 175, 0, Math.PI * 2);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 8;
      ctx.stroke();

      ctx.setLineDash([20, 14]);
      ctx.beginPath();
      ctx.arc(cx, cy, 148, 0, Math.PI * 2);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.setLineDash([]);

      // 4-point star emblem at center
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const r = i % 2 === 0 ? 78 : 26;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 4;
      ctx.stroke();
    });
  });

  // Main Concrete Rooftop Slab (top at Y = -0.06)
  const slabMat = new THREE.MeshStandardMaterial({ color: 0x1b202c, roughness: 0.75, metalness: 0.18 });
  const slab = new THREE.Mesh(new THREE.BoxGeometry(13.0, 0.32, 11.0), slabMat);
  slab.position.set(0, -0.22, -0.5);
  b.registerMesh(slab, slabMat, 'Rooftop Concrete');

  // Raised Circular Helipad Performance Disc (top at Y = 0.0)
  const padMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.58,
    roughness: 0.45,
    metalness: 0.2,
  });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.0, 0.06, 36), padMat);
  pad.position.set(0, -0.03, 0);
  b.registerMesh(pad, padMat, 'Helipad Stage');

  // Industrial Steel Guardrails along rear & sides
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.85 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff3b5c });
  const railBack = new THREE.Mesh(new THREE.BoxGeometry(12.6, 0.06, 0.06), steelMat);
  railBack.position.set(0, 0.82, -5.85);
  b.registerMesh(railBack, steelMat, 'Safety Railings');
  for (let x = -6.0; x <= 6.0; x += 2.0) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.9, 6), steelMat);
    post.position.set(x, 0.39, -5.85);
    b.registerMesh(post, steelMat);
  }

  // Distant Skyscraper Skyline Silhouettes with Illuminated Window Grids behind the rooftop
  const bldgTex = makeCanvasPair(256, (d, e, s) => {
    d.fillStyle = '#0e131f';
    d.fillRect(0, 0, s, s);
    for (let y = 16; y < s - 12; y += 20) {
      for (let x = 14; x < s - 14; x += 20) {
        if ((x * 7 + y * 13) % 5 !== 0) {
          const lit = (x + y) % 3 === 0 ? '#38bdf8' : '#fde047';
          d.fillStyle = lit;
          e.fillStyle = lit;
          d.fillRect(x, y, 10, 10);
          e.fillRect(x, y, 10, 10);
        }
      }
    }
  });
  const skylineMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: bldgTex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: bldgTex.emissive,
    emissiveIntensity: 0.65,
    roughness: 0.5,
  });
  const towers = [
    [-9.5, -11.0, 2.6, 12.0],
    [-6.2, -12.5, 3.0, 15.5],
    [-2.6, -13.0, 2.4, 11.0],
    [1.2, -13.5, 3.2, 16.5],
    [5.0, -12.0, 2.8, 13.5],
    [8.8, -11.0, 2.5, 10.5],
  ];
  towers.forEach(([tx, tz, tw, th]) => {
    const tower = new THREE.Mesh(new THREE.BoxGeometry(tw, th, tw), skylineMat);
    tower.position.set(tx, th * 0.5 - 4.0, tz);
    b.registerMesh(tower, skylineMat, 'City Skyline');
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), beaconMat);
    beacon.position.set(tx, th - 3.85, tz);
    b.registerMesh(beacon, beaconMat);
  });

  b.addSpot(0xe0f2fe, 2.8, 22, Math.PI * 0.44, [0, 7.2, 1.0], [0, 0, 0]);
  b.addSpot(0xf472b6, 2.2, 20, Math.PI * 0.4, [-4.5, 5.2, -4.5], [0, 0.8, 0]);

  return b.build();
}

// ============================================================================
// 5. NEON SHIBUYA STREET LIVE (Asphalt Crosswalk & Stacked Neon Signboards)
// ============================================================================
export function createNeonShibuyaStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_neon_shibuya', 'Neon Shibuya Street');

  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#191b22';
    d.fillRect(0, 0, s, s);
    // Asphalt speckle noise
    for (let i = 0; i < 600; i++) {
      d.fillStyle = i % 2 === 0 ? '#242733' : '#12141a';
      d.fillRect((i * 73) % s, (i * 139) % s, 3, 3);
    }
    // Shibuya diagonal crosswalk zebra stripes
    for (let x = 56; x < s - 56; x += 68) {
      d.fillStyle = '#e2e8f0';
      d.fillRect(x, 120, 36, s - 240);
      e.fillStyle = 'rgba(0,245,255,0.22)';
      e.fillRect(x, 120, 36, s - 240);
    }
    // Electric street curb glow lines
    [d, e].forEach((ctx) => {
      ctx.fillStyle = '#ff6b00';
      ctx.fillRect(20, 36, s - 40, 12);
      ctx.fillStyle = '#00f5ff';
      ctx.fillRect(20, s - 48, s - 40, 12);
    });
  });

  // Street asphalt deck (top at Y = 0.0)
  const streetMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.45,
    roughness: 0.55,
    metalness: 0.15,
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.24, 9.2), streetMat);
  deck.position.set(0, -0.12, -0.6);
  b.registerMesh(deck, streetMat, 'Shibuya Crosswalk');

  // Vertical Neon Street Signboards & Scaffolding Truss
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x262a36, roughness: 0.4, metalness: 0.8 });
  const signColors = [0xff2a85, 0x00f5ff, 0xffae00, 0x7cff00];
  const signPositions: Array<[number, number, number, number, number]> = [
    [-4.8, 2.2, -3.8, 0.9, 3.6],
    [-2.9, 2.8, -4.4, 1.4, 2.2],
    [2.9, 2.8, -4.4, 1.4, 2.2],
    [4.8, 2.2, -3.8, 0.9, 3.6],
  ];
  signPositions.forEach(([sx, sy, sz, sw, sh], idx) => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(sw + 0.16, sh + 0.16, 0.22), frameMat);
    housing.position.set(sx, sy, sz);
    b.registerMesh(housing, frameMat, 'Neon Signboards');

    const signMat = new THREE.MeshBasicMaterial({ color: signColors[idx % signColors.length] });
    const face = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), signMat);
    face.position.set(sx, sy, sz + 0.12);
    b.registerMesh(face, signMat);
  });

  // Center Wide LED Street Banner
  const bannerMat = new THREE.MeshBasicMaterial({ color: 0x16a3ff });
  const bannerBacking = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.4, 0.22), frameMat);
  bannerBacking.position.set(0, 2.4, -4.5);
  b.registerMesh(bannerBacking, frameMat, 'Main Billboard');
  const bannerScreen = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 2.1), bannerMat);
  bannerScreen.position.set(0, 2.4, -4.38);
  b.registerMesh(bannerScreen, bannerMat);

  // Side Speaker Stacks
  const spkMat = new THREE.MeshStandardMaterial({ color: 0x12141b, roughness: 0.65, metalness: 0.3 });
  const coneMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.3, metalness: 0.7 });
  [-4.4, 4.4].forEach((sx) => {
    const stack = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.8, 0.9), spkMat);
    stack.position.set(sx, 0.9, -1.6);
    b.registerMesh(stack, spkMat, 'Street Speakers');
    [0.5, 1.3].forEach((cy) => {
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.36, 0.08, 16), coneMat);
      cone.rotation.x = Math.PI / 2;
      cone.position.set(sx, cy, -1.14);
      b.registerMesh(cone, coneMat);
    });
  });

  b.addSpot(0xffffff, 2.9, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  b.addPoint(0xff4fd8, 1.9, 12, [-3.0, 2.5, -2.5]);
  b.addPoint(0x00f5ff, 1.9, 12, [3.0, 2.5, -2.5]);

  return b.build();
}

// ============================================================================
// 6. GALAXY ORBITAL PLATFORM (Cosmic Saucer & Tilted Planetary Gyro Rings)
// ============================================================================
export function createGalaxyOrbitStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_galaxy_orbit', 'Galaxy Orbital Platform');

  const tex = makeCanvasPair(512, (d, e, s) => {
    const grad = d.createRadialGradient(s / 2, s / 2, 10, s / 2, s / 2, s / 2);
    grad.addColorStop(0, '#2e1a5e');
    grad.addColorStop(0.55, '#18143b');
    grad.addColorStop(1, '#0b0a1f');
    d.fillStyle = grad;
    d.fillRect(0, 0, s, s);

    const cx = s / 2;
    const cy = s / 2;
    // Starfield sparkles
    for (let i = 0; i < 120; i++) {
      const x = (i * 197 + 31) % s;
      const y = (i * 263 + 47) % s;
      const r = i % 7 === 0 ? 2.6 : 1.2;
      const col = i % 3 === 0 ? '#a855f7' : i % 2 === 0 ? '#38bdf8' : '#ffffff';
      d.fillStyle = col;
      e.fillStyle = col;
      d.fillRect(x, y, r, r);
      if (i % 3 === 0) e.fillRect(x, y, r, r);
    }
    // Zodiac / Orbital Rings
    [80, 155, 225].forEach((r, idx) => {
      [d, e].forEach((ctx) => {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 1 ? '#c084fc' : '#38bdf8';
        ctx.lineWidth = 3;
        ctx.stroke();
      });
    });
  });

  // Main Orbital Saucer Disc (top at Y = 0.0)
  const discMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xc084fc),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.35,
  });
  const centerDisc = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 3.8, 0.16, 40), discMat);
  centerDisc.position.y = -0.08;
  b.registerMesh(centerDisc, discMat, 'Orbital Disc');

  // Outer Floating Energy Ring separated by an open void gap (no coplanar overlap!)
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x1e1b4b,
    emissive: new THREE.Color(0x6366f1),
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.65,
  });
  const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.22, 12, 48), ringMat);
  outerHalo.rotation.x = Math.PI / 2;
  outerHalo.position.y = -0.14;
  b.registerMesh(outerHalo, ringMat, 'Outer Energy Ring');

  // 3 Dramatic Tilted Planetary Gyro Rings arcing behind and around stage
  const gyroColors = [0x38bdf8, 0xc084fc, 0xf472b6];
  const gyroTilts: Array<[number, number, number, number]> = [
    [Math.PI * 0.22, 0.35, 0, 5.4],
    [-Math.PI * 0.18, -0.42, 0.3, 6.2],
    [Math.PI * 0.46, 0.12, -0.2, 4.9],
  ];
  gyroTilts.forEach(([rx, ry, rz, rad], idx) => {
    const gMat = new THREE.MeshBasicMaterial({ color: gyroColors[idx] });
    const gRing = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.055, 8, 48), gMat);
    gRing.rotation.set(rx, ry, rz);
    gRing.position.set(0, 2.2, -3.0);
    b.registerMesh(gRing, gMat, 'Planetary Gyro Rings');
  });

  // Floating Planet Spheres on Backdrop
  const moonMat = new THREE.MeshStandardMaterial({
    color: 0x93c5fd,
    emissive: new THREE.Color(0x3b82f6),
    emissiveIntensity: 0.55,
    roughness: 0.3,
  });
  const moon = new THREE.Mesh(new THREE.SphereGeometry(0.85, 20, 16), moonMat);
  moon.position.set(-4.8, 4.4, -5.2);
  b.registerMesh(moon, moonMat, 'Orbital Moons');

  const moon2 = new THREE.Mesh(new THREE.SphereGeometry(0.52, 16, 14), new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    emissive: new THREE.Color(0xdb2777),
    emissiveIntensity: 0.55,
    roughness: 0.3,
  }));
  moon2.position.set(5.2, 3.7, -4.8);
  b.registerMesh(moon2, moon2.material as THREE.Material);

  b.addSpot(0xe0e7ff, 3.0, 24, Math.PI * 0.46, [0, 7.6, 0.5], [0, 0, 0]);
  b.addPoint(0xa855f7, 2.2, 14, [0, 2.6, -3.2]);

  return b.build();
}

// ============================================================================
// 7. ROYAL GOLDEN OPERA HOUSE (Crimson Velvet Apron & Corinthian Gold Columns)
// ============================================================================
export function createGoldenOperaStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_golden_opera', 'Royal Golden Opera');

  const tex = makeCanvasPair(512, (d, e, s) => {
    // Cream & gold inlaid classical marble parquet
    d.fillStyle = '#3d1620';
    d.fillRect(0, 0, s, s);
    const tile = s / 8;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        d.fillStyle = (r + c) % 2 === 0 ? '#5c192b' : '#42131f';
        d.fillRect(c * tile + 2, r * tile + 2, tile - 4, tile - 4);
      }
    }
    // Golden filigree border and royal sunburst centerpiece
    const cx = s / 2;
    const cy = s / 2;
    [d, e].forEach((ctx) => {
      ctx.strokeStyle = '#f5c451';
      ctx.lineWidth = 6;
      ctx.strokeRect(22, 22, s - 44, s - 44);
      ctx.beginPath();
      ctx.arc(cx, cy, 130, 0, Math.PI * 2);
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 95, 0, Math.PI * 2);
      ctx.stroke();
    });
  });

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.24, metalness: 0.85 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x6b1025, roughness: 0.72, metalness: 0.08 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xe7dfd5, roughness: 0.35, metalness: 0.12 });

  // Main Opera Stage Deck (top at Y = 0.0)
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xf5c451),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.35,
    roughness: 0.28,
    metalness: 0.22,
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.30, 7.6), deckMat);
  deck.position.set(0, -0.15, -1.6);
  b.registerMesh(deck, deckMat, 'Opera Parquet');

  // Curved Semi-Circular Stage Apron protruding forward cleanly at Z = 2.2 (stepped 2cm below main deck)
  const apron = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.24, 32, 1, false, -Math.PI / 2, Math.PI), velvetMat);
  apron.position.set(0, -0.14, 2.2);
  b.registerMesh(apron, velvetMat, 'Velvet Apron');

  // Brass Footlights along the apron curve
  const footGlow = new THREE.MeshBasicMaterial({ color: 0xffe8a3 });
  for (let i = -3; i <= 3; i++) {
    const a = (i / 4) * (Math.PI * 0.45);
    const fx = Math.sin(a) * 3.15;
    const fz = 2.2 + Math.cos(a) * 3.15;
    const hood = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.18), goldMat);
    hood.position.set(fx, 0.055, fz);
    hood.rotation.y = a;
    b.registerMesh(hood, goldMat);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), footGlow);
    bulb.position.set(fx, 0.06, fz - 0.06);
    b.registerMesh(bulb, footGlow);
  }

  // Grand Corinthian Columns & Royal Proscenium Arch
  [-4.6, -2.8, 2.8, 4.6].forEach((cx) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.31, 4.8, 16), marbleMat);
    col.position.set(cx, 2.4, -4.6);
    b.registerMesh(col, marbleMat, 'Marble Columns');
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 0.75), goldMat);
    cap.position.set(cx, 4.85, -4.6);
    b.registerMesh(cap, goldMat);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.32, 0.75), goldMat);
    plinth.position.set(cx, 0.16, -4.6);
    b.registerMesh(plinth, goldMat);
  });

  // Crimson Velvet Curtain Drapes flanking the arch
  [-5.2, 5.2].forEach((cx) => {
    const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 5.2, 12), velvetMat);
    drape.position.set(cx, 2.6, -4.2);
    b.registerMesh(drape, velvetMat, 'Velvet Curtains');
  });

  // Golden Proscenium Crown Arch
  const arch = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.18, 10, 32, Math.PI), goldMat);
  arch.position.set(0, 4.8, -4.6);
  b.registerMesh(arch, goldMat, 'Golden Arch');

  b.addSpot(0xfff0cc, 3.1, 24, Math.PI * 0.45, [0, 7.6, 1.2], [0, 0, 0]);
  b.addPoint(0xffb703, 1.8, 12, [0, 3.6, -3.5]);

  return b.build();
}

// ============================================================================
// 8. CANDY POP WONDERLAND (Pastel Kawaii Lollipops, Macaron Pillars & Rainbow Grid)
// ============================================================================
export function createCandyPopStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_candy_pop', 'Candy Pop Wonderland');

  const tex = makeCanvasPair(512, (d, e, s) => {
    const pastelColors = ['#ffd6e8', '#d4f8ff', '#fff5ba', '#e5d4ff'];
    const tile = s / 8;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        d.fillStyle = pastelColors[(r + c) % pastelColors.length];
        d.fillRect(c * tile, r * tile, tile, tile);
      }
    }
    const cx = s / 2;
    const cy = s / 2;
    // Cute pastel star swirl center
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 130, 0, Math.PI * 2);
      ctx.strokeStyle = '#ff66b2';
      ctx.lineWidth = 10;
      ctx.stroke();

      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const r = i % 2 === 0 ? 95 : 45;
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = ctx === d ? '#fff0f6' : '#ff85c0';
      ctx.fill();
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.stroke();
    });
  });

  // Lower Mint-Cream Wafer Base (top at Y = -0.08)
  const mintMat = new THREE.MeshStandardMaterial({ color: 0x99f6e4, roughness: 0.35, metalness: 0.1 });
  const baseDisc = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.6, 0.20, 32), mintMat);
  baseDisc.position.y = -0.18;
  b.registerMesh(baseDisc, mintMat, 'Mint Wafer Base');

  // Center Glossy Rainbow Candy Pad (top at Y = 0.0, bottom seated cleanly inside baseDisc)
  const candyDeckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.38,
    roughness: 0.18,
    metalness: 0.08,
  });
  const centerPad = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 4.7, 0.10, 32), candyDeckMat);
  centerPad.position.y = -0.05;
  b.registerMesh(centerPad, candyDeckMat, 'Candy Checkers');

  // Giant 3D Lollipop Sculptures on Stage Flanks
  const stickMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const lolliSpecs: Array<[number, number, number, number]> = [
    [-4.8, -2.6, 3.2, 0xff66b2],
    [-3.2, -4.4, 4.0, 0x38bdf8],
    [3.2, -4.4, 4.0, 0xfacc15],
    [4.8, -2.6, 3.2, 0xc084fc],
  ];
  lolliSpecs.forEach(([lx, lz, lh, lcol]) => {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, lh, 10), stickMat);
    stick.position.set(lx, lh * 0.5 - 0.08, lz);
    b.registerMesh(stick, stickMat, 'Giant Lollipops');

    const headMat = new THREE.MeshStandardMaterial({
      color: lcol,
      emissive: new THREE.Color(lcol),
      emissiveIntensity: 0.25,
      roughness: 0.2,
    });
    const candyHead = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.28, 24), headMat);
    candyHead.rotation.x = Math.PI / 2;
    candyHead.position.set(lx, lh, lz);
    b.registerMesh(candyHead, headMat);
  });

  // Overhead Pastel Ribbon Rainbow Arch
  const archColors = [0xff66b2, 0xfacc15, 0x38bdf8];
  archColors.forEach((col, i) => {
    const rMat = new THREE.MeshBasicMaterial({ color: col });
    const arc = new THREE.Mesh(new THREE.TorusGeometry(4.6 + i * 0.35, 0.10, 8, 32, Math.PI), rMat);
    arc.position.set(0, 1.4, -4.2);
    b.registerMesh(arc, rMat, 'Rainbow Arch');
  });

  b.addSpot(0xfff5fa, 3.0, 22, Math.PI * 0.48, [0, 7.4, 0.8], [0, 0, 0]);
  b.addPoint(0xff99cc, 1.8, 12, [0, 3.0, -3.0]);

  return b.build();
}

// ============================================================================
// 9. GOTHIC CRIMSON MOON ALTAR (Pointed Arches, Stained Glass & Candelabras)
// ============================================================================
export function createGothicMoonStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_gothic_moon', 'Gothic Crimson Moon');

  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#141118';
    d.fillRect(0, 0, s, s);
    // Dark cathedral slate cobbles
    d.strokeStyle = '#231d2b';
    d.lineWidth = 3;
    for (let i = 48; i < s; i += 48) {
      d.beginPath();
      d.moveTo(i, 0);
      d.lineTo(i, s);
      d.stroke();
      d.beginPath();
      d.moveTo(0, i);
      d.lineTo(s, i);
      d.stroke();
    }
    const cx = s / 2;
    const cy = s / 2;
    // Crimson Arcane Rose Mandala
    [d, e].forEach((ctx) => {
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 195, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 155, 0, Math.PI * 2);
      ctx.stroke();

      // 8-point gothic star
      for (let k = 0; k < 2; k++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((k * Math.PI) / 4);
        ctx.strokeStyle = k === 0 ? '#ef4444' : '#a855f7';
        ctx.lineWidth = 3;
        ctx.strokeRect(-110, -110, 220, 220);
        ctx.restore();
      }
    });
  });

  const darkStoneMat = new THREE.MeshStandardMaterial({ color: 0x1b1724, roughness: 0.72, metalness: 0.25 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x0f0e14, roughness: 0.35, metalness: 0.85 });

  // Octagonal Gothic Stone Altar Platform (top at Y = 0.0)
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.65,
    roughness: 0.45,
    metalness: 0.2,
  });
  const altar = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.1, 0.24, 8), deckMat);
  altar.position.y = -0.12;
  b.registerMesh(altar, deckMat, 'Gothic Altar');

  // Giant Glowing Crimson Blood Moon Rose-Window behind the altar
  const moonDiscMat = new THREE.MeshBasicMaterial({ color: 0x991b1b });
  const moonDisc = new THREE.Mesh(new THREE.CircleGeometry(2.6, 32), moonDiscMat);
  moonDisc.position.set(0, 3.4, -5.2);
  b.registerMesh(moonDisc, moonDiscMat, 'Crimson Moon');

  const mullionRing = new THREE.Mesh(new THREE.TorusGeometry(2.62, 0.12, 8, 28), ironMat);
  mullionRing.position.set(0, 3.4, -5.12);
  b.registerMesh(mullionRing, ironMat);

  // Cathedral Stone Pillars flanking the Blood Moon
  [-3.8, -2.0, 2.0, 3.8].forEach((px, idx) => {
    const h = idx === 1 || idx === 2 ? 5.2 : 4.1;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.30, h, 8), darkStoneMat);
    col.position.set(px, h * 0.5, -4.5);
    b.registerMesh(col, darkStoneMat, 'Gothic Pillars');
  });

  // Iron Candelabras with Violet/Amber Flame Glows
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xff6b35 });
  [
    [-4.2, -1.6],
    [4.2, -1.6],
    [-3.4, 2.0],
    [3.4, 2.0],
  ].forEach(([cx, cz]) => {
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.18, 1.5, 8), ironMat);
    stand.position.set(cx, 0.75, cz);
    b.registerMesh(stand, ironMat, 'Candelabras');
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 8), flameMat);
    flame.position.set(cx, 1.65, cz);
    b.registerMesh(flame, flameMat);
  });

  b.addSpot(0xfecdd3, 2.8, 22, Math.PI * 0.44, [0, 7.2, 1.2], [0, 0, 0]);
  b.addPoint(0xef4444, 2.2, 13, [0, 3.0, -4.0]);

  return b.build();
}

// ============================================================================
// 10. SUNSET PIER & OCEAN STAGE (Timber Boardwalk, Palms & Golden Sun Disc)
// ============================================================================
export function createSunsetBeachStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_sunset_beach', 'Sunset Ocean Pier');

  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#5c3a21';
    d.fillRect(0, 0, s, s);
    // Warm bleached boardwalk planks
    for (let y = 0; y < s; y += 28) {
      d.fillStyle = (y / 28) % 2 === 0 ? '#784b2a' : '#653e22';
      d.fillRect(0, y, s, 26);
      d.fillStyle = '#3b2211';
      d.fillRect(0, y + 26, s, 2);
    }
    // Glowing tropical coral & turquoise boardwalk edge runners
    [d, e].forEach((ctx) => {
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(14, 14, 10, s - 28);
      ctx.fillStyle = '#fb7185';
      ctx.fillRect(s - 24, 14, 10, s - 28);
    });
  });

  // Shimmering Ocean Water Plane far below the pier (Y = -0.35 so zero z-fighting with pier!)
  const oceanMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    emissive: new THREE.Color(0x134e4a),
    emissiveIntensity: 0.45,
    roughness: 0.14,
    metalness: 0.55,
  });
  const ocean = new THREE.Mesh(new THREE.CircleGeometry(18, 36), oceanMat);
  ocean.rotation.x = -Math.PI / 2;
  ocean.position.y = -0.35;
  b.registerMesh(ocean, oceanMat, 'Ocean Water');

  // Timber Pier Deck (top at Y = 0.0)
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.48,
    roughness: 0.62,
    metalness: 0.08,
  });
  const pier = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.24, 9.2), woodMat);
  pier.position.set(0, -0.12, -0.5);
  b.registerMesh(pier, woodMat, 'Boardwalk Pier');

  // Wooden Pier Pilings in the water
  const pilingMat = new THREE.MeshStandardMaterial({ color: 0x452b18, roughness: 0.85 });
  [
    [-4.3, -4.6],
    [4.3, -4.6],
    [-4.3, 0.0],
    [4.3, 0.0],
    [-4.3, 3.8],
    [4.3, 3.8],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.35, 10), pilingMat);
    post.position.set(px, 0.25, pz);
    b.registerMesh(post, pilingMat, 'Pier Pilings');
  });

  // Tropical Palm Trees flanking the pier
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.5 });
  [-4.6, 4.6].forEach((px) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 4.4, 8), pilingMat);
    trunk.position.set(px, 2.0, -3.8);
    trunk.rotation.z = px < 0 ? -0.12 : 0.12;
    b.registerMesh(trunk, pilingMat, 'Palm Trees');

    for (let f = 0; f < 5; f++) {
      const a = (f * Math.PI * 2) / 5;
      const frond = new THREE.Mesh(new THREE.ConeGeometry(0.35, 2.1, 4), leafMat);
      frond.position.set(px + Math.cos(a) * 0.8, 4.15, -3.8 + Math.sin(a) * 0.8);
      frond.rotation.z = -Math.cos(a) * 1.1;
      frond.rotation.x = Math.sin(a) * 1.1;
      b.registerMesh(frond, leafMat);
    }
  });

  // Giant Retro-Summer Sunset Sun Disc behind the idol
  const sunMat = new THREE.MeshBasicMaterial({ color: 0xff7b54 });
  const sun = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), sunMat);
  sun.position.set(0, 3.0, -7.8);
  b.registerMesh(sun, sunMat, 'Sunset Sun Disc');

  b.addSpot(0xffedd5, 3.0, 24, Math.PI * 0.48, [0, 7.2, 1.5], [0, 0, 0]);
  b.addPoint(0xfb7185, 2.0, 14, [0, 2.8, -5.0]);

  return b.build();
}

// ============================================================================
// 11. SUMMER MATSURI TAIKO STAGE (Festival Yagura, Lantern Canopy & Taiko Drums)
// ============================================================================
export function createMatsuriLanternStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_matsuri_lantern', 'Matsuri Lantern Stage');

  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#3b2416';
    d.fillRect(0, 0, s, s);
    // Festival timber & warm amber glowing circle
    for (let y = 0; y < s; y += 32) {
      d.fillStyle = (y / 32) % 2 === 0 ? '#4d301d' : '#3d2515';
      d.fillRect(0, y, s, 30);
    }
    const cx = s / 2;
    const cy = s / 2;
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 170, 0, Math.PI * 2);
      ctx.strokeStyle = '#ff6b00';
      ctx.lineWidth = 8;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 120, 0, Math.PI * 2);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.stroke();
    });
  });

  // Festival Wooden Yagura Deck (top at Y = 0.0)
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.45,
    roughness: 0.55,
    metalness: 0.1,
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.36, 9.2), deckMat);
  deck.position.y = -0.18;
  b.registerMesh(deck, deckMat, 'Festival Yagura');

  // Red & White Festival Skirt Trim along front edge (non-overlapping outside deck)
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
  for (let i = -4; i <= 4; i++) {
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.34, 0.06),
      Math.abs(i) % 2 === 0 ? redMat : whiteMat
    );
    stripe.position.set(i * 1.0, -0.18, 4.64);
    b.registerMesh(stripe, stripe.material as THREE.Material, 'Kohaku Trim');
  }

  // 4 Corner Bamboo Scaffold Pillars + Overhead Lantern Canopy Frame
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.5 });
  const corners: Array<[number, number]> = [
    [-4.2, -4.2],
    [4.2, -4.2],
    [-4.2, 4.2],
    [4.2, 4.2],
  ];
  corners.forEach(([cx, cz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 4.6, 10), bambooMat);
    post.position.set(cx, 2.3, cz);
    b.registerMesh(post, bambooMat, 'Yagura Frame');
  });

  // Overhead horizontal beams + rows of glowing orange festival lanterns
  const lanternGlowMat = new THREE.MeshBasicMaterial({ color: 0xff8c1a });
  const lanternCapMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.6 });
  const beamBack = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.14, 0.14), bambooMat);
  beamBack.position.set(0, 4.55, -4.2);
  b.registerMesh(beamBack, bambooMat);
  [-4.2, 4.2].forEach((bx) => {
    const sideBeam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 8.8), bambooMat);
    sideBeam.position.set(bx, 4.55, 0);
    b.registerMesh(sideBeam, bambooMat);
  });

  // Back row + side rows of festival lanterns
  for (let x = -3.6; x <= 3.6; x += 1.2) {
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), lanternGlowMat);
    orb.scale.set(0.9, 1.25, 0.9);
    orb.position.set(x, 4.05, -4.2);
    b.registerMesh(orb, lanternGlowMat, 'Matsuri Lanterns');
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.06, 10), lanternCapMat);
    cap.position.set(x, 4.35, -4.2);
    b.registerMesh(cap, lanternCapMat);
  }

  // Flanking Taiko Drums
  const drumSkinMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.45 });
  [-3.4, 3.4].forEach((dx) => {
    const drumBody = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.95, 16), redMat);
    drumBody.rotation.x = Math.PI * 0.35;
    drumBody.rotation.z = dx < 0 ? 0.3 : -0.3;
    drumBody.position.set(dx, 0.85, -3.0);
    b.registerMesh(drumBody, redMat, 'Taiko Drums');

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.04, 16), drumSkinMat);
    head.rotation.copy(drumBody.rotation);
    head.position.set(dx, 1.07, -2.6);
    b.registerMesh(head, drumSkinMat);
  });

  b.addSpot(0xffedd5, 3.0, 24, Math.PI * 0.48, [0, 7.2, 0.8], [0, 0, 0]);
  b.addPoint(0xff8c1a, 2.0, 14, [0, 3.8, -3.8]);

  return b.build();
}

// ============================================================================
// 12. HOLO MATRIX DIGITAL CUBE (Virtual Vocaloid Grid & Floating Octahedron Core)
// ============================================================================
export function createHoloMatrixStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_holo_matrix', 'Holo Matrix Digital Cube');

  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#071a16';
    d.fillRect(0, 0, s, s);
    // Crisp digital emerald-cyan isometric grid
    const step = s / 16;
    for (let i = 0; i <= 16; i++) {
      const p = i * step;
      const major = i % 4 === 0;
      const col = major ? '#00ffaa' : '#0d5c48';
      d.strokeStyle = col;
      d.lineWidth = major ? 3 : 1.5;
      d.beginPath();
      d.moveTo(p, 0);
      d.lineTo(p, s);
      d.stroke();
      d.beginPath();
      d.moveTo(0, p);
      d.lineTo(s, p);
      d.stroke();

      if (major) {
        e.strokeStyle = '#00ffaa';
        e.lineWidth = 3;
        e.beginPath();
        e.moveTo(p, 0);
        e.lineTo(p, s);
        e.stroke();
        e.beginPath();
        e.moveTo(0, p);
        e.lineTo(s, p);
        e.stroke();
      }
    }
    // Glowing diamond center reticle
    const cx = s / 2;
    const cy = s / 2;
    [d, e].forEach((ctx) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = '#00f5ff';
      ctx.lineWidth = 5;
      ctx.strokeRect(-95, -95, 190, 190);
      ctx.restore();
    });
  });

  // Main Suspended Digital Grid Stage (top at Y = 0.0)
  const gridMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.72,
    roughness: 0.2,
    metalness: 0.35,
  });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.18, 9.6), gridMat);
  pad.position.y = -0.09;
  b.registerMesh(pad, gridMat, 'Matrix Floor');

  // Floating Holo Cube Risers arranged around perimeter
  const cubeMat = new THREE.MeshStandardMaterial({
    color: 0x0b2922,
    emissive: new THREE.Color(0x00ffaa),
    emissiveIntensity: 0.25,
    roughness: 0.25,
    metalness: 0.65,
  });
  const wireEdgeMat = new THREE.MeshBasicMaterial({ color: 0x00ffaa, wireframe: true });
  const cubeCoords: Array<[number, number, number, number]> = [
    [-4.6, 0.65, -3.8, 1.3],
    [-3.1, 1.4, -4.6, 1.0],
    [3.1, 1.4, -4.6, 1.0],
    [4.6, 0.65, -3.8, 1.3],
    [-4.8, 0.45, 1.8, 0.9],
    [4.8, 0.45, 1.8, 0.9],
  ];
  cubeCoords.forEach(([cx, cy, cz, cs]) => {
    const cube = new THREE.Mesh(new THREE.BoxGeometry(cs, cs, cs), cubeMat);
    cube.position.set(cx, cy, cz);
    b.registerMesh(cube, cubeMat, 'Floating Holo Cubes');

    const wire = new THREE.Mesh(new THREE.BoxGeometry(cs + 0.04, cs + 0.04, cs + 0.04), wireEdgeMat);
    wire.position.set(cx, cy, cz);
    b.registerMesh(wire, wireEdgeMat);
  });

  // Giant Central Holographic Octahedron Core behind the idol
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0x00f5ff,
    emissive: new THREE.Color(0x00ffaa),
    emissiveIntensity: 0.6,
    roughness: 0.15,
    metalness: 0.4,
    flatShading: true,
  });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(1.35, 0), coreMat);
  core.position.set(0, 3.0, -4.5);
  b.registerMesh(core, coreMat, 'Holo Diamond Core');

  const coreCage = new THREE.Mesh(new THREE.OctahedronGeometry(1.75, 0), wireEdgeMat);
  coreCage.position.set(0, 3.0, -4.5);
  b.registerMesh(coreCage, wireEdgeMat);

  b.addSpot(0xd1fae5, 2.9, 22, Math.PI * 0.46, [0, 7.2, 0.8], [0, 0, 0]);
  b.addPoint(0x00ffaa, 2.0, 14, [0, 2.8, -3.8]);

  return b.build();
}

// ============================================================================
// 13. ARCTIC AURORA GLACIER (Frosted Ice Rink, Crystal Ice Shards & Aurora Arcs)
// ============================================================================
export function createArcticAuroraStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_arctic_aurora', 'Arctic Aurora Glacier');

  const tex = makeCanvasPair(512, (d, e, s) => {
    const grad = d.createRadialGradient(s / 2, s / 2, 20, s / 2, s / 2, s / 2);
    grad.addColorStop(0, '#c7f9ff');
    grad.addColorStop(0.5, '#67e8f9');
    grad.addColorStop(1, '#1e3a5f');
    d.fillStyle = grad;
    d.fillRect(0, 0, s, s);
    // Frosted ice fracture lines & aurora sheen
    for (let i = 0; i < 18; i++) {
      const a = (i * Math.PI) / 9;
      const cx = s / 2;
      const cy = s / 2;
      d.beginPath();
      d.moveTo(cx, cy);
      d.lineTo(cx + Math.cos(a) * 240, cy + Math.sin(a) * 240);
      d.strokeStyle = 'rgba(255,255,255,0.45)';
      d.lineWidth = 2;
      d.stroke();
    }
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 165, 0, Math.PI * 2);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 5;
      ctx.stroke();
    });
  });

  // Frosted Glacier Ice Stage Rink (top at Y = 0.0)
  const iceDeckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0x6ee7b7),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.42,
    roughness: 0.14,
    metalness: 0.18,
  });
  const rink = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.4, 0.24, 24), iceDeckMat);
  rink.position.y = -0.12;
  b.registerMesh(rink, iceDeckMat, 'Glacier Ice Rink');

  // Jagged Glacier Ice Shards rising around rear perimeter
  const shardMat = new THREE.MeshStandardMaterial({
    color: 0xa5f3fc,
    emissive: new THREE.Color(0x0284c7),
    emissiveIntensity: 0.35,
    roughness: 0.18,
    metalness: 0.25,
    flatShading: true,
  });
  const shards: Array<[number, number, number, number, number]> = [
    [-5.2, -2.5, 3.6, 0.9, 0.22],
    [-3.6, -4.4, 4.8, 1.1, 0.12],
    [-1.4, -5.2, 3.9, 0.85, 0.08],
    [1.4, -5.2, 4.1, 0.9, -0.08],
    [3.6, -4.4, 4.9, 1.1, -0.14],
    [5.2, -2.5, 3.5, 0.9, -0.22],
  ];
  shards.forEach(([sx, sz, sh, sr, rotZ]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(sr, sh, 5), shardMat);
    cone.position.set(sx, sh * 0.42, sz);
    cone.rotation.z = rotZ;
    b.registerMesh(cone, shardMat, 'Glacier Shards');
  });

  // Overhead Curved Aurora Borealis Ribbon Arcs
  const auroraColors = [0x34d399, 0x22d3ee, 0xa78bfa];
  auroraColors.forEach((col, i) => {
    const aMat = new THREE.MeshBasicMaterial({
      color: col,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ribbon = new THREE.Mesh(
      new THREE.TorusGeometry(4.8 + i * 0.7, 0.16, 4, 32, Math.PI * 0.85),
      aMat
    );
    ribbon.position.set(0, 2.9 + i * 0.45, -4.5 - i * 0.3);
    ribbon.rotation.z = Math.PI * 0.08;
    ribbon.rotation.x = 0.22;
    b.registerMesh(ribbon, aMat, 'Aurora Ribbons');
  });

  b.addSpot(0xe0f2fe, 3.0, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  b.addPoint(0x34d399, 2.0, 14, [0, 4.2, -4.0]);

  return b.build();
}

// ============================================================================
// 14. MECHA HANGAR LAUNCH BAY (Armored Blast Deck, Hazard Stripes & Gantry Cranes)
// ============================================================================
export function createCyberMechaStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_cyber_mecha', 'Mecha Hangar Launch Bay');

  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#252a33';
    d.fillRect(0, 0, s, s);
    // Steel armor plate seams
    d.strokeStyle = '#111419';
    d.lineWidth = 4;
    d.strokeRect(48, 48, s - 96, s - 96);
    d.strokeRect(128, 128, s - 256, s - 256);
    // Yellow/Black Hazard Stripes along edges
    for (let x = 24; x < s - 24; x += 32) {
      d.fillStyle = (x / 32) % 2 === 0 ? '#facc15' : '#18181b';
      d.fillRect(x, 12, 32, 22);
      d.fillRect(x, s - 34, 32, 22);
    }
    // Glowing orange launch vent circle
    const cx = s / 2;
    const cy = s / 2;
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 115, 0, Math.PI * 2);
      ctx.strokeStyle = '#ff6b00';
      ctx.lineWidth = 6;
      ctx.stroke();
    });
  });

  // Armored Steel Blast Deck (top at Y = 0.0)
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.6,
    roughness: 0.38,
    metalness: 0.65,
  });
  const blastDeck = new THREE.Mesh(new THREE.CylinderGeometry(6.2, 6.7, 0.28, 8), deckMat);
  blastDeck.position.y = -0.14;
  b.registerMesh(blastDeck, deckMat, 'Blast Deck');

  // Heavy Gantry Arms & Armored Blast Doors
  const gunmetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.85 });
  const darkSteelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.78 });
  const beaconAmberMat = new THREE.MeshBasicMaterial({ color: 0xff8800 });

  [-2.6, 2.6].forEach((bx) => {
    const door = new THREE.Mesh(new THREE.BoxGeometry(4.4, 5.2, 0.45), darkSteelMat);
    door.position.set(bx, 2.5, -5.2);
    b.registerMesh(door, darkSteelMat, 'Blast Doors');
  });

  // Twin Angled Mecha Gantry Cranes flanking the launchpad
  [-4.6, 4.6].forEach((gx) => {
    const mast = new THREE.Mesh(new THREE.BoxGeometry(0.55, 4.8, 0.55), gunmetalMat);
    mast.position.set(gx, 2.4, -3.2);
    mast.rotation.z = gx < 0 ? -0.14 : 0.14;
    b.registerMesh(mast, gunmetalMat, 'Gantry Cranes');

    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.35, 0.42), gunmetalMat);
    arm.position.set(gx + (gx < 0 ? 0.75 : -0.75), 4.65, -3.2);
    b.registerMesh(arm, gunmetalMat);

    const strobe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.25, 10), beaconAmberMat);
    strobe.position.set(gx + (gx < 0 ? 0.25 : -0.25), 5.0, -3.2);
    b.registerMesh(strobe, beaconAmberMat);
  });

  b.addSpot(0xf1f5f9, 3.1, 24, Math.PI * 0.46, [0, 7.6, 1.2], [0, 0, 0]);
  b.addPoint(0xff7700, 2.0, 14, [0, 2.8, -3.6]);

  return b.build();
}

// ============================================================================
// 15. CELESTIAL HALO SANCTUARY (Pearl Marble, Winged Pillars & Triple Golden Halos)
// ============================================================================
export function createAngelicCloudStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_angelic_cloud', 'Celestial Halo Sanctuary');

  const tex = makeCanvasPair(512, (d, e, s) => {
    const grad = d.createRadialGradient(s / 2, s / 2, 20, s / 2, s / 2, s / 2);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.65, '#f1f5f9');
    grad.addColorStop(1, '#cbd5e1');
    d.fillStyle = grad;
    d.fillRect(0, 0, s, s);

    const cx = s / 2;
    const cy = s / 2;
    // Golden Celestial Compass & Sunburst Rays
    [d, e].forEach((ctx) => {
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, 185, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx, cy, 125, 0, Math.PI * 2);
      ctx.stroke();

      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 70, cy + Math.sin(a) * 70);
        ctx.lineTo(cx + Math.cos(a) * 185, cy + Math.sin(a) * 185);
        ctx.strokeStyle = i % 2 === 0 ? '#fbbf24' : '#93c5fd';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    });
  });

  const pearlMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.1 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24,
    emissive: new THREE.Color(0x92400e),
    emissiveIntensity: 0.25,
    roughness: 0.2,
    metalness: 0.85,
  });

  // Lower Pearl Sanctuary Step (top at Y = -0.07)
  const lowerStep = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.7, 0.20, 36), pearlMat);
  lowerStep.position.y = -0.17;
  b.registerMesh(lowerStep, pearlMat, 'Sanctuary Steps');

  // Upper Celestial Mandala Platform (top at Y = 0.0, bottom seated cleanly inside lowerStep)
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xfef3c7),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.4,
    roughness: 0.2,
    metalness: 0.12,
  });
  const mainDeck = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.1, 0.10, 36), deckMat);
  mainDeck.position.y = -0.05;
  b.registerMesh(mainDeck, deckMat, 'Celestial Mandala');

  // 6 White Marble Sanctuary Pillars arranged in a semicircle
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + ((i + 0.5) / 6) * Math.PI;
    const px = Math.cos(a) * 5.8;
    const pz = Math.sin(a) * 5.8;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 4.6, 14), pearlMat);
    pillar.position.set(px, 2.23, pz);
    b.registerMesh(pillar, pearlMat, 'Marble Pillars');
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.14, 14), goldMat);
    ring.position.set(px, 4.48, pz);
    b.registerMesh(ring, goldMat);
  }

  // Triple Concentric Radiant Golden Halo Rings hovering behind the idol
  [1.8, 2.5, 3.2].forEach((r, idx) => {
    const halo = new THREE.Mesh(new THREE.TorusGeometry(r, 0.06, 10, 42), goldMat);
    halo.position.set(0, 2.8, -4.2 - idx * 0.25);
    b.registerMesh(halo, goldMat, 'Celestial Halos');
  });

  // Soft White Cloud Clusters flanking the sanctuary base
  const cloudPositions: Array<[number, number, number, number]> = [
    [-5.2, 0.3, -2.5, 1.0],
    [-4.3, 0.5, -3.2, 0.8],
    [5.2, 0.3, -2.5, 1.0],
    [4.3, 0.5, -3.2, 0.8],
  ];
  cloudPositions.forEach(([cx, cy, cz, cr]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(cr, 14, 12), pearlMat);
    puff.scale.set(1.4, 0.75, 1.2);
    puff.position.set(cx, cy, cz);
    b.registerMesh(puff, pearlMat, 'Sanctuary Clouds');
  });

  b.addSpot(0xfffbeb, 3.0, 24, Math.PI * 0.48, [0, 7.6, 1.0], [0, 0, 0]);
  b.addPoint(0xfde68a, 1.8, 14, [0, 2.8, -3.8]);

  return b.build();
}
