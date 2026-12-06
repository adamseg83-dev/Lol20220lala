import * as THREE from 'three';
import { BuiltinStageCatalogItem, BuiltinStagePreset, LoadedMMDStage, ModelPartInfo } from '../types';
import {
  createAngelicCloudStage,
  createArcticAuroraStage,
  createCandyPopStage,
  createCyberMechaStage,
  createGalaxyOrbitStage,
  createGoldenOperaStage,
  createGothicMoonStage,
  createHoloMatrixStage,
  createMatsuriLanternStage,
  createNeonShibuyaStage,
  createPrismCrystalStage,
  createSakuraShrineStage,
  createStarlightRooftopStage,
  createSunsetBeachStage,
} from './IdolConcertStages';
import {
  createAutumnMapleStage,
  createBambooWaterfallStage,
  createBambooZenStage,
  createButterflySanctuaryStage,
  createCherryCafeteriaStage,
  createCircuitRacerStage,
  createClocktowerNightStage,
  createCyberTrainStage,
  createDesertOasisStage,
  createDiscoFeverStage,
  createEgyptSolarStage,
  createEmeraldGazeboStage,
  createFairyForestStage,
  createFireVolcanoStage,
  createFlowerMeadowStage,
  createLibraryArcaneStage,
  createLightningStormStage,
  createMirrorLabyrinthStage,
  createOceanAquariumStage,
  createPastelCarouselStage,
  createPirateGalleonStage,
  createPyramidLaserStage,
  createRetroArcadeStage,
  createRoyalChessStage,
  createSamuraiDojoStage,
  createSpaceShuttleStage,
  createSteampunkClockStage,
  createVelvetJazzStage,
  createVikingHallStage,
  createWinterSnowglobeStage,
} from './MoreIdolStages';

