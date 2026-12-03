import * as THREE from 'three';
import { LoadedMMDStage, ModelPartInfo } from '../types';

/**
 * Creates a procedural Cyber Arena stage with multi-tiered glowing neon platforms,
 * perimeter pylons, and cyber trusses. Fully assigned to Layer 1 for Shaders++ integration.
 */
export function createCyberArenaStage(): LoadedMMDStage {
  const root = new THREE.Group();
  root.name = 'Cyber Arena Stage';

  const meshes: THREE.Mesh[] = [];
  const materials: THREE.Material[] = [];
  const originalMaterials = new Map<THREE.Material, {
    color: THREE.Color;
    map: THREE.Texture | null;
    emissive: THREE.Color;
    transparent: boolean;
    opacity: number;
    alphaTest: number;
    side: THREE.Side;
    roughness: number;
    metalness: number;
  }>();

  const registerMesh = (mesh: THREE.Mesh, mat: THREE.Material) => {
    mesh.layers.set(1);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    meshes.push(mesh);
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
    root.add(mesh);
  };

  // 1. Lower Outer Dais (Octagonal / 32-gon platform)
  const baseGeo = new THREE.CylinderGeometry(9.8, 10.4, 0.25, 32);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0x121622,
    roughness: 0.35,
    metalness: 0.82,
    side: THREE.DoubleSide,
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = -0.125;
  registerMesh(baseMesh, baseMat);

  // 2. Outer Glowing Neon Ring
  const ringGeo = new THREE.RingGeometry(9.5, 9.85, 48);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x00f5ff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.003;
  registerMesh(ringMesh, ringMat);

  // 3. Center Elevated Performance Dais (Radius 4.6m, flush with character feet Y=0)
  const centerGeo = new THREE.CylinderGeometry(4.7, 4.9, 0.12, 32);
  const centerMat = new THREE.MeshStandardMaterial({
    color: 0x0a0d14,
    roughness: 0.22,
    metalness: 0.65,
    side: THREE.DoubleSide,
  });
  const centerMesh = new THREE.Mesh(centerGeo, centerMat);
  centerMesh.position.y = -0.06;
  registerMesh(centerMesh, centerMat);

  // 4. Center Inner Neon Core (Pulsing Magenta Circuit Ring)
  const coreRingGeo = new THREE.RingGeometry(4.55, 4.72, 40);
  const coreRingMat = new THREE.MeshBasicMaterial({
    color: 0xff4fd8,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
  });
  const coreRingMesh = new THREE.Mesh(coreRingGeo, coreRingMat);
  coreRingMesh.rotation.x = -Math.PI / 2;
  coreRingMesh.position.y = 0.005;
  registerMesh(coreRingMesh, coreRingMat);

  // 5. Crosshair Radial Stage Guides (4 laser lines connecting core to perimeter)
  const lineMat = new THREE.MeshBasicMaterial({
    color: 0x00f5ff,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
  });
  const lineGeo = new THREE.PlaneGeometry(0.08, 4.8);
  [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((rot) => {
    const spoke = new THREE.Mesh(lineGeo, lineMat);
    spoke.rotation.x = -Math.PI / 2;
    spoke.rotation.z = rot;
    spoke.position.set(Math.sin(rot) * 7.1, 0.004, Math.cos(rot) * 7.1);
    registerMesh(spoke, lineMat);
  });

  // 6. Perimeter Cyber Pylons (4 angular beacon towers with vertical neon light strips)
  const pylonPositions = [
    { x: 6.8, z: -5.8 },
    { x: -6.8, z: -5.8 },
    { x: 7.4, z: 4.8 },
    { x: -7.4, z: 4.8 },
  ];

  const pylonGeo = new THREE.BoxGeometry(0.45, 4.2, 0.45);
  const pylonMat = new THREE.MeshStandardMaterial({
    color: 0x1a2130,
    roughness: 0.3,
    metalness: 0.9,
  });
  const neonStripGeo = new THREE.PlaneGeometry(0.12, 3.8);
  const neonCyanStripMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff, side: THREE.DoubleSide });
  const neonPinkStripMat = new THREE.MeshBasicMaterial({ color: 0xff4fd8, side: THREE.DoubleSide });

  pylonPositions.forEach((pos, idx) => {
    const pylon = new THREE.Mesh(pylonGeo, pylonMat);
    pylon.position.set(pos.x, 2.0, pos.z);
    registerMesh(pylon, pylonMat);

    const strip = new THREE.Mesh(neonStripGeo, idx % 2 === 0 ? neonCyanStripMat : neonPinkStripMat);
    strip.position.set(pos.x, 2.0, pos.z + 0.23);
    registerMesh(strip, idx % 2 === 0 ? neonCyanStripMat : neonPinkStripMat);
  });

  // 7. Overhead Backstage Cyber Arch / Truss
  const archGeo = new THREE.TorusGeometry(7.2, 0.12, 12, 24, Math.PI * 0.72);
  const archMat = new THREE.MeshStandardMaterial({
    color: 0x222c3d,
    roughness: 0.4,
    metalness: 0.85,
  });
  const archMesh = new THREE.Mesh(archGeo, archMat);
  archMesh.rotation.x = 0;
  archMesh.rotation.y = 0;
  archMesh.rotation.z = Math.PI * 0.14;
  archMesh.position.set(0, 3.8, -6.2);
  registerMesh(archMesh, archMat);

  const parts: ModelPartInfo[] = [
    { id: 'base', materialIndex: 0, meshIndex: 0, rawName: 'Stage Base', name: 'Stage Base', category: 'clothing', visible: true },
    { id: 'neon_ring', materialIndex: 1, meshIndex: 1, rawName: 'Perimeter Neon', name: 'Perimeter Neon', category: 'clothing', visible: true },
    { id: 'center', materialIndex: 2, meshIndex: 2, rawName: 'Center Dais', name: 'Center Dais', category: 'clothing', visible: true },
    { id: 'pylons', materialIndex: 3, meshIndex: 3, rawName: 'Cyber Pylons', name: 'Cyber Pylons', category: 'clothing', visible: true },
  ];

  return {
    id: 'builtin_cyber_arena',
    name: 'Cyber Arena Stage',
    source: 'builtin',
    root,
    meshes,
    materials,
    parts,
    vertexCount: 1680,
    triangleCount: 2240,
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
 * Creates a procedural Idol Concert stage with raised platform, front catwalk,
 * backstage vertical LED light columns, and overhead lighting truss.
 */
export function createIdolConcertStage(): LoadedMMDStage {
  const root = new THREE.Group();
  root.name = 'Idol Concert Stage';

  const meshes: THREE.Mesh[] = [];
  const materials: THREE.Material[] = [];
  const originalMaterials = new Map<THREE.Material, {
    color: THREE.Color;
    map: THREE.Texture | null;
    emissive: THREE.Color;
    transparent: boolean;
    opacity: number;
    alphaTest: number;
    side: THREE.Side;
    roughness: number;
    metalness: number;
  }>();

  const registerMesh = (mesh: THREE.Mesh, mat: THREE.Material) => {
    mesh.layers.set(1);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    meshes.push(mesh);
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
    root.add(mesh);
  };

  // 1. Main Stage Deck (Width 13m, Depth 8m, Height 0.28m)
  const deckGeo = new THREE.BoxGeometry(13.0, 0.28, 8.0);
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0x141824,
    roughness: 0.25,
    metalness: 0.72,
    side: THREE.DoubleSide,
  });
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.set(0, -0.14, -1.8);
  registerMesh(deckMesh, deckMat);

  // 2. Front Catwalk Runway (Extends 6.5m forward into the audience)
  const catwalkGeo = new THREE.BoxGeometry(2.6, 0.24, 6.5);
  const catwalkMat = new THREE.MeshStandardMaterial({
    color: 0x10131d,
    roughness: 0.2,
    metalness: 0.75,
    side: THREE.DoubleSide,
  });
  const catwalkMesh = new THREE.Mesh(catwalkGeo, catwalkMat);
  catwalkMesh.position.set(0, -0.12, 3.45);
  registerMesh(catwalkMesh, catwalkMat);

  // 3. Catwalk Neon Edge Strips (Amber / Pink Glow)
  const stripMatL = new THREE.MeshBasicMaterial({ color: 0xffe135, side: THREE.DoubleSide });
  const stripMatR = new THREE.MeshBasicMaterial({ color: 0xff4fd8, side: THREE.DoubleSide });
  const stripGeo = new THREE.PlaneGeometry(0.08, 6.4);

  const stripL = new THREE.Mesh(stripGeo, stripMatL);
  stripL.rotation.x = -Math.PI / 2;
  stripL.position.set(-1.26, 0.004, 3.45);
  registerMesh(stripL, stripMatL);

  const stripR = new THREE.Mesh(stripGeo, stripMatR);
  stripR.rotation.x = -Math.PI / 2;
  stripR.position.set(1.26, 0.004, 3.45);
  registerMesh(stripR, stripMatR);

  // 4. Backstage LED Columns (8 vertical columns with warm and cyan stage lights)
  const colGeo = new THREE.BoxGeometry(0.3, 4.5, 0.15);
  const colMat = new THREE.MeshStandardMaterial({
    color: 0x1d2232,
    roughness: 0.4,
    metalness: 0.8,
  });
  const ledLightCyan = new THREE.MeshBasicMaterial({ color: 0x00f5ff });
  const ledLightWarm = new THREE.MeshBasicMaterial({ color: 0xffaa44 });
  const ledStripGeo = new THREE.PlaneGeometry(0.14, 4.2);

  for (let i = 0; i < 8; i++) {
    const x = -5.25 + i * 1.5;
    const col = new THREE.Mesh(colGeo, colMat);
    col.position.set(x, 2.25, -5.6);
    registerMesh(col, colMat);

    const isCyan = i % 2 === 0;
    const strip = new THREE.Mesh(ledStripGeo, isCyan ? ledLightCyan : ledLightWarm);
    strip.position.set(x, 2.25, -5.52);
    registerMesh(strip, isCyan ? ledLightCyan : ledLightWarm);
  }

  // 5. Overhead Concert Lighting Rig / Truss
  const trussBarGeo = new THREE.CylinderGeometry(0.08, 0.08, 13.0, 8);
  const trussMat = new THREE.MeshStandardMaterial({
    color: 0x2a3245,
    roughness: 0.4,
    metalness: 0.88,
  });
  const trussTop = new THREE.Mesh(trussBarGeo, trussMat);
  trussTop.rotation.z = Math.PI / 2;
  trussTop.position.set(0, 4.8, -5.5);
  registerMesh(trussTop, trussMat);

  // Spotlights hanging from truss
  const spotGeo = new THREE.ConeGeometry(0.24, 0.55, 12);
  const spotMat = new THREE.MeshStandardMaterial({ color: 0x111622, metalness: 0.9, roughness: 0.2 });
  const spotGlowMat = new THREE.MeshBasicMaterial({ color: 0xfff5ea });
  const spotGlowGeo = new THREE.CircleGeometry(0.22, 12);

  for (let i = 0; i < 6; i++) {
    const sx = -4.5 + i * 1.8;
    const spot = new THREE.Mesh(spotGeo, spotMat);
    spot.rotation.x = Math.PI * 0.78;
    spot.position.set(sx, 4.45, -5.35);
    registerMesh(spot, spotMat);

    const glow = new THREE.Mesh(spotGlowGeo, spotGlowMat);
    glow.position.set(sx, 4.2, -5.15);
    glow.rotation.x = Math.PI * 0.28;
    registerMesh(glow, spotGlowMat);
  }

  const parts: ModelPartInfo[] = [
    { id: 'deck', materialIndex: 0, meshIndex: 0, rawName: 'Stage Deck', name: 'Stage Deck', category: 'clothing', visible: true },
    { id: 'catwalk', materialIndex: 1, meshIndex: 1, rawName: 'Front Runway', name: 'Front Runway', category: 'clothing', visible: true },
    { id: 'led_wall', materialIndex: 2, meshIndex: 2, rawName: 'LED Wall', name: 'LED Wall', category: 'clothing', visible: true },
    { id: 'truss', materialIndex: 3, meshIndex: 3, rawName: 'Lighting Truss', name: 'Lighting Truss', category: 'clothing', visible: true },
  ];

  return {
    id: 'builtin_idol_stage',
    name: 'Idol Concert Stage',
    source: 'builtin',
    root,
    meshes,
    materials,
    parts,
    vertexCount: 2200,
    triangleCount: 2850,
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
 * Disposes all GPU resources (geometries, materials, textures) of a LoadedMMDStage.
 */
export function disposeStage(stage: LoadedMMDStage | null, scene: THREE.Scene) {
  if (!stage) return;
  scene.remove(stage.root);
  stage.root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => m.dispose());
      } else if (mesh.material) {
        mesh.material.dispose();
      }
    }
  });
}
