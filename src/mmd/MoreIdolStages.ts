import * as THREE from 'three';
import { LoadedMMDStage } from '../types';
import { createStageBuilder, makeCanvasPair, neonOverlayMat } from './IdolConcertStages';

// 16. VELVET JAZZ LOUNGE
export function createVelvetJazzStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_velvet_jazz', 'Velvet Jazz Lounge');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#261419';
    d.fillRect(0, 0, s, s);
    // Warm mahogany radial sheen + piano key rim
    const cx = s / 2;
    const cy = s / 2;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      d.save();
      d.translate(cx + Math.cos(a) * 195, cy + Math.sin(a) * 195);
      d.rotate(a);
      d.fillStyle = i % 2 === 0 ? '#f8fafc' : '#18181b';
      d.fillRect(-16, -12, 32, 24);
      d.restore();
    }
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 155, 0, Math.PI * 2);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.stroke();
    });
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xfbbf24),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.42,
    roughness: 0.28,
    metalness: 0.25,
  });
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.5, 0.24, 32), deckMat);
  deck.position.y = -0.12;
  b.registerMesh(deck, deckMat, 'Jazz Floor');

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.22, metalness: 0.88 });
  const velvetMat = new THREE.MeshStandardMaterial({ color: 0x4c0519, roughness: 0.8 });
  const micStand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.45, 8), brassMat);
  micStand.position.set(1.3, 0.725, 0.9);
  b.registerMesh(micStand, brassMat, 'Brass Mic');

  for (let i = -2; i <= 2; i++) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(2.6 + Math.abs(i) * 0.4, 0.06, 8, 24, Math.PI), brassMat);
    arc.position.set(i * 1.1, 1.6, -4.2);
    b.registerMesh(arc, brassMat, 'Brass Lounge Arches');
  }
  const backdropWall = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 6.8, 4.4, 24, 1, true, Math.PI * 0.7, Math.PI * 0.6), velvetMat);
  backdropWall.material.side = THREE.BackSide;
  backdropWall.position.set(0, 2.2, 0.4);
  b.registerMesh(backdropWall, velvetMat, 'Velvet Backdrop');

  b.addSpot(0xffedd5, 2.9, 22, Math.PI * 0.44, [0, 7.2, 1.0], [0, 0, 0]);
  b.addPoint(0xf59e0b, 1.8, 12, [0, 2.6, -3.5]);
  return b.build();
}

// 17. BAMBOO ZEN COURTYARD
export function createBambooZenStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_bamboo_zen', 'Bamboo Zen Courtyard');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#2f3430';
    d.fillRect(0, 0, s, s);
    // Raked zen sand rings
    const cx = s / 2;
    const cy = s / 2;
    for (let r = 40; r < 240; r += 22) {
      d.beginPath();
      d.arc(cx, cy, r, 0, Math.PI * 2);
      d.strokeStyle = '#474f48';
      d.lineWidth = 3;
      d.stroke();
    }
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 140, 0, Math.PI * 2);
      ctx.strokeStyle = '#84cc16';
      ctx.lineWidth = 4;
      ctx.stroke();
    });
  });

  // Water moat far below at Y = -0.32
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x115e59, roughness: 0.14, metalness: 0.48 });
  const pond = new THREE.Mesh(new THREE.CircleGeometry(11, 32), waterMat);
  pond.rotation.x = -Math.PI / 2;
  pond.position.y = -0.32;
  b.registerMesh(pond, waterMat, 'Zen Pond');

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0x84cc16),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.35,
    roughness: 0.68,
  });
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.1, 0.24, 24), deckMat);
  deck.position.y = -0.12;
  b.registerMesh(deck, deckMat, 'Zen Stone Island');

  const bambooMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.45 });
  for (let i = -5; i <= 5; i++) {
    if (Math.abs(i) < 1) continue;
    const h = 4.2 + (Math.abs(i) % 3) * 0.7;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, h, 8), bambooMat);
    stalk.position.set(i * 0.95, h * 0.5 - 0.12, -4.6 - (Math.abs(i) % 2) * 0.6);
    stalk.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.04;
    b.registerMesh(stalk, bambooMat, 'Bamboo Grove');
  }

  b.addSpot(0xf7fee7, 3.0, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  b.addPoint(0x84cc16, 1.7, 12, [0, 2.5, -3.8]);
  return b.build();
}

// 18. STEAMPUNK CLOCKWORK STAGE
export function createSteampunkClockStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_steampunk_clock', 'Steampunk Clockwork');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#291d14';
    d.fillRect(0, 0, s, s);
    const cx = s / 2;
    const cy = s / 2;
    // Gear teeth silhouette ring
    [d, e].forEach((ctx) => {
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 185, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cy, 115, 0, Math.PI * 2);
      ctx.stroke();
    });
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      d.save();
      d.translate(cx + Math.cos(a) * 195, cy + Math.sin(a) * 195);
      d.rotate(a);
      d.fillStyle = '#b45309';
      d.fillRect(-10, -10, 20, 20);
      d.restore();
    }
  });

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.28, metalness: 0.85 });
  const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.32, metalness: 0.82 });
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xf59e0b),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.55,
  });
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.6, 0.26, 24), deckMat);
  deck.position.y = -0.13;
  b.registerMesh(deck, deckMat, 'Clockwork Deck');

  // Giant Backdrop Brass Gears
  [
    [0, 3.2, -5.0, 2.2],
    [-3.1, 2.3, -4.8, 1.4],
    [3.1, 2.3, -4.8, 1.4],
  ].forEach(([gx, gy, gz, gr]) => {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(gr, 0.16, 8, 24), brassMat);
    rim.position.set(gx, gy, gz);
    b.registerMesh(rim, brassMat, 'Brass Gears');
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(gr * 0.25, gr * 0.25, 0.24, 12), copperMat);
    hub.rotation.x = Math.PI / 2;
    hub.position.set(gx, gy, gz);
    b.registerMesh(hub, copperMat);
  });

  b.addSpot(0xffedd5, 3.0, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  b.addPoint(0xf59e0b, 1.9, 13, [0, 2.8, -4.0]);
  return b.build();
}