export const BUILTIN_STAGE_CATALOG: BuiltinStageCatalogItem[] = [
  { preset: 'cyber_arena', stageId: 'builtin_cyber_arena', name: 'Cyber Arena Stage', shortName: 'Cyber Arena', accentHex: '#00f5ff', category: 'arena' },
  { preset: 'idol_concert', stageId: 'builtin_idol_stage', name: 'Classic Idol Dome', shortName: '01 Classic Dome', accentHex: '#ff4fd8', category: 'idol' },
  { preset: 'idol_sakura_shrine', stageId: 'builtin_idol_sakura_shrine', name: 'Sakura Shrine Pavilion', shortName: '02 Sakura Shrine', accentHex: '#ff85b8', category: 'idol' },
  { preset: 'idol_prism_crystal', stageId: 'builtin_idol_prism_crystal', name: 'Prism Crystal Cathedral', shortName: '03 Prism Crystal', accentHex: '#7df9ff', category: 'idol' },
  { preset: 'idol_starlight_rooftop', stageId: 'builtin_idol_starlight_rooftop', name: 'Starlight Rooftop Live', shortName: '04 Star Rooftop', accentHex: '#fbbf24', category: 'idol' },
  { preset: 'idol_neon_shibuya', stageId: 'builtin_idol_neon_shibuya', name: 'Neon Shibuya Street', shortName: '05 Shibuya Live', accentHex: '#ff6b00', category: 'idol' },
  { preset: 'idol_galaxy_orbit', stageId: 'builtin_idol_galaxy_orbit', name: 'Galaxy Orbital Platform', shortName: '06 Galaxy Orbit', accentHex: '#c084fc', category: 'idol' },
  { preset: 'idol_golden_opera', stageId: 'builtin_idol_golden_opera', name: 'Royal Golden Opera', shortName: '07 Golden Opera', accentHex: '#f5c451', category: 'idol' },
  { preset: 'idol_candy_pop', stageId: 'builtin_idol_candy_pop', name: 'Candy Pop Wonderland', shortName: '08 Candy Pop', accentHex: '#ff66b2', category: 'idol' },
  { preset: 'idol_gothic_moon', stageId: 'builtin_idol_gothic_moon', name: 'Gothic Crimson Moon', shortName: '09 Gothic Moon', accentHex: '#ef4444', category: 'idol' },
  { preset: 'idol_sunset_beach', stageId: 'builtin_idol_sunset_beach', name: 'Sunset Ocean Pier', shortName: '10 Sunset Pier', accentHex: '#fb7185', category: 'idol' },
  { preset: 'idol_matsuri_lantern', stageId: 'builtin_idol_matsuri_lantern', name: 'Matsuri Lantern Stage', shortName: '11 Matsuri Taiko', accentHex: '#ff8c1a', category: 'idol' },
  { preset: 'idol_holo_matrix', stageId: 'builtin_idol_holo_matrix', name: 'Holo Matrix Digital Cube', shortName: '12 Holo Matrix', accentHex: '#00ffaa', category: 'idol' },
  { preset: 'idol_arctic_aurora', stageId: 'builtin_idol_arctic_aurora', name: 'Arctic Aurora Glacier', shortName: '13 Arctic Aurora', accentHex: '#34d399', category: 'idol' },
  { preset: 'idol_cyber_mecha', stageId: 'builtin_idol_cyber_mecha', name: 'Mecha Hangar Launch Bay', shortName: '14 Mecha Hangar', accentHex: '#ff8800', category: 'idol' },
  { preset: 'idol_angelic_cloud', stageId: 'builtin_idol_angelic_cloud', name: 'Celestial Halo Sanctuary', shortName: '15 Celestial Halo', accentHex: '#fde68a', category: 'idol' },
  { preset: 'idol_velvet_jazz', stageId: 'builtin_idol_velvet_jazz', name: 'Velvet Jazz Lounge', shortName: '16 Velvet Jazz', accentHex: '#fbbf24', category: 'idol' },
  { preset: 'idol_bamboo_zen', stageId: 'builtin_idol_bamboo_zen', name: 'Bamboo Zen Courtyard', shortName: '17 Bamboo Zen', accentHex: '#84cc16', category: 'idol' },
  { preset: 'idol_steampunk_clock', stageId: 'builtin_idol_steampunk_clock', name: 'Steampunk Gear Theatre', shortName: '18 Steampunk', accentHex: '#d97706', category: 'idol' },
  { preset: 'idol_ocean_aquarium', stageId: 'builtin_idol_ocean_aquarium', name: 'Deep Ocean Aquarium', shortName: '19 Aquarium Dome', accentHex: '#38bdf8', category: 'idol' },
  { preset: 'idol_fire_volcano', stageId: 'builtin_idol_fire_volcano', name: 'Volcanic Ember Crater', shortName: '20 Fire Crater', accentHex: '#f97316', category: 'idol' },
  { preset: 'idol_pastel_carousel', stageId: 'builtin_idol_pastel_carousel', name: 'Pastel Dream Carousel', shortName: '21 Carousel', accentHex: '#f472b6', category: 'idol' },
  { preset: 'idol_mirror_labyrinth', stageId: 'builtin_idol_mirror_labyrinth', name: 'Mirror Prism Labyrinth', shortName: '22 Mirror Hall', accentHex: '#67e8f9', category: 'idol' },
  { preset: 'idol_retro_arcade', stageId: 'builtin_idol_retro_arcade', name: '80s Retro Synthwave Arcade', shortName: '23 Retro Arcade', accentHex: '#d946ef', category: 'idol' },
  { preset: 'idol_autumn_maple', stageId: 'builtin_idol_autumn_maple', name: 'Autumn Crimson Maple', shortName: '24 Autumn Maple', accentHex: '#ea580c', category: 'idol' },
  { preset: 'idol_winter_snowglobe', stageId: 'builtin_idol_winter_snowglobe', name: 'Crystal Winter Snowglobe', shortName: '25 Snowglobe', accentHex: '#93c5fd', category: 'idol' },
  { preset: 'idol_egypt_solar', stageId: 'builtin_idol_egypt_solar', name: 'Egyptian Solar Temple', shortName: '26 Solar Temple', accentHex: '#eab308', category: 'idol' },
  { preset: 'idol_cyber_train', stageId: 'builtin_idol_cyber_train', name: 'Neon Skytrain Station', shortName: '27 Skytrain', accentHex: '#22d3ee', category: 'idol' },
  { preset: 'idol_flower_meadow', stageId: 'builtin_idol_flower_meadow', name: 'Spring Blossom Meadow', shortName: '28 Flower Meadow', accentHex: '#f9a8d4', category: 'idol' },
  { preset: 'idol_lightning_storm', stageId: 'builtin_idol_lightning_storm', name: 'Tesla Storm Generator', shortName: '29 Tesla Storm', accentHex: '#60a5fa', category: 'idol' },
  { preset: 'idol_royal_chess', stageId: 'builtin_idol_royal_chess', name: 'Royal Monarch Chessboard', shortName: '30 Royal Chess', accentHex: '#e2e8f0', category: 'idol' },
  { preset: 'idol_cherry_cafeteria', stageId: 'builtin_idol_cherry_cafeteria', name: 'Sweet Cherry Maid Cafe', shortName: '31 Cherry Cafe', accentHex: '#fb7185', category: 'idol' },
  { preset: 'idol_samurai_dojo', stageId: 'builtin_idol_samurai_dojo', name: 'Grand Samurai Dojo', shortName: '32 Samurai Dojo', accentHex: '#dc2626', category: 'idol' },
  { preset: 'idol_space_shuttle', stageId: 'builtin_idol_space_shuttle', name: 'Starship Command Deck', shortName: '33 Space Deck', accentHex: '#38bdf8', category: 'idol' },
  { preset: 'idol_fairy_forest', stageId: 'builtin_idol_fairy_forest', name: 'Bioluminescent Fairy Woods', shortName: '34 Fairy Woods', accentHex: '#4ade80', category: 'idol' },
  { preset: 'idol_disco_fever', stageId: 'builtin_idol_disco_fever', name: 'Midnight Disco Fever', shortName: '35 Disco Fever', accentHex: '#f0abfc', category: 'idol' },
  { preset: 'idol_pyramid_laser', stageId: 'builtin_idol_pyramid_laser', name: 'Laser Pyramid Nexus', shortName: '36 Laser Pyramid', accentHex: '#2dd4bf', category: 'idol' },
  { preset: 'idol_pirate_galleon', stageId: 'builtin_idol_pirate_galleon', name: 'Moonlit Pirate Galleon', shortName: '37 Pirate Ship', accentHex: '#f59e0b', category: 'idol' },
  { preset: 'idol_butterfly_sanctuary', stageId: 'builtin_idol_butterfly_sanctuary', name: 'Crystal Butterfly Conservatory', shortName: '38 Butterfly', accentHex: '#a78bfa', category: 'idol' },
  { preset: 'idol_viking_hall', stageId: 'builtin_idol_viking_hall', name: 'Valhalla Viking Great Hall', shortName: '39 Viking Hall', accentHex: '#fb923c', category: 'idol' },
  { preset: 'idol_library_arcane', stageId: 'builtin_idol_library_arcane', name: 'Arcane Floating Library', shortName: '40 Arcane Library', accentHex: '#c084fc', category: 'idol' },
  { preset: 'idol_desert_oasis', stageId: 'builtin_idol_desert_oasis', name: 'Arabian Nights Oasis', shortName: '41 Desert Oasis', accentHex: '#fcd34d', category: 'idol' },
  { preset: 'idol_circuit_racer', stageId: 'builtin_idol_circuit_racer', name: 'Grand Prix Neon Pit', shortName: '42 Circuit Pit', accentHex: '#ef4444', category: 'idol' },
  { preset: 'idol_bamboo_waterfall', stageId: 'builtin_idol_bamboo_waterfall', name: 'Jade Waterfall Sanctuary', shortName: '43 Jade Falls', accentHex: '#34d399', category: 'idol' },
  { preset: 'idol_clocktower_night', stageId: 'builtin_idol_clocktower_night', name: 'Midnight Bell Clocktower', shortName: '44 Clocktower', accentHex: '#fde047', category: 'idol' },
  { preset: 'idol_emerald_gazebo', stageId: 'builtin_idol_emerald_gazebo', name: 'Royal Botanical Gazebo', shortName: '45 Emerald Gazebo', accentHex: '#10b981', category: 'idol' },
];

