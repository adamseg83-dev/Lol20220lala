import * as THREE from 'three';
import { NeonLineColorPreset } from '../types';

const PARTICLE_COUNT = 72; // Zero-lag mobile budget (<0.05ms CPU + 1 draw call)
const LINE_SEGMENTS = 96;

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  grad.addColorStop(0.22, 'rgba(200,245,255,0.92)');
  grad.addColorStop(0.55, 'rgba(60,180,255,0.38)');
  grad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const LINE_PALETTES: Record<NeonLineColorPreset, { lineHex: number; headHex: number; tailHex: number }> = {
  electric_blue: { lineHex: 0x1d8cff, headHex: 0x7dd3fc, tailHex: 0x0066ff },
  cyan: { lineHex: 0x00f5ff, headHex: 0xcffafe, tailHex: 0x00b4d8 },
  magenta: { lineHex: 0xff4fd8, headHex: 0xfce7f3, tailHex: 0x9333ea },
  gold: { lineHex: 0xfbbf24, headHex: 0xfef3c7, tailHex: 0xf97316 },
  emerald: { lineHex: 0x10b981, headHex: 0xa7f3d0, tailHex: 0x06b6d4 },
  rainbow: { lineHex: 0x38bdf8, headHex: 0xffffff, tailHex: 0xf472b6 },
};

export class NeonLineSystem {
  readonly group: THREE.Group;
  private outerLine: THREE.LineLoop;
  private innerLine: THREE.LineLoop;
  private outerLineMat: THREE.LineBasicMaterial;
  private innerLineMat: THREE.LineBasicMaterial;

  private points: THREE.Points;
  private pointsMat: THREE.PointsMaterial;
  private spriteTex: THREE.CanvasTexture;
  private posAttr: THREE.BufferAttribute;
  private colAttr: THREE.BufferAttribute;
  private posArray: Float32Array;
  private colArray: Float32Array;

  // Pre-computed closed track waypoints for zero-allocation interpolation
  private outerPtsX = new Float32Array(LINE_SEGMENTS);
  private outerPtsZ = new Float32Array(LINE_SEGMENTS);
  private innerPtsX = new Float32Array(LINE_SEGMENTS);
  private innerPtsZ = new Float32Array(LINE_SEGMENTS);

  private colorPreset: NeonLineColorPreset = 'electric_blue';
  private speed = 1.2;
  private glow = 1.2;
  private enabled = true;
  private headColor = new THREE.Color(0x7dd3fc);
  private tailColor = new THREE.Color(0x0066ff);
  private tmpColor = new THREE.Color();

  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'NeonLineParticleSystem';

    // Build default circular + rounded perimeter guide lines
    this.buildTrackShape('circle', 4.65);

    const outerGeo = new THREE.BufferGeometry();
    const outerVerts = new Float32Array(LINE_SEGMENTS * 3);
    for (let i = 0; i < LINE_SEGMENTS; i++) {
      outerVerts[i * 3] = this.outerPtsX[i];
      outerVerts[i * 3 + 1] = 0.012;
      outerVerts[i * 3 + 2] = this.outerPtsZ[i];
    }
    outerGeo.setAttribute('position', new THREE.BufferAttribute(outerVerts, 3));

    const innerGeo = new THREE.BufferGeometry();
    const innerVerts = new Float32Array(LINE_SEGMENTS * 3);
    for (let i = 0; i < LINE_SEGMENTS; i++) {
      innerVerts[i * 3] = this.innerPtsX[i];
      innerVerts[i * 3 + 1] = 0.012;
      innerVerts[i * 3 + 2] = this.innerPtsZ[i];
    }
    innerGeo.setAttribute('position', new THREE.BufferAttribute(innerVerts, 3));

    this.outerLineMat = new THREE.LineBasicMaterial({
      color: 0x1d8cff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    this.innerLineMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    });