// 19. ABYSSAL AQUARIUM DOME
export function createOceanAquariumStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_ocean_aquarium', 'Abyssal Aquarium Dome');
  const tex = makeCanvasPair(512, (d, e, s) => {
    const grad = d.createRadialGradient(s / 2, s / 2, 10, s / 2, s / 2, s / 2);
    grad.addColorStop(0, '#164e63');
    grad.addColorStop(0.7, '#083344');
    grad.addColorStop(1, '#041c2c');
    d.fillStyle = grad;
    d.fillRect(0, 0, s, s);
    [d, e].forEach((ctx) => {
      for (let r = 60; r <= 210; r += 50) {
        ctx.beginPath();
        ctx.arc(s / 2, s / 2, r, 0, Math.PI * 2);
        ctx.strokeStyle = '#22d3ee';
        ctx.lineWidth = 3;
        ctx.stroke();
      }
    });
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0x06b6d4),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.55,
    roughness: 0.16,
    metalness: 0.28,
  });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.9, 0.24, 32), deckMat);
  floor.position.y = -0.12;
  b.registerMesh(floor, deckMat, 'Aquarium Floor');

  const coralMat = new THREE.MeshStandardMaterial({ color: 0xfb7185, roughness: 0.55 });
  const jellyMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9 });
  [
    [-4.6, -2.5, 2.2],
    [4.6, -2.5, 2.2],
    [-3.2, -4.4, 3.0],
    [3.2, -4.4, 3.0],
  ].forEach(([cx, cz, ch]) => {
    const coral = new THREE.Mesh(new THREE.ConeGeometry(0.45, ch, 7), coralMat);
    coral.position.set(cx, ch * 0.5 - 0.12, cz);
    b.registerMesh(coral, coralMat, 'Coral Reef');
  });

  [
    [-2.4, 3.8, -3.5],
    [0, 4.5, -4.0],
    [2.4, 3.8, -3.5],
  ].forEach(([jx, jy, jz]) => {
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), jellyMat);
    bell.position.set(jx, jy, jz);
    b.registerMesh(bell, jellyMat, 'Glow Jellyfish');
  });

  b.addSpot(0xcffafe, 3.0, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  b.addPoint(0x06b6d4, 2.0, 14, [0, 3.5, -3.5]);
  return b.build();
}

// 20. OBSIDIAN MAGMA FORGE
export function createFireVolcanoStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_fire_volcano', 'Obsidian Magma Forge');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#18181b';
    d.fillRect(0, 0, s, s);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      [d, e].forEach((ctx) => {
        ctx.beginPath();
        ctx.moveTo(s / 2, s / 2);
        ctx.lineTo(s / 2 + Math.cos(a) * 240, s / 2 + Math.sin(a) * 240);
        ctx.strokeStyle = i % 2 === 0 ? '#f97316' : '#ef4444';
        ctx.lineWidth = 4;
        ctx.stroke();
      });
    }
  });

  const lavaSeaMat = new THREE.MeshBasicMaterial({ color: 0xea580c });
  const lavaPool = new THREE.Mesh(new THREE.CircleGeometry(11, 24), lavaSeaMat);
  lavaPool.rotation.x = -Math.PI / 2;
  lavaPool.position.y = -0.36;
  b.registerMesh(lavaPool, lavaSeaMat, 'Magma Pool');

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xff5500),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.72,
    roughness: 0.72,
  });
  const crag = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.6, 0.28, 9), rockMat);
  crag.position.y = -0.14;
  b.registerMesh(crag, rockMat, 'Obsidian Dais');

  const spireMat = new THREE.MeshStandardMaterial({ color: 0x27272a, roughness: 0.8, flatShading: true });
  [
    [-4.8, -3.2, 4.0],
    [-2.5, -5.0, 5.2],
    [2.5, -5.0, 5.2],
    [4.8, -3.2, 4.0],
  ].forEach(([sx, sz, sh]) => {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.95, sh, 5), spireMat);
    spike.position.set(sx, sh * 0.45, sz);
    b.registerMesh(spike, spireMat, 'Basalt Spires');
  });

  b.addSpot(0xffedd5, 2.9, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  b.addPoint(0xf97316, 2.2, 14, [0, 2.2, -3.5]);
  return b.build();
}

// 21. STARLIGHT CAROUSEL PAVILION
export function createPastelCarouselStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_pastel_carousel', 'Starlight Carousel');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#fff1f2';
    d.fillRect(0, 0, s, s);
    const cx = s / 2;
    const cy = s / 2;
    for (let i = 0; i < 12; i++) {
      d.beginPath();
      d.moveTo(cx, cy);
      d.arc(cx, cy, s / 2, (i / 12) * Math.PI * 2, ((i + 1) / 12) * Math.PI * 2);
      d.closePath();
      d.fillStyle = i % 2 === 0 ? '#fbcfe8' : '#bae6fd';
      d.fill();
    }
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(cx, cy, 165, 0, Math.PI * 2);
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 6;
      ctx.stroke();
    });
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xfde047),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.35,
    roughness: 0.2,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.6, 0.24, 24), deckMat);
  base.position.y = -0.12;
  b.registerMesh(base, deckMat, 'Carousel Deck');

  const goldPoleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.2, metalness: 0.85 });
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + ((i + 0.5) / 6) * Math.PI;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 4.6, 10), goldPoleMat);
    pole.position.set(Math.cos(a) * 4.8, 2.3, Math.sin(a) * 4.8);
    b.registerMesh(pole, goldPoleMat, 'Carousel Poles');
  }
  const crownMat = new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.3 });
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(5.6, 1.5, 16), crownMat);
  canopy.position.set(0, 5.2, -1.2);
  b.registerMesh(canopy, crownMat, 'Carousel Canopy');

  b.addSpot(0xffffff, 3.0, 22, Math.PI * 0.48, [0, 7.2, 1.2], [0, 0, 0]);
  return b.build();
}