export function resolveBuiltinStagePreset(stageIdOrPreset: string | null | undefined): BuiltinStagePreset | null {
  if (!stageIdOrPreset) return null;
  const found = BUILTIN_STAGE_CATALOG.find(
    (item) => item.stageId === stageIdOrPreset || item.preset === stageIdOrPreset
  );
  return found ? found.preset : null;
}

export function createBuiltinStage(preset: BuiltinStagePreset): LoadedMMDStage {
  switch (preset) {
    case 'cyber_arena':
      return createCyberArenaStage();
    case 'idol_concert':
      return createIdolConcertStage();
    case 'idol_sakura_shrine':
      return createSakuraShrineStage();
    case 'idol_prism_crystal':
      return createPrismCrystalStage();
    case 'idol_starlight_rooftop':
      return createStarlightRooftopStage();
    case 'idol_neon_shibuya':
      return createNeonShibuyaStage();
    case 'idol_galaxy_orbit':
      return createGalaxyOrbitStage();
    case 'idol_golden_opera':
      return createGoldenOperaStage();
    case 'idol_candy_pop':
      return createCandyPopStage();
    case 'idol_gothic_moon':
      return createGothicMoonStage();
    case 'idol_sunset_beach':
      return createSunsetBeachStage();
    case 'idol_matsuri_lantern':
      return createMatsuriLanternStage();
    case 'idol_holo_matrix':
      return createHoloMatrixStage();
    case 'idol_arctic_aurora':
      return createArcticAuroraStage();
    case 'idol_cyber_mecha':
      return createCyberMechaStage();
    case 'idol_angelic_cloud':
      return createAngelicCloudStage();
    case 'idol_velvet_jazz':
      return createVelvetJazzStage();
    case 'idol_bamboo_zen':
      return createBambooZenStage();
    case 'idol_steampunk_clock':
      return createSteampunkClockStage();
    case 'idol_ocean_aquarium':
      return createOceanAquariumStage();
    case 'idol_fire_volcano':
      return createFireVolcanoStage();
    case 'idol_pastel_carousel':
      return createPastelCarouselStage();
    case 'idol_mirror_labyrinth':
      return createMirrorLabyrinthStage();
    case 'idol_retro_arcade':
      return createRetroArcadeStage();
    case 'idol_autumn_maple':
      return createAutumnMapleStage();
    case 'idol_winter_snowglobe':
      return createWinterSnowglobeStage();
    case 'idol_egypt_solar':
      return createEgyptSolarStage();
    case 'idol_cyber_train':
      return createCyberTrainStage();
    case 'idol_flower_meadow':
      return createFlowerMeadowStage();
    case 'idol_lightning_storm':
      return createLightningStormStage();
    case 'idol_royal_chess':
      return createRoyalChessStage();
    case 'idol_cherry_cafeteria':
      return createCherryCafeteriaStage();
    case 'idol_samurai_dojo':
      return createSamuraiDojoStage();
    case 'idol_space_shuttle':
      return createSpaceShuttleStage();
    case 'idol_fairy_forest':
      return createFairyForestStage();
    case 'idol_disco_fever':
      return createDiscoFeverStage();
    case 'idol_pyramid_laser':
      return createPyramidLaserStage();
    case 'idol_pirate_galleon':
      return createPirateGalleonStage();
    case 'idol_butterfly_sanctuary':
      return createButterflySanctuaryStage();
    case 'idol_viking_hall':
      return createVikingHallStage();
    case 'idol_library_arcane':
      return createLibraryArcaneStage();
    case 'idol_desert_oasis':
      return createDesertOasisStage();
    case 'idol_circuit_racer':
      return createCircuitRacerStage();
    case 'idol_bamboo_waterfall':
      return createBambooWaterfallStage();
    case 'idol_clocktower_night':
      return createClocktowerNightStage();
    case 'idol_emerald_gazebo':
      return createEmeraldGazeboStage();
  }
}