    this.outerLine = new THREE.LineLoop(outerGeo, this.outerLineMat);
    this.innerLine = new THREE.LineLoop(innerGeo, this.innerLineMat);
    this.outerLine.layers.set(1);
    this.innerLine.layers.set(1);
    this.outerLine.renderOrder = 2;
    this.innerLine.renderOrder = 2;
    this.group.add(this.outerLine, this.innerLine);

    this.posArray = new Float32Array(PARTICLE_COUNT * 3);
    this.colArray = new Float32Array(PARTICLE_COUNT * 3);
    this.posAttr = new THREE.BufferAttribute(this.posArray, 3);
    this.colAttr = new THREE.BufferAttribute(this.colArray, 3);
    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.colAttr.setUsage(THREE.DynamicDrawUsage);

    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', this.posAttr);
    pGeo.setAttribute('color', this.colAttr);

    this.spriteTex = createGlowSpriteTexture();
    this.pointsMat = new THREE.PointsMaterial({
      size: 0.34,
      map: this.spriteTex,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true,
    });

    this.points = new THREE.Points(pGeo, this.pointsMat);
    this.points.layers.set(1);
    this.points.frustumCulled = false;
    this.points.renderOrder = 3;
    this.group.add(this.points);
  }

  private buildTrackShape(shape: 'circle' | 'rect', radius: number) {
    for (let i = 0; i < LINE_SEGMENTS; i++) {
      const t = (i / LINE_SEGMENTS) * Math.PI * 2;
      if (shape === 'circle') {
        this.outerPtsX[i] = Math.cos(t) * radius;
        this.outerPtsZ[i] = Math.sin(t) * radius;
        this.innerPtsX[i] = Math.cos(t) * (radius * 0.58);
        this.innerPtsZ[i] = Math.sin(t) * (radius * 0.58);
      } else {
        // Superellipse / rounded stage perimeter
        const c = Math.cos(t);
        const s = Math.sin(t);
        const rx = Math.sign(c) * Math.pow(Math.abs(c), 0.52);
        const rz = Math.sign(s) * Math.pow(Math.abs(s), 0.52);
        this.outerPtsX[i] = rx * (radius * 1.05);
        this.outerPtsZ[i] = rz * (radius * 0.85) - 0.5;
        this.innerPtsX[i] = Math.cos(t) * (radius * 0.55);
        this.innerPtsZ[i] = Math.sin(t) * (radius * 0.55);
      }
    }
  }

  syncToStage(stageId: string | null | undefined, posX: number, posY: number, posZ: number, rotYDeg: number, scale: number) {
    const isRect = Boolean(
      stageId &&
        /idol_stage|sakura_shrine|starlight_rooftop|neon_shibuya|golden_opera|sunset_beach|matsuri_lantern|holo_matrix|velvet_jazz|retro_arcade|cyber_train|royal_chess|cherry_cafeteria|samurai_dojo|disco_fever|circuit_racer/.test(
          stageId
        )
    );
    const radius = stageId ? (stageId === 'builtin_cyber_arena' ? 4.66 : 4.45) : 3.6;
    this.buildTrackShape(isRect ? 'rect' : 'circle', radius);

    const outerPos = this.outerLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    const innerPos = this.innerLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < LINE_SEGMENTS; i++) {
      outerPos.setXYZ(i, this.outerPtsX[i], 0.012, this.outerPtsZ[i]);
      innerPos.setXYZ(i, this.innerPtsX[i], 0.012, this.innerPtsZ[i]);
    }
    outerPos.needsUpdate = true;
    innerPos.needsUpdate = true;

    this.group.position.set(posX, posY, posZ);
    this.group.rotation.y = (rotYDeg * Math.PI) / 180;
    this.group.scale.setScalar(scale);
  }

  configure(enabled: boolean, preset: NeonLineColorPreset, speed: number, glow: number) {
    this.enabled = enabled;
    this.group.visible = enabled;
    this.colorPreset = preset;
    this.speed = THREE.MathUtils.clamp(speed, 0.1, 4.0);
    this.glow = THREE.MathUtils.clamp(glow, 0.1, 2.5);

    const pal = LINE_PALETTES[preset];
    this.outerLineMat.color.setHex(pal.lineHex);
    this.innerLineMat.color.setHex(pal.headHex);
    this.outerLineMat.opacity = Math.min(1, 0.58 * this.glow);
    this.innerLineMat.opacity = Math.min(1, 0.42 * this.glow);
    this.headColor.setHex(pal.headHex);
    this.tailColor.setHex(pal.tailHex);
    this.pointsMat.size = 0.24 + this.glow * 0.14;
    this.pointsMat.opacity = Math.min(1, 0.72 + this.glow * 0.22);
  }

  update(timeSec: number) {
    if (!this.enabled) return;

    const tBase = timeSec * 0.16 * this.speed;
    if (this.colorPreset === 'rainbow') {
      this.outerLineMat.color.setHSL((timeSec * 0.18) % 1, 0.92, 0.58);
      this.innerLineMat.color.setHSL((timeSec * 0.18 + 0.35) % 1, 0.92, 0.65);
    }

    // 4 synchronized comet streams (2 on outer blue line, 2 counter-orbiting on inner line)
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const stream = i & 3; // 0..3
      const localIdx = i >> 2; // 0..17 within stream
      const streamSize = PARTICLE_COUNT >> 2;
      const trailFrac = localIdx / streamSize; // 0 = bright comet head, ~1 = faint tail spark

      const isInner = stream >= 2;
      const dirSign = (stream & 1) === 0 ? 1 : -1;
      const phaseOffset = (stream & 1) * 0.5;
      const uRaw = (tBase * (isInner ? 1.35 : 1.0) * dirSign + phaseOffset - trailFrac * 0.26 * dirSign) % 1;
      const u = uRaw < 0 ? uRaw + 1 : uRaw;

      const fIdx = u * LINE_SEGMENTS;
      const i0 = Math.floor(fIdx) % LINE_SEGMENTS;
      const i1 = (i0 + 1) % LINE_SEGMENTS;
      const frac = fIdx - Math.floor(fIdx);

      const arrX = isInner ? this.innerPtsX : this.outerPtsX;
      const arrZ = isInner ? this.innerPtsZ : this.outerPtsZ;

      const px = arrX[i0] + (arrX[i1] - arrX[i0]) * frac;
      const pz = arrZ[i0] + (arrZ[i1] - arrZ[i0]) * frac;

      // Fancy playful micro-flutter around the blue neon line (tight along the path)
      const flutterPhase = timeSec * 5.2 * this.speed + i * 0.85;
      const flutterAmt = trailFrac * 0.09;
      const py = 0.025 + Math.abs(Math.sin(flutterPhase)) * (0.04 + flutterAmt * 1.4);

      const idx3 = i * 3;
      this.posArray[idx3] = px + Math.cos(flutterPhase) * flutterAmt;
      this.posArray[idx3 + 1] = py;
      this.posArray[idx3 + 2] = pz + Math.sin(flutterPhase) * flutterAmt;

      const fade = (1.0 - trailFrac * 0.78) * Math.min(1.3, this.glow);
      if (this.colorPreset === 'rainbow') {
        this.tmpColor.setHSL((u + timeSec * 0.22 + stream * 0.25) % 1, 0.95, 0.62);
      } else {
        this.tmpColor.copy(this.headColor).lerp(this.tailColor, trailFrac);
      }
      this.colArray[idx3] = this.tmpColor.r * fade;
      this.colArray[idx3 + 1] = this.tmpColor.g * fade;
      this.colArray[idx3 + 2] = this.tmpColor.b * fade;
    }

    this.posAttr.needsUpdate = true;
    this.colAttr.needsUpdate = true;
  }

  dispose() {
    this.outerLine.geometry.dispose();
    this.innerLine.geometry.dispose();
    this.outerLineMat.dispose();
    this.innerLineMat.dispose();
    this.points.geometry.dispose();
    this.pointsMat.dispose();
    this.spriteTex.dispose();
  }
}