// 22. CHROME MIRROR HALL
export function createMirrorLabyrinthStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_mirror_labyrinth', 'Chrome Mirror Hall');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#0f172a';
    d.fillRect(0, 0, s, s);
    for (let x = 0; x < s; x += 64) {
      for (let y = 0; y < s; y += 64) {
        d.fillStyle = ((x + y) / 64) % 2 === 0 ? '#334155' : '#1e293b';
        d.fillRect(x + 2, y + 2, 60, 60);
      }
    }
    [d, e].forEach((ctx) => {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 4;
      ctx.strokeRect(32, 32, s - 64, s - 64);
    });
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0x94a3b8),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.85,
  });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.24, 9.0), deckMat);
  floor.position.set(0, -0.12, -0.4);
  b.registerMesh(floor, deckMat, 'Chrome Floor');

  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.06, metalness: 0.95 });
  for (let i = -3; i <= 3; i++) {
    const a = (i / 4) * 0.95;
    const mono = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.4, 0.16), chromeMat);
    mono.position.set(Math.sin(a) * 5.2, 2.2, -Math.cos(a) * 4.8);
    mono.rotation.y = -a;
    b.registerMesh(mono, chromeMat, 'Mirror Monoliths');
  }

  b.addSpot(0xffffff, 3.1, 24, Math.PI * 0.46, [0, 7.5, 1.0], [0, 0, 0]);
  return b.build();
}

// 23. RETRO 80S SYNTHWAVE GRID
export function createRetroArcadeStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_retro_arcade', 'Retro 80s Synthwave');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#120428';
    d.fillRect(0, 0, s, s);
    const step = s / 12;
    for (let i = 0; i <= 12; i++) {
      const p = i * step;
      [d, e].forEach((ctx) => {
        ctx.strokeStyle = i % 2 === 0 ? '#ff007f' : '#00f0ff';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(p, 0);
        ctx.lineTo(p, s);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, p);
        ctx.lineTo(s, p);
        ctx.stroke();
      });
    }
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.72,
    roughness: 0.25,
    metalness: 0.3,
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.24, 9.6), deckMat);
  deck.position.set(0, -0.12, -0.6);
  b.registerMesh(deck, deckMat, 'Synth Grid');

  const pyrMat = new THREE.MeshBasicMaterial({ color: 0x00f0ff, wireframe: true });
  [-4.4, 4.4].forEach((px) => {
    const pyr = new THREE.Mesh(new THREE.ConeGeometry(2.2, 3.4, 4), pyrMat);
    pyr.position.set(px, 1.7, -4.6);
    b.registerMesh(pyr, pyrMat, 'Neon Pyramids');
  });

  const sunMat = new THREE.MeshBasicMaterial({ color: 0xff2a85 });
  const sun = new THREE.Mesh(new THREE.CircleGeometry(2.8, 32), sunMat);
  sun.position.set(0, 3.1, -6.2);
  b.registerMesh(sun, sunMat, 'Synth Sun');

  b.addSpot(0xfbcfe8, 2.9, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 24. MOMIJI AUTUMN PAVILION
export function createAutumnMapleStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_autumn_maple', 'Momiji Autumn Pavilion');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#3b1d12';
    d.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 32) {
      d.fillStyle = (y / 32) % 2 === 0 ? '#4d2618' : '#3d1e13';
      d.fillRect(0, y, s, 30);
    }
    [d, e].forEach((ctx) => {
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 5;
      ctx.strokeRect(20, 20, s - 40, s - 40);
    });
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xea580c),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.4,
    roughness: 0.55,
  });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.24, 7.6), deckMat);
  floor.position.set(0, -0.12, -0.6);
  b.registerMesh(floor, deckMat, 'Cedar Deck');

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x291811, roughness: 0.85 });
  const leafRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });
  const leafGoldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.6 });
  [-4.2, 4.2].forEach((tx, idx) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 3.4, 8), trunkMat);
    trunk.position.set(tx, 1.7, -3.5);
    b.registerMesh(trunk, trunkMat, 'Maple Trees');
    const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(1.6, 1), idx === 0 ? leafRedMat : leafGoldMat);
    crown.position.set(tx, 3.8, -3.5);
    b.registerMesh(crown, idx === 0 ? leafRedMat : leafGoldMat);
  });

  b.addSpot(0xffedd5, 3.0, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 25. WINTER CRYSTAL SNOWGLOBE
export function createWinterSnowglobeStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_winter_snowglobe', 'Winter Crystal Snowglobe');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#dbeafe';
    d.fillRect(0, 0, s, s);
    const cx = s / 2;
    const cy = s / 2;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      [d, e].forEach((ctx) => {
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(cx + Math.cos(a) * 220, cy + Math.sin(a) * 220);
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 4;
        ctx.stroke();
      });
    }
  });

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0x7dd3fc),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.6, 0.24, 32), snowMat);
  base.position.y = -0.12;
  b.registerMesh(base, snowMat, 'Snowfloor');

  const pineMat = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.55 });
  [-4.4, -2.8, 2.8, 4.4].forEach((px, i) => {
    const h = i === 1 || i === 2 ? 3.8 : 2.9;
    const pine = new THREE.Mesh(new THREE.ConeGeometry(0.95, h, 8), pineMat);
    pine.position.set(px, h * 0.5, -4.0);
    b.registerMesh(pine, pineMat, 'Snow Pines');
  });

  b.addSpot(0xf0f9ff, 3.0, 22, Math.PI * 0.48, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 26. GOLDEN SOLAR TEMPLE
export function createEgyptSolarStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_egypt_solar', 'Golden Solar Temple');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#85582a';
    d.fillRect(0, 0, s, s);
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 170, 0, Math.PI * 2);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 6;
      ctx.stroke();
    });
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xfbbf24),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.42,
    roughness: 0.72,
  });
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.1, 0.28, 8), stoneMat);
  dais.position.y = -0.14;
  b.registerMesh(dais, stoneMat, 'Solar Sandstone');

  const sandMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.85 });
  [-4.0, 4.0].forEach((ox) => {
    const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.5, 4.8, 4), sandMat);
    obelisk.position.set(ox, 2.4, -4.2);
    b.registerMesh(obelisk, sandMat, 'Obelisks');
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.65, 4), goldMat);
    tip.position.set(ox, 5.12, -4.2);
    b.registerMesh(tip, goldMat);
  });

  const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(1.15, 20, 16), goldMat);
  sunOrb.position.set(0, 3.6, -5.2);
  b.registerMesh(sunOrb, goldMat, 'Solar Disc');

  b.addSpot(0xfef3c7, 3.1, 22, Math.PI * 0.46, [0, 7.2, 1.2], [0, 0, 0]);
  return b.build();
}