/**
 * Creates high-detail procedural diffuse and emissive textures for the Cyber Arena platform.
 * Eliminates the "black floor up close" issue by providing luminous circuit tracks,
 * high-tech hex grid, and glowing center core markings.
 */
function createCyberArenaFloorTextures(): { diffuse: THREE.CanvasTexture; emissive: THREE.CanvasTexture } {
  const size = 1024;
  const dCanvas = document.createElement('canvas');
  dCanvas.width = size;
  dCanvas.height = size;
  const dCtx = dCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = size;
  eCanvas.height = size;
  const eCtx = eCanvas.getContext('2d')!;

  // 1. Diffuse Background: Dark futuristic carbon-slate with smooth radial depth gradient
  const grad = dCtx.createRadialGradient(size / 2, size / 2, 20, size / 2, size / 2, size / 2);
  grad.addColorStop(0, '#222b42');
  grad.addColorStop(0.4, '#1a2235');
  grad.addColorStop(0.85, '#121826');
  grad.addColorStop(1, '#0c101a');
  dCtx.fillStyle = grad;
  dCtx.fillRect(0, 0, size, size);

  // Emissive Background: Black
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;

  // 2. Cyber concentric circuit tracks
  const radii = [70, 140, 220, 310, 400, 485];
  radii.forEach((r, idx) => {
    // Subtle track groove on diffuse
    dCtx.beginPath();
    dCtx.arc(cx, cy, r, 0, Math.PI * 2);
    dCtx.strokeStyle = idx % 2 === 0 ? '#2c3b58' : '#222e44';
    dCtx.lineWidth = 4;
    dCtx.stroke();

    // Glowing neon circuit segments
    const isCyan = idx % 2 === 0;
    const color = isCyan ? '#00f5ff' : '#ff4fd8';
    const numDashes = 12 + idx * 6;
    for (let i = 0; i < numDashes; i++) {
      if (i % 3 === 0) continue; // broken dash effect
      const startA = (i / numDashes) * Math.PI * 2;
      const endA = startA + ((Math.PI * 2) / numDashes) * 0.65;

      dCtx.beginPath();
      dCtx.arc(cx, cy, r, startA, endA);
      dCtx.strokeStyle = color;
      dCtx.lineWidth = 2.5;
      dCtx.stroke();

      eCtx.beginPath();
      eCtx.arc(cx, cy, r, startA, endA);
      eCtx.strokeStyle = color;
      eCtx.lineWidth = 2.5;
      eCtx.stroke();
    }
  });

  // 3. Radial circuit bus lines & data ticks
  const spokes = 16;
  for (let s = 0; s < spokes; s++) {
    const angle = (s / spokes) * Math.PI * 2;
    const cosA = Math.cos(angle);
    const sinA = Math.sin(angle);

    dCtx.beginPath();
    dCtx.moveTo(cx + cosA * 70, cy + sinA * 70);
    dCtx.lineTo(cx + cosA * 485, cy + sinA * 485);
    dCtx.strokeStyle = '#293750';
    dCtx.lineWidth = 1.5;
    dCtx.stroke();

    // Neon nodes along spokes
    [140, 310, 485].forEach((dist, nIdx) => {
      const nx = cx + cosA * dist;
      const ny = cy + sinA * dist;
      const nColor = (s + nIdx) % 2 === 0 ? '#00f5ff' : '#ff4fd8';

      dCtx.beginPath();
      dCtx.arc(nx, ny, 4, 0, Math.PI * 2);
      dCtx.fillStyle = nColor;
      dCtx.fill();

      eCtx.beginPath();
      eCtx.arc(nx, ny, 4, 0, Math.PI * 2);
      eCtx.fillStyle = nColor;
      eCtx.fill();
    });
  }

  // 4. Center Core Dais Emblem (Concentric tech ring & crosshairs)
  dCtx.beginPath();
  dCtx.arc(cx, cy, 55, 0, Math.PI * 2);
  dCtx.fillStyle = '#26344e';
  dCtx.fill();
  dCtx.strokeStyle = '#00f5ff';
  dCtx.lineWidth = 3.5;
  dCtx.stroke();

  eCtx.beginPath();
  eCtx.arc(cx, cy, 55, 0, Math.PI * 2);
  eCtx.strokeStyle = '#00f5ff';
  eCtx.lineWidth = 3.5;
  eCtx.stroke();

  [-35, 35].forEach((offset) => {
    dCtx.beginPath();
    dCtx.moveTo(cx - 24, cy + offset);
    dCtx.lineTo(cx + 24, cy + offset);
    dCtx.strokeStyle = '#ff4fd8';
    dCtx.lineWidth = 2.5;
    dCtx.stroke();

    eCtx.beginPath();
    eCtx.moveTo(cx - 24, cy + offset);
    dCtx.lineTo(cx + 24, cy + offset);
    eCtx.strokeStyle = '#ff4fd8';
    eCtx.lineWidth = 2.5;
    eCtx.stroke();
  });

  const diffuse = new THREE.CanvasTexture(dCanvas);
  diffuse.colorSpace = THREE.SRGBColorSpace;
  diffuse.generateMipmaps = true;

  const emissive = new THREE.CanvasTexture(eCanvas);
  emissive.generateMipmaps = true;

  return { diffuse, emissive };
}

/**
 * Creates high-detail procedural diffuse and emissive textures for the Idol Concert Stage deck.
 * Renders glossy acrylic concert tiles, center idol star performer emblem, and illuminated LED edge runners.
 */
function createIdolConcertFloorTextures(): { diffuse: THREE.CanvasTexture; emissive: THREE.CanvasTexture } {
  const size = 1024;
  const dCanvas = document.createElement('canvas');
  dCanvas.width = size;
  dCanvas.height = size;
  const dCtx = dCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = size;
  eCanvas.height = size;
  const eCtx = eCanvas.getContext('2d')!;

  // 1. Diffuse Background: Luxury glossy concert stage obsidian/indigo lacquer
  dCtx.fillStyle = '#1c2338';
  dCtx.fillRect(0, 0, size, size);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, size, size);

  // 2. High-end stage parquet acrylic tile grid (8x8 tiles with beveled glossy seams)
  const tileSize = size / 8;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const isAlt = (r + c) % 2 === 0;
      dCtx.fillStyle = isAlt ? '#222b44' : '#1d253a';
      dCtx.fillRect(c * tileSize + 2, r * tileSize + 2, tileSize - 4, tileSize - 4);

      // Subtle bevel highlight
      dCtx.strokeStyle = '#2f3b5e';
      dCtx.lineWidth = 1.5;
      dCtx.strokeRect(c * tileSize + 2, r * tileSize + 2, tileSize - 4, tileSize - 4);
    }
  }

  const cx = size / 2;
  const cy = size / 2;

  // 3. Center Idol Performance Diamond & Star Emblem
  const drawStar = (ctx: CanvasRenderingContext2D, color: string, rOut: number, rIn: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? rOut : rIn;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 3.5;
    ctx.stroke();
    ctx.restore();
  };

  drawStar(dCtx, '#ffbb33', 140, 55);
  drawStar(eCtx, '#ffbb33', 140, 55);
  drawStar(dCtx, '#ff4fd8', 190, 85);
  drawStar(eCtx, '#ff4fd8', 190, 85);

  // 4. Perimeter LED Runner Strips along stage edges
  const runnerMargin = 30;
  [dCtx, eCtx].forEach((ctx) => {
    ctx.strokeStyle = '#ffbb33';
    ctx.lineWidth = 4;
    ctx.strokeRect(runnerMargin, runnerMargin, size - runnerMargin * 2, size - runnerMargin * 2);

    ctx.strokeStyle = '#ff4fd8';
    ctx.lineWidth = 2;
    ctx.strokeRect(runnerMargin + 14, runnerMargin + 14, size - (runnerMargin + 14) * 2, size - (runnerMargin + 14) * 2);
  });

  // Corner Stage Chevrons (Directional performer indicators)
  const drawChevron = (ctx: CanvasRenderingContext2D, x: number, y: number, rot: number) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-25, -15);
    ctx.lineTo(0, 15);
    ctx.lineTo(25, -15);
    ctx.strokeStyle = '#ffbb33';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  };

  const corners = [
    { x: 90, y: 90, r: Math.PI * 0.25 },
    { x: size - 90, y: 90, r: -Math.PI * 0.25 },
    { x: size - 90, y: size - 90, r: -Math.PI * 0.75 },
    { x: 90, y: size - 90, r: Math.PI * 0.75 },
  ];
  corners.forEach((c) => {
    drawChevron(dCtx, c.x, c.y, c.r);
    drawChevron(eCtx, c.x, c.y, c.r);
  });

  const diffuse = new THREE.CanvasTexture(dCanvas);
  diffuse.colorSpace = THREE.SRGBColorSpace;
  diffuse.generateMipmaps = true;

  const emissive = new THREE.CanvasTexture(eCanvas);
  emissive.generateMipmaps = true;

  return { diffuse, emissive };
}