// 27. MIDNIGHT METRO PLATFORM
export function createCyberTrainStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_cyber_train', 'Midnight Metro Platform');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#1e293b';
    d.fillRect(0, 0, s, s);
    // Yellow tactile metro warning strip
    [d, e].forEach((ctx) => {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(0, s - 56, s, 28);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(0, 24, s, 10);
    });
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.45,
    roughness: 0.5,
  });
  const plat = new THREE.Mesh(new THREE.BoxGeometry(12.4, 0.30, 6.8), deckMat);
  plat.position.set(0, -0.15, -0.6);
  b.registerMesh(plat, deckMat, 'Metro Platform');

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.8 });
  [-4.4, 0, 4.4].forEach((px) => {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.5, 0.32), steelMat);
    col.position.set(px, 2.25, -3.5);
    b.registerMesh(col, steelMat, 'Metro Pillars');
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.65, 0.14), new THREE.MeshBasicMaterial({ color: 0x0ea5e9 }));
  sign.position.set(0, 3.7, -3.3);
  b.registerMesh(sign, sign.material as THREE.Material, 'Station Sign');

  b.addSpot(0xf8fafc, 3.0, 22, Math.PI * 0.48, [0, 7.0, 1.0], [0, 0, 0]);
  return b.build();
}

// 28. BLOSSOM MEADOW GARDEN
export function createFlowerMeadowStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_flower_meadow', 'Blossom Meadow Garden');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#14532d';
    d.fillRect(0, 0, s, s);
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 165, 0, Math.PI * 2);
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 6;
      ctx.stroke();
    });
  });

  const grassMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xf472b6),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.35,
    roughness: 0.78,
  });
  const lawn = new THREE.Mesh(new THREE.CylinderGeometry(5.8, 6.2, 0.24, 32), grassMat);
  lawn.position.y = -0.12;
  b.registerMesh(lawn, grassMat, 'Meadow Lawn');

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 });
  const budColors = [0xf472b6, 0xfacc15, 0xc084fc, 0xfb7185];
  [-4.4, -2.6, 2.6, 4.4].forEach((fx, i) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.4, 8), stemMat);
    stem.position.set(fx, 1.2, -3.6);
    b.registerMesh(stem, stemMat, 'Giant Blooms');
    const budMat = new THREE.MeshStandardMaterial({ color: budColors[i], emissive: new THREE.Color(budColors[i]), emissiveIntensity: 0.25 });
    const bud = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), budMat);
    bud.position.set(fx, 2.55, -3.6);
    b.registerMesh(bud, budMat);
  });

  b.addSpot(0xfffbeb, 3.0, 22, Math.PI * 0.48, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 29. THUNDER TESLA COIL ARENA
export function createLightningStormStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_lightning_storm', 'Thunder Tesla Arena');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#0f172a';
    d.fillRect(0, 0, s, s);
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 175, 0, Math.PI * 2);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.stroke();
    });
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0x38bdf8),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    metalness: 0.6,
  });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.9, 0.24, 16), deckMat);
  pad.position.y = -0.12;
  b.registerMesh(pad, deckMat, 'Tesla Pad');

  const copperMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.28, metalness: 0.85 });
  const arcMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
  [
    [-4.6, -3.8],
    [4.6, -3.8],
    [-4.6, 2.4],
    [4.6, 2.4],
  ].forEach(([tx, tz]) => {
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.35, 3.8, 12), copperMat);
    tower.position.set(tx, 1.9, tz);
    b.registerMesh(tower, copperMat, 'Tesla Coils');
    const toroid = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.16, 10, 24), arcMat);
    toroid.rotation.x = Math.PI / 2;
    toroid.position.set(tx, 3.9, tz);
    b.registerMesh(toroid, arcMat);
  });

  b.addSpot(0xe0f2fe, 3.0, 24, Math.PI * 0.46, [0, 7.4, 1.0], [0, 0, 0]);
  return b.build();
}

// 30. GRAND CHECKMATE BALLROOM
export function createRoyalChessStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_royal_chess', 'Grand Checkmate Ballroom');
  const tex = makeCanvasPair(512, (d, e, s) => {
    const tile = s / 8;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        d.fillStyle = (r + c) % 2 === 0 ? '#f1f5f9' : '#18181b';
        d.fillRect(c * tile, r * tile, tile, tile);
      }
    }
    [d, e].forEach((ctx) => {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 6;
      ctx.strokeRect(12, 12, s - 24, s - 24);
    });
  });

  const boardMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xfbbf24),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.35,
    roughness: 0.16,
    metalness: 0.2,
  });
  const board = new THREE.Mesh(new THREE.BoxGeometry(10.0, 0.24, 10.0), boardMat);
  board.position.y = -0.12;
  b.registerMesh(board, boardMat, 'Chessboard');

  const whitePiece = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2 });
  const blackPiece = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.2, metalness: 0.4 });
  [-4.2, 4.2].forEach((cx, i) => {
    const pMat = i === 0 ? whitePiece : blackPiece;
    const baseP = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.72, 2.8, 16), pMat);
    baseP.position.set(cx, 1.4, -4.0);
    b.registerMesh(baseP, pMat, 'Chess Rooks');
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.55, 0.5, 8), pMat);
    crown.position.set(cx, 3.05, -4.0);
    b.registerMesh(crown, pMat);
  });

  b.addSpot(0xffffff, 3.0, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 31. SWEET PATISSERIE CAFÉ
export function createCherryCafeteriaStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_cherry_cafeteria', 'Sweet Patisserie Café');
  const tex = makeCanvasPair(512, (d, e, s) => {
    const tile = s / 8;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        d.fillStyle = (r + c) % 2 === 0 ? '#fff7ed' : '#fda4af';
        d.fillRect(c * tile, r * tile, tile, tile);
      }
    }
    [d, e].forEach((ctx) => {
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 5;
      ctx.strokeRect(16, 16, s - 32, s - 32);
    });
  });

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xfb7185),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.3,
    roughness: 0.35,
  });
  const patio = new THREE.Mesh(new THREE.BoxGeometry(9.8, 0.22, 8.0), floorMat);
  patio.position.set(0, -0.11, -0.5);
  b.registerMesh(patio, floorMat, 'Bistro Patio');

  const creamMat = new THREE.MeshStandardMaterial({ color: 0xfff1f2, roughness: 0.5 });
  const pinkMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.45 });
  for (let i = -3; i <= 3; i++) {
    const awning = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.25, 1.6), Math.abs(i) % 2 === 0 ? pinkMat : creamMat);
    awning.position.set(i * 1.32, 3.8, -3.6);
    awning.rotation.x = 0.35;
    b.registerMesh(awning, awning.material as THREE.Material, 'Café Awning');
  }

  b.addSpot(0xfff1f2, 3.0, 22, Math.PI * 0.48, [0, 7.2, 1.2], [0, 0, 0]);
  return b.build();
}

// 32. MOONLIT SAMURAI DOJO
export function createSamuraiDojoStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_samurai_dojo', 'Moonlit Samurai Dojo');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#4a3d28';
    d.fillRect(0, 0, s, s);
    // Tatami mat borders
    d.strokeStyle = '#1c1917';
    d.lineWidth = 8;
    for (let x = 0; x < s; x += 128) {
      d.strokeRect(x, 0, 128, 256);
      d.strokeRect(x, 256, 128, 256);
    }
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 140, 0, Math.PI * 2);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 4;
      ctx.stroke();
    });
  });

  const tatamiMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xf59e0b),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.35,
    roughness: 0.72,
  });
  const dojoFloor = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.24, 8.2), tatamiMat);
  dojoFloor.position.set(0, -0.12, -0.6);
  b.registerMesh(dojoFloor, tatamiMat, 'Tatami Floor');

  const woodMat = new THREE.MeshStandardMaterial({ color: 0x291a10, roughness: 0.65 });
  const shojiMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  for (let i = -2; i <= 2; i++) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(1.75, 4.0, 0.12), shojiMat);
    panel.position.set(i * 1.9, 2.0, -4.4);
    b.registerMesh(panel, shojiMat, 'Shoji Screens');
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.2, 0.2), woodMat);
    post.position.set(i * 1.9 - 0.9, 2.1, -4.35);
    b.registerMesh(post, woodMat);
  }

  b.addSpot(0xfef3c7, 3.0, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 33. ORBITAL LAUNCH PAD
export function createSpaceShuttleStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_space_shuttle', 'Orbital Launch Pad');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#1e293b';
    d.fillRect(0, 0, s, s);
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 165, 0, Math.PI * 2);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 95, 0, Math.PI * 2);
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 4;
      ctx.stroke();
    });
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.65,
  });
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.2, 0.26, 16), deckMat);
  pad.position.y = -0.13;
  b.registerMesh(pad, deckMat, 'Thruster Pad');

  const whiteHull = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 });
  const orangeTank = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 });
  [-4.2, 4.2].forEach((bx) => {
    const booster = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.52, 5.2, 12), whiteHull);
    booster.position.set(bx, 2.6, -4.4);
    b.registerMesh(booster, whiteHull, 'Boosters');
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 12), orangeTank);
    nose.position.set(bx, 5.75, -4.4);
    b.registerMesh(nose, orangeTank);
  });

  b.addSpot(0xf8fafc, 3.1, 24, Math.PI * 0.46, [0, 7.5, 1.2], [0, 0, 0]);
  return b.build();
}