/**
 * Creates high-detail procedural textures for the front catwalk runway.
 */
function createCatwalkFloorTextures(): { diffuse: THREE.CanvasTexture; emissive: THREE.CanvasTexture } {
  const w = 512;
  const h = 1024;
  const dCanvas = document.createElement('canvas');
  dCanvas.width = w;
  dCanvas.height = h;
  const dCtx = dCanvas.getContext('2d')!;

  const eCanvas = document.createElement('canvas');
  eCanvas.width = w;
  eCanvas.height = h;
  const eCtx = eCanvas.getContext('2d')!;

  dCtx.fillStyle = '#1a2034';
  dCtx.fillRect(0, 0, w, h);

  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  // Runway steps (horizontal grooves every 80px)
  for (let y = 40; y < h; y += 80) {
    dCtx.strokeStyle = '#273350';
    dCtx.lineWidth = 2;
    dCtx.beginPath();
    dCtx.moveTo(20, y);
    dCtx.lineTo(w - 20, y);
    dCtx.stroke();
  }

  // Glowing runway center dash line
  for (let y = 30; y < h - 40; y += 70) {
    [dCtx, eCtx].forEach((ctx) => {
      ctx.strokeStyle = '#ffbb33';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w / 2, y);
      ctx.lineTo(w / 2, y + 40);
      ctx.stroke();
    });
  }

  // Runway glowing outer guide lines
  [30, w - 30].forEach((x, idx) => {
    const col = idx === 0 ? '#ff4fd8' : '#ffbb33';
    [dCtx, eCtx].forEach((ctx) => {
      ctx.strokeStyle = col;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(x, 20);
      ctx.lineTo(x, h - 20);
      ctx.stroke();
    });
  });

  const diffuse = new THREE.CanvasTexture(dCanvas);
  diffuse.colorSpace = THREE.SRGBColorSpace;
  diffuse.generateMipmaps = true;

  const emissive = new THREE.CanvasTexture(eCanvas);
  emissive.generateMipmaps = true;

  return { diffuse, emissive };
}