// 34. ENCHANTED MUSHROOM GLADE
export function createFairyForestStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_fairy_forest', 'Enchanted Mushroom Glade');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#0f291e';
    d.fillRect(0, 0, s, s);
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 165, 0, Math.PI * 2);
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 5;
      ctx.stroke();
    });
  });

  const mossMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0x34d399),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.45,
    roughness: 0.78,
  });
  const glade = new THREE.Mesh(new THREE.CylinderGeometry(5.6, 6.0, 0.24, 24), mossMat);
  glade.position.y = -0.12;
  b.registerMesh(glade, mossMat, 'Moss Glade');

  const stalkMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 });
  const capA = new THREE.MeshStandardMaterial({ color: 0x06b6d4, emissive: new THREE.Color(0x0891b2), emissiveIntensity: 0.55 });
  const capB = new THREE.MeshStandardMaterial({ color: 0xd946ef, emissive: new THREE.Color(0xa21caf), emissiveIntensity: 0.55 });
  [
    [-4.4, -2.8, 2.2, true],
    [-2.4, -4.5, 3.0, false],
    [2.4, -4.5, 3.0, true],
    [4.4, -2.8, 2.2, false],
  ].forEach(([mx, mz, mh, isA]) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, mh as number, 10), stalkMat);
    stem.position.set(mx as number, (mh as number) * 0.5, mz as number);
    b.registerMesh(stem, stalkMat, 'Glow Mushrooms');
    const cMat = isA ? capA : capB;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.85, 14), cMat);
    cap.position.set(mx as number, (mh as number) + 0.3, mz as number);
    b.registerMesh(cap, cMat);
  });

  b.addSpot(0xd1fae5, 3.0, 22, Math.PI * 0.48, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 35. 70S MIRRORBALL DISCO
export function createDiscoFeverStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_disco_fever', '70s Mirrorball Disco');
  const tex = makeCanvasPair(512, (d, e, s) => {
    const cols = ['#ec4899', '#3b82f6', '#eab308', '#22c55e', '#a855f7'];
    const tile = s / 8;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const col = cols[(r * 3 + c * 2) % cols.length];
        d.fillStyle = col;
        e.fillStyle = col;
        d.fillRect(c * tile + 4, r * tile + 4, tile - 8, tile - 8);
        e.fillRect(c * tile + 6, r * tile + 6, tile - 12, tile - 12);
      }
    }
  });

  const discoMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.65,
    roughness: 0.14,
    metalness: 0.3,
  });
  const floor = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.24, 9.6), discoMat);
  floor.position.y = -0.12;
  b.registerMesh(floor, discoMat, 'Disco Tiles');

  const ballMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.05, metalness: 0.96, flatShading: true });
  const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(1.1, 1), ballMat);
  ball.position.set(0, 4.6, -2.5);
  b.registerMesh(ball, ballMat, 'Mirrorball');

  b.addSpot(0xffffff, 3.0, 22, Math.PI * 0.48, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 36. LASER PRISM PYRAMID
export function createPyramidLaserStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_pyramid_laser', 'Laser Prism Pyramid');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#090d16';
    d.fillRect(0, 0, s, s);
    [d, e].forEach((ctx) => {
      ctx.strokeStyle = '#00f5ff';
      ctx.lineWidth = 6;
      ctx.strokeRect(36, 36, s - 72, s - 72);
      ctx.strokeStyle = '#ff4fd8';
      ctx.lineWidth = 4;
      ctx.strokeRect(96, 96, s - 192, s - 192);
    });
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.65,
    roughness: 0.22,
  });
  const base = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.24, 9.2), deckMat);
  base.position.y = -0.12;
  b.registerMesh(base, deckMat, 'Laser Base');

  const wireMat = new THREE.MeshBasicMaterial({ color: 0x00f5ff, wireframe: true });
  const prismCage = new THREE.Mesh(new THREE.ConeGeometry(6.2, 6.2, 4), wireMat);
  prismCage.rotation.y = Math.PI / 4;
  prismCage.position.y = 3.1;
  b.registerMesh(prismCage, wireMat, 'Laser Pyramid Cage');

  b.addSpot(0xffffff, 3.0, 22, Math.PI * 0.48, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 37. SKY GALLEON DECK
export function createPirateGalleonStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_pirate_galleon', 'Sky Galleon Deck');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#452715';
    d.fillRect(0, 0, s, s);
    for (let y = 0; y < s; y += 32) {
      d.fillStyle = (y / 32) % 2 === 0 ? '#5c341d' : '#4a2916';
      d.fillRect(0, y, s, 30);
    }
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 145, 0, Math.PI * 2);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.stroke();
    });
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xfbbf24),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.35,
    roughness: 0.65,
  });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(8.6, 0.30, 10.6), deckMat);
  hull.position.set(0, -0.15, -0.5);
  b.registerMesh(hull, deckMat, 'Galleon Deck');

  const mastMat = new THREE.MeshStandardMaterial({ color: 0x3b2112, roughness: 0.75 });
  const sailMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85, side: THREE.DoubleSide });
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 5.8, 10), mastMat);
  mast.position.set(0, 2.9, -4.4);
  b.registerMesh(mast, mastMat, 'Ship Mast');

  const sail = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 3.2), sailMat);
  sail.position.set(0, 3.4, -4.1);
  b.registerMesh(sail, sailMat, 'Billowing Sail');

  b.addSpot(0xffedd5, 3.0, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 38. MONARCH BUTTERFLY STAGE
export function createButterflySanctuaryStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_butterfly_sanctuary', 'Monarch Wing Stage');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#241436';
    d.fillRect(0, 0, s, s);
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 175, 0, Math.PI * 2);
      ctx.strokeStyle = '#fb923c';
      ctx.lineWidth = 5;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 120, 0, Math.PI * 2);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 4;
      ctx.stroke();
    });
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.5,
    roughness: 0.24,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.5, 0.24, 32), deckMat);
  base.position.y = -0.12;
  b.registerMesh(base, deckMat, 'Butterfly Dais');

  const wingMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: new THREE.Color(0xc2410c),
    emissiveIntensity: 0.45,
    roughness: 0.25,
    side: THREE.DoubleSide,
  });
  [-2.6, 2.6].forEach((wx, i) => {
    const upper = new THREE.Mesh(new THREE.CircleGeometry(2.1, 16), wingMat);
    upper.position.set(wx, 3.0, -3.8);
    upper.rotation.y = i === 0 ? 0.35 : -0.35;
    b.registerMesh(upper, wingMat, 'Butterfly Wings');
    const lower = new THREE.Mesh(new THREE.CircleGeometry(1.4, 16), wingMat);
    lower.position.set(wx * 0.85, 1.4, -3.6);
    lower.rotation.y = i === 0 ? 0.35 : -0.35;
    b.registerMesh(lower, wingMat);
  });

  b.addSpot(0xffedd5, 3.0, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 39. FROST-IRON VALHALLA STAGE
export function createVikingHallStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_viking_hall', 'Frost-Iron Valhalla');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#27272a';
    d.fillRect(0, 0, s, s);
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 165, 0, Math.PI * 2);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 5;
      ctx.stroke();
    });
  });

  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0x38bdf8),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.48,
    roughness: 0.72,
  });
  const dais = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.9, 0.26, 8), stoneMat);
  dais.position.y = -0.13;
  b.registerMesh(dais, stoneMat, 'Rune Stone');

  const timberMat = new THREE.MeshStandardMaterial({ color: 0x452b18, roughness: 0.8 });
  const shieldMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.3, metalness: 0.82 });
  [-4.2, -2.2, 2.2, 4.2].forEach((px) => {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.38, 4.2, 0.38), timberMat);
    post.position.set(px, 2.1, -4.4);
    b.registerMesh(post, timberMat, 'Timber Pillars');
    const shield = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.1, 16), shieldMat);
    shield.rotation.x = Math.PI / 2;
    shield.position.set(px, 2.4, -4.16);
    b.registerMesh(shield, shieldMat, 'Iron Shields');
  });

  b.addSpot(0xe0f2fe, 3.0, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 40. ARCANE GRAND LIBRARY
export function createLibraryArcaneStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_library_arcane', 'Arcane Grand Library');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#291c14';
    d.fillRect(0, 0, s, s);
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 175, 0, Math.PI * 2);
      ctx.strokeStyle = '#c084fc';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 115, 0, Math.PI * 2);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.stroke();
    });
  });

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.48,
    roughness: 0.35,
  });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(5.4, 5.8, 0.24, 32), floorMat);
  floor.position.y = -0.12;
  b.registerMesh(floor, floorMat, 'Library Floor');

  const oakMat = new THREE.MeshStandardMaterial({ color: 0x452212, roughness: 0.65 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.22, metalness: 0.85 });
  [-4.2, -2.1, 2.1, 4.2].forEach((sx) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.4, 0.6), oakMat);
    shelf.position.set(sx, 2.2, -4.6);
    b.registerMesh(shelf, oakMat, 'Bookshelves');
  });

  const astrolabe = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.06, 8, 32), goldMat);
  astrolabe.position.set(0, 3.2, -4.1);
  b.registerMesh(astrolabe, goldMat, 'Arcane Astrolabe');

  b.addSpot(0xfef3c7, 3.0, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 41. MOONLIGHT DESERT OASIS
export function createDesertOasisStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_desert_oasis', 'Moonlight Desert Oasis');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#b48a5a';
    d.fillRect(0, 0, s, s);
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 160, 0, Math.PI * 2);
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 5;
      ctx.stroke();
    });
  });

  const poolMat = new THREE.MeshStandardMaterial({ color: 0x0d9488, roughness: 0.14, metalness: 0.45 });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(11, 28), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = -0.32;
  b.registerMesh(pool, poolMat, 'Oasis Pool');

  const sandMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0x2dd4bf),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.4,
    roughness: 0.72,
  });
  const island = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 5.4, 0.24, 24), sandMat);
  island.position.y = -0.12;
  b.registerMesh(island, sandMat, 'Oasis Island');

  const archMat = new THREE.MeshStandardMaterial({ color: 0xe7c288, roughness: 0.6 });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(3.6, 0.28, 10, 28, Math.PI), archMat);
  arch.position.set(0, 1.2, -4.0);
  b.registerMesh(arch, archMat, 'Oasis Arch');

  b.addSpot(0xfef3c7, 3.0, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 42. NEON GRAND PRIX PADDOCK
export function createCircuitRacerStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_circuit_racer', 'Neon Grand Prix Paddock');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#1f2937';
    d.fillRect(0, 0, s, s);
    // Red/White racing curbs along left & right + checkered start/finish line
    for (let y = 0; y < s; y += 32) {
      d.fillStyle = (y / 32) % 2 === 0 ? '#ef4444' : '#f8fafc';
      d.fillRect(10, y, 22, 32);
      d.fillRect(s - 32, y, 22, 32);
    }
    for (let x = 36; x < s - 36; x += 32) {
      d.fillStyle = (x / 32) % 2 === 0 ? '#ffffff' : '#111827';
      d.fillRect(x, 220, 32, 32);
      d.fillStyle = (x / 32) % 2 === 1 ? '#ffffff' : '#111827';
      d.fillRect(x, 252, 32, 32);
    }
    e.fillStyle = '#00f5ff';
    e.fillRect(36, 12, s - 72, 6);
  });

  const roadMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0x00f5ff),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.55,
    roughness: 0.45,
  });
  const track = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.22, 11.0), roadMat);
  track.position.y = -0.11;
  b.registerMesh(track, roadMat, 'Race Grid');

  const gantryMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.35, metalness: 0.8 });
  [-4.2, 4.2].forEach((gx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 4.2, 0.32), gantryMat);
    leg.position.set(gx, 2.1, -3.6);
    b.registerMesh(leg, gantryMat, 'Pit Gantry');
  });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(8.8, 0.65, 0.45), gantryMat);
  bridge.position.set(0, 4.1, -3.6);
  b.registerMesh(bridge, gantryMat);

  b.addSpot(0xffffff, 3.0, 22, Math.PI * 0.48, [0, 7.2, 1.2], [0, 0, 0]);
  return b.build();
}

// 43. JADE WATERFALL TERRACE
export function createBambooWaterfallStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_bamboo_waterfall', 'Jade Waterfall Terrace');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#13382e';
    d.fillRect(0, 0, s, s);
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 165, 0, Math.PI * 2);
      ctx.strokeStyle = '#2dd4bf';
      ctx.lineWidth = 5;
      ctx.stroke();
    });
  });

  const jadeMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0x2dd4bf),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.45,
    roughness: 0.25,
    metalness: 0.25,
  });
  const terrace = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.7, 0.24, 16), jadeMat);
  terrace.position.y = -0.12;
  b.registerMesh(terrace, jadeMat, 'Jade Terrace');

  const fallMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.8 });
  const cascade = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.0), fallMat);
  cascade.position.set(0, 2.5, -5.0);
  b.registerMesh(cascade, fallMat, 'Waterfall Curtain');

  const rockMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, flatShading: true });
  [-3.8, 3.8].forEach((rx) => {
    const cliff = new THREE.Mesh(new THREE.DodecahedronGeometry(1.8, 0), rockMat);
    cliff.scale.set(1, 2.4, 1);
    cliff.position.set(rx, 2.0, -4.8);
    b.registerMesh(cliff, rockMat, 'Jade Cliffs');
  });

  b.addSpot(0xccfbf1, 3.0, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 44. MIDNIGHT CLOCKTOWER SPIRE
export function createClocktowerNightStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_clocktower_night', 'Midnight Clocktower');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#18181b';
    d.fillRect(0, 0, s, s);
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 180, 0, Math.PI * 2);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 5;
      ctx.stroke();
    });
  });

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0xfbbf24),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.45,
    roughness: 0.45,
  });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(5.3, 5.7, 0.24, 12), floorMat);
  floor.position.y = -0.12;
  b.registerMesh(floor, floorMat, 'Clocktower Platform');

  const faceMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
  const face = new THREE.Mesh(new THREE.CircleGeometry(2.5, 32), faceMat);
  face.position.set(0, 3.3, -5.0);
  b.registerMesh(face, faceMat, 'Clock Face');

  const handMat = new THREE.MeshStandardMaterial({ color: 0x09090b, roughness: 0.3, metalness: 0.8 });
  const hand1 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.8, 0.08), handMat);
  hand1.position.set(0, 4.0, -4.92);
  b.registerMesh(hand1, handMat);
  const hand2 = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.08), handMat);
  hand2.position.set(0.55, 3.3, -4.92);
  b.registerMesh(hand2, handMat);

  b.addSpot(0xfef3c7, 3.0, 22, Math.PI * 0.46, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}