/**
 * Creates a procedural Cyber Arena stage with multi-tiered glowing neon platforms,
 * perimeter pylons, cyber trusses, and vibrant illuminated floor shaders.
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
    mesh.castShadow = false;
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

  const cyberTex = createCyberArenaFloorTextures();

  // 1. Lower Outer Dais (Octagonal / 32-gon platform)
  // Stepped lower tier (Top at Y = -0.06m) to physically prevent coplanar z-fighting with the center performance dais
  const baseGeo = new THREE.CylinderGeometry(9.8, 10.4, 0.20, 32);
  const baseMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: cyberTex.diffuse,
    emissive: new THREE.Color(0x00f5ff),
    emissiveMap: cyberTex.emissive,
    emissiveIntensity: 0.5,
    roughness: 0.32,
    metalness: 0.22,
    side: THREE.FrontSide,
  });
  const baseMesh = new THREE.Mesh(baseGeo, baseMat);
  baseMesh.position.y = -0.16; // Top face is at Y = -0.06
  registerMesh(baseMesh, baseMat);

  // 2. Outer Glowing Neon Ring (Sits on lower outer tier with polygonOffset)
  const ringGeo = new THREE.RingGeometry(9.5, 9.85, 48);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x00f5ff,
    side: THREE.FrontSide,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = -0.058; // Sits cleanly on the outer platform tier
  registerMesh(ringMesh, ringMat);

  // 3. Center Elevated Performance Dais (Radius 4.7m, Top flush with character feet Y=0.0)
  const centerGeo = new THREE.CylinderGeometry(4.7, 4.9, 0.10, 32);
  const centerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: cyberTex.diffuse,
    emissive: new THREE.Color(0x00f5ff),
    emissiveMap: cyberTex.emissive,
    emissiveIntensity: 0.65,
    roughness: 0.24,
    metalness: 0.20,
    side: THREE.FrontSide,
  });
  const centerMesh = new THREE.Mesh(centerGeo, centerMat);
  centerMesh.position.y = -0.05; // Top face is precisely at Y = 0.0 (where character feet stand)
  registerMesh(centerMesh, centerMat);

  // 4. Center Inner Neon Core (Pulsing Magenta Circuit Ring on center dais)
  const coreRingGeo = new THREE.RingGeometry(4.55, 4.72, 40);
  const coreRingMat = new THREE.MeshBasicMaterial({
    color: 0xff4fd8,
    side: THREE.FrontSide,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const coreRingMesh = new THREE.Mesh(coreRingGeo, coreRingMat);
  coreRingMesh.rotation.x = -Math.PI / 2;
  coreRingMesh.position.y = 0.002;
  registerMesh(coreRingMesh, coreRingMat);

  // 5. Crosshair Radial Stage Guides (4 laser lines on outer platform tier)
  const lineMat = new THREE.MeshBasicMaterial({
    color: 0x00f5ff,
    side: THREE.FrontSide,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const lineGeo = new THREE.PlaneGeometry(0.08, 4.6);
  [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((rot) => {
    const spoke = new THREE.Mesh(lineGeo, lineMat);
    spoke.rotation.x = -Math.PI / 2;
    spoke.rotation.z = rot;
    spoke.position.set(Math.sin(rot) * 7.25, -0.058, Math.cos(rot) * 7.25);
    registerMesh(spoke, lineMat);
  });

  // 6. Perimeter Cyber Pylons (4 angular beacon towers with vertical neon light strips)
  const pylonPositions = [
    { x: 6.8, z: -5.8, forwardZ: 1 },
    { x: -6.8, z: -5.8, forwardZ: 1 },
    { x: 7.4, z: 4.8, forwardZ: -1 },
    { x: -7.4, z: 4.8, forwardZ: -1 },
  ];

  const pylonGeo = new THREE.BoxGeometry(0.45, 4.2, 0.45);
  const pylonMat = new THREE.MeshStandardMaterial({
    color: 0x1a2130,
    roughness: 0.3,
    metalness: 0.85,
    side: THREE.FrontSide,
  });
  const neonStripGeo = new THREE.PlaneGeometry(0.12, 3.8);
  const neonCyanStripMat = new THREE.MeshBasicMaterial({
    color: 0x00f5ff,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const neonPinkStripMat = new THREE.MeshBasicMaterial({
    color: 0xff4fd8,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  pylonPositions.forEach((pos, idx) => {
    const pylon = new THREE.Mesh(pylonGeo, pylonMat);
    pylon.position.set(pos.x, 2.0, pos.z);
    registerMesh(pylon, pylonMat);

    const strip = new THREE.Mesh(neonStripGeo, idx % 2 === 0 ? neonCyanStripMat : neonPinkStripMat);
    strip.position.set(pos.x, 2.0, pos.z + pos.forwardZ * 0.23);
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

  // 8. Overhead Stage Downlight (Illuminates center platform to eliminate black void up close)
  const stageSpot = new THREE.SpotLight(0x7df6ff, 2.8, 22, Math.PI * 0.42, 0.45, 1.2);
  stageSpot.position.set(0, 7.5, 0);
  stageSpot.target.position.set(0, 0, 0);
  stageSpot.layers.set(1);
  stageSpot.castShadow = false;
  root.add(stageSpot);
  root.add(stageSpot.target);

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
 * backstage vertical LED light columns, overhead lighting truss, and illuminated floor acrylic shaders.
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
    mesh.castShadow = false;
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

  const idolTex = createIdolConcertFloorTextures();
  const catwalkTex = createCatwalkFloorTextures();

  // 1. Main Stage Deck (Width 13m, Depth 8m, Height 0.28m)
  // Positioned from Z = -5.8 to Z = +2.2, Top face at Y = 0.0
  const deckGeo = new THREE.BoxGeometry(13.0, 0.28, 8.0);
  const deckMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: idolTex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: idolTex.emissive,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.22,
    side: THREE.FrontSide,
  });
  const deckMesh = new THREE.Mesh(deckGeo, deckMat);
  deckMesh.position.set(0, -0.14, -1.8);
  registerMesh(deckMesh, deckMat);

  // 2. Front Catwalk Runway (Extends forward from Z = 2.2 to Z = 7.0 into the audience)
  // Length 4.8m, starts precisely at the front edge of the main deck (Z = +2.20)
  // ZERO penetration into the deck body, completely eliminating the coplanar z-fighting patch!
  const catwalkGeo = new THREE.BoxGeometry(2.6, 0.28, 4.8);
  const catwalkMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: catwalkTex.diffuse,
    emissive: new THREE.Color(0xffffff),
    emissiveMap: catwalkTex.emissive,
    emissiveIntensity: 0.55,
    roughness: 0.22,
    metalness: 0.22,
    side: THREE.FrontSide,
  });
  const catwalkMesh = new THREE.Mesh(catwalkGeo, catwalkMat);
  catwalkMesh.position.set(0, -0.14, 4.6); // Back edge is at 4.6 - 2.4 = 2.20! Front edge is at 4.6 + 2.4 = 7.00!
  registerMesh(catwalkMesh, catwalkMat);

  // 3. Catwalk Neon Edge Strips (Amber / Pink Glow) with polygonOffset to prevent depth flicker
  const stripMatL = new THREE.MeshBasicMaterial({
    color: 0xffe135,
    side: THREE.FrontSide,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const stripMatR = new THREE.MeshBasicMaterial({
    color: 0xff4fd8,
    side: THREE.FrontSide,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const stripGeo = new THREE.PlaneGeometry(0.08, 4.76);

  const stripL = new THREE.Mesh(stripGeo, stripMatL);
  stripL.rotation.x = -Math.PI / 2;
  stripL.position.set(-1.26, 0.003, 4.6);
  registerMesh(stripL, stripMatL);

  const stripR = new THREE.Mesh(stripGeo, stripMatR);
  stripR.rotation.x = -Math.PI / 2;
  stripR.position.set(1.26, 0.003, 4.6);
  registerMesh(stripR, stripMatR);

  // 4. Sleek metallic transition seam threshold between Main Deck and Catwalk (at Z = 2.2)
  const seamGeo = new THREE.PlaneGeometry(2.6, 0.04);
  const seamMat = new THREE.MeshBasicMaterial({
    color: 0xffeedd,
    side: THREE.FrontSide,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const seamMesh = new THREE.Mesh(seamGeo, seamMat);
  seamMesh.rotation.x = -Math.PI / 2;
  seamMesh.position.set(0, 0.003, 2.2);
  registerMesh(seamMesh, seamMat);

  // 5. Backstage LED Columns (8 vertical columns with warm and cyan stage lights)
  const colGeo = new THREE.BoxGeometry(0.3, 4.5, 0.15);
  const colMat = new THREE.MeshStandardMaterial({
    color: 0x1d2232,
    roughness: 0.4,
    metalness: 0.8,
    side: THREE.FrontSide,
  });
  const ledLightCyan = new THREE.MeshBasicMaterial({
    color: 0x00f5ff,
    side: THREE.FrontSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const ledLightWarm = new THREE.MeshBasicMaterial({
    color: 0xffaa44,
    side: THREE.FrontSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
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

  // 6. Overhead Concert Lighting Rig / Truss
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
  const spotGlowMat = new THREE.MeshBasicMaterial({ color: 0xfff5ea, depthWrite: false });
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

  // 6. Overhead Concert Downlights (Illuminates performance deck & runway so floor is never black)
  const stageSpot = new THREE.SpotLight(0xffeedd, 3.2, 24, Math.PI * 0.44, 0.4, 1.2);
  stageSpot.position.set(0, 7.5, -1.8);
  stageSpot.target.position.set(0, 0, -1.8);
  stageSpot.layers.set(1);
  stageSpot.castShadow = false;
  root.add(stageSpot);
  root.add(stageSpot.target);

  const runwaySpot = new THREE.SpotLight(0xff66dd, 2.2, 18, Math.PI * 0.32, 0.5, 1.2);
  runwaySpot.position.set(0, 6.0, 3.45);
  runwaySpot.target.position.set(0, 0, 3.45);
  runwaySpot.layers.set(1);
  runwaySpot.castShadow = false;
  root.add(runwaySpot);
  root.add(runwaySpot.target);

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
 * Disposes all GPU resources (geometries, materials, textures, lights) of a LoadedMMDStage safely once per resource.
 */
export function disposeStage(stage: LoadedMMDStage | null, scene: THREE.Scene) {
  if (!stage) return;
  scene.remove(stage.root);
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  const texs = new Set<THREE.Texture>();
  const lights: THREE.Light[] = [];

  stage.root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) geos.add(mesh.geometry);
      const matList = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      for (const m of matList) {
        mats.add(m);
        const std = m as THREE.MeshStandardMaterial;
        if (std.map) texs.add(std.map);
        if (std.emissiveMap) texs.add(std.emissiveMap);
      }
      if (typeof (mesh as THREE.InstancedMesh).dispose === 'function' && (mesh as THREE.InstancedMesh).isInstancedMesh) {
        (mesh as THREE.InstancedMesh).dispose();
      }
    } else if ((obj as THREE.Light).isLight) {
      lights.push(obj as THREE.Light);
    }
  });

  for (const light of lights) {
    const spot = light as THREE.SpotLight;
    if (spot.target && spot.target.parent) {
      spot.target.parent.remove(spot.target);
    }
    if (typeof light.dispose === 'function') light.dispose();
  }

  stage.root.clear();
  texs.forEach((t) => t.dispose());
  mats.forEach((m) => m.dispose());
  geos.forEach((g) => g.dispose());
}