// 45. EMERALD BOTANICAL GAZEBO
export function createEmeraldGazeboStage(): LoadedMMDStage {
  const b = createStageBuilder('builtin_idol_emerald_gazebo', 'Emerald Botanical Gazebo');
  const tex = makeCanvasPair(512, (d, e, s) => {
    d.fillStyle = '#143326';
    d.fillRect(0, 0, s, s);
    [d, e].forEach((ctx) => {
      ctx.beginPath();
      ctx.arc(s / 2, s / 2, 180, 0, Math.PI * 2);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 5;
      ctx.stroke();
    });
  });

  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: tex.diffuse,
    emissive: new THREE.Color(0x4ade80),
    emissiveMap: tex.emissive,
    emissiveIntensity: 0.45,
    roughness: 0.32,
  });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.9, 0.24, 24), deckMat);
  floor.position.y = -0.12;
  b.registerMesh(floor, deckMat, 'Botanical Floor');

  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.3, metalness: 0.72 });
  for (let i = 0; i < 6; i++) {
    const a = Math.PI + ((i + 0.5) / 6) * Math.PI;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.13, 4.4, 10), brassMat);
    col.position.set(Math.cos(a) * 5.0, 2.2, Math.sin(a) * 5.0);
    b.registerMesh(col, brassMat, 'Gazebo Pillars');
  }
  const crown = new THREE.Mesh(new THREE.TorusGeometry(5.0, 0.11, 8, 32), brassMat);
  crown.rotation.x = Math.PI / 2;
  crown.position.y = 4.4;
  b.registerMesh(crown, brassMat, 'Gazebo Crown');

  const trim = new THREE.Mesh(new THREE.RingGeometry(4.85, 5.02, 32), neonOverlayMat(0x4ade80));
  trim.rotation.x = -Math.PI / 2;
  trim.position.y = 0.004;
  b.registerMesh(trim, trim.material as THREE.Material);

  b.addSpot(0xf0fdf4, 3.0, 24, Math.PI * 0.48, [0, 7.2, 1.0], [0, 0, 0]);
  return b.build();
}
