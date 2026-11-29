import type { FlickerStyle } from '@/core/arenaTheme';
import Phaser from 'phaser';

const LIGHT_TEXTURE = 'arena:light';
const EMBER_TEXTURE = 'arena:ember';
const LIGHT_TEXTURE_SIZE = 128;
const LIGHT_BANDS = [
  { radius: 1, alpha: 0.25 },
  { radius: 0.78, alpha: 0.5 },
  { radius: 0.56, alpha: 0.78 },
  { radius: 0.34, alpha: 1 },
] as const;
const ROOM_LIGHT_REACH = 0.62;
const CANDLE_POOL_TILES = 1.6;
const CANDLE_GLOW_ALPHA = 0.3;
const TORCH_FLOOR_POOL_TILES = 4;
const TORCH_WALL_POOL_TILES = 1.7;
const FLOOR_TOP_ROW = 1;
const FLOOR_FORESHORTENING = 0.5;
const WALL_GLOW_TILES = 1.8;
const WALL_GLOW_ALPHA = 0.42;
const FLOOR_GLOW_ALPHA = 0.26;
const GLOW_FLICKER_ALPHA = 0.08;
const GLOW_FLICKER_MS = { min: 90, max: 170 } as const;
const GLOW_SCALE_JITTER = 0.06;
const NEON_STEADY_MS = { min: 700, max: 2200 } as const;
const NEON_DROP_MS = 60;
const NEON_DROP_ALPHA = 0.35;
const NEON_DROP_ONE_IN = 3;
const DATA_MOTE_SPEED = { min: -12, max: -5 } as const;
const EMBER_SPEED = { min: -26, max: -12 } as const;
const EMBER_INTERVAL_MS = 420;
const EMBER_LIFESPAN_MS = 1100;
const DARKNESS_DEPTH = -3.6;
const GLOW_DEPTH = -3.5;
export const TORCH_DEPTH = -3.4;

export interface LightingLayout {
  tile: number;
  left: number;
  top: number;
  width: number;
  height: number;
  roomWidth: number;
  roomHeight: number;
  torchPoints: readonly { x: number; flameY: number }[];
  floorLights: readonly { x: number; y: number }[];
  ambientDarkness: number;
  roomLight: number;
  lightColor: number;
  darknessColor: number;
  sparkColors: readonly number[];
  flicker: FlickerStyle;
  steadyLight: boolean;
}

export interface ArenaLighting {
  setVisible(visible: boolean): void;
  destroy(): void;
}

function lightBandAlpha(distance: number): number {
  let alpha = 0;
  for (const band of LIGHT_BANDS) if (distance <= band.radius) alpha = band.alpha;
  return alpha;
}

function ensureLightTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(LIGHT_TEXTURE)) return;
  const texture = scene.textures.createCanvas(LIGHT_TEXTURE, LIGHT_TEXTURE_SIZE, LIGHT_TEXTURE_SIZE);
  if (!texture) return;
  const context = texture.getContext();
  const image = context.createImageData(LIGHT_TEXTURE_SIZE, LIGHT_TEXTURE_SIZE);
  const center = LIGHT_TEXTURE_SIZE / 2;
  for (let y = 0; y < LIGHT_TEXTURE_SIZE; y++) {
    for (let x = 0; x < LIGHT_TEXTURE_SIZE; x++) {
      const distance = Math.hypot(x + 0.5 - center, y + 0.5 - center) / center;
      const index = (y * LIGHT_TEXTURE_SIZE + x) * 4;
      image.data.set([255, 255, 255, Math.round(lightBandAlpha(distance) * 255)], index);
    }
  }
  context.putImageData(image, 0, 0);
  texture.refresh();
}

function ensureEmberTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(EMBER_TEXTURE)) return;
  scene.make.graphics({}, false).fillStyle(0xffffff).fillRect(0, 0, 1, 1).generateTexture(EMBER_TEXTURE, 1, 1).destroy();
}

function lightScale(radiusPx: number): number {
  return (radiusPx * 2) / LIGHT_TEXTURE_SIZE;
}

function planeRects(layout: LightingLayout) {
  const floorTop = layout.tile * FLOOR_TOP_ROW;
  return {
    floorTop,
    wall: new Phaser.Geom.Rectangle(layout.left, layout.top, layout.width, floorTop - layout.top),
    floor: new Phaser.Geom.Rectangle(layout.left, floorTop, layout.width, layout.top + layout.height - floorTop),
  };
}

function paintDarkness(scene: Phaser.Scene, layout: LightingLayout): Phaser.GameObjects.RenderTexture {
  const darkness = scene.add.renderTexture(layout.left, layout.top, layout.width, layout.height).setOrigin(0).setDepth(DARKNESS_DEPTH);
  const { floorTop, wall, floor } = planeRects(layout);
  const toLocal = (x: number, y: number) => ({ x: x - layout.left, y: y - layout.top });
  const brush = scene.make.image({ key: LIGHT_TEXTURE }, false).setOrigin(0.5);
  const floorScale = lightScale(layout.tile * TORCH_FLOOR_POOL_TILES);
  darkness.fill(layout.darknessColor, layout.ambientDarkness, 0, floor.y - layout.top, floor.width, floor.height);
  brush.setScale(floorScale, floorScale * FLOOR_FORESHORTENING);
  for (const torch of layout.torchPoints) {
    const pool = toLocal(torch.x, floorTop);
    darkness.erase(brush, pool.x, pool.y);
  }
  brush.setScale(lightScale(layout.tile * CANDLE_POOL_TILES), lightScale(layout.tile * CANDLE_POOL_TILES) * FLOOR_FORESHORTENING);
  for (const light of layout.floorLights) {
    const pool = toLocal(light.x, light.y);
    darkness.erase(brush, pool.x, pool.y);
  }
  darkness.fill(layout.darknessColor, layout.ambientDarkness, 0, 0, wall.width, wall.height);
  brush.setScale(lightScale(layout.tile * TORCH_WALL_POOL_TILES));
  for (const torch of layout.torchPoints) {
    const pool = toLocal(torch.x, torch.flameY);
    darkness.erase(brush, pool.x, pool.y);
  }
  const roomCenter = toLocal(layout.roomWidth / 2, layout.roomHeight / 2);
  brush.setScale(lightScale(Math.max(layout.roomWidth, layout.roomHeight) * ROOM_LIGHT_REACH)).setAlpha(layout.roomLight);
  darkness.erase(brush, roomCenter.x, roomCenter.y);
  brush.destroy();
  return darkness;
}

function neonFlicker(scene: Phaser.Scene, glow: Phaser.GameObjects.Image): void {
  const baseAlpha = glow.alpha;
  const step = () => {
    if (!glow.active) return;
    const drops = Phaser.Math.Between(1, NEON_DROP_ONE_IN) === 1;
    scene.tweens.add({
      targets: glow,
      alpha: drops ? baseAlpha * NEON_DROP_ALPHA : baseAlpha,
      duration: drops ? NEON_DROP_MS : Phaser.Math.Between(NEON_STEADY_MS.min, NEON_STEADY_MS.max),
      yoyo: drops,
      onComplete: step,
    });
  };
  step();
}

function fireFlicker(scene: Phaser.Scene, glow: Phaser.GameObjects.Image): void {
  const baseAlpha = glow.alpha;
  const baseScaleX = glow.scaleX;
  const baseScaleY = glow.scaleY;
  const step = () => {
    if (!glow.active) return;
    const jitter = 1 + Phaser.Math.FloatBetween(-GLOW_SCALE_JITTER, GLOW_SCALE_JITTER);
    scene.tweens.add({
      targets: glow,
      alpha: baseAlpha + Phaser.Math.FloatBetween(-GLOW_FLICKER_ALPHA, GLOW_FLICKER_ALPHA),
      scaleX: baseScaleX * jitter,
      scaleY: baseScaleY * jitter,
      duration: Phaser.Math.Between(GLOW_FLICKER_MS.min, GLOW_FLICKER_MS.max),
      ease: 'Sine.InOut',
      onComplete: step,
    });
  };
  step();
}

function addGlow(scene: Phaser.Scene, color: number, x: number, y: number, radius: number, alpha: number, squash = 1): Phaser.GameObjects.Image {
  const scale = lightScale(radius);
  return scene.add
    .image(x, y, LIGHT_TEXTURE)
    .setScale(scale, scale * squash)
    .setTint(color)
    .setBlendMode(Phaser.BlendModes.ADD)
    .setAlpha(alpha)
    .setDepth(GLOW_DEPTH);
}

function planeMask(scene: Phaser.Scene, rect: Phaser.Geom.Rectangle): Phaser.Display.Masks.GeometryMask {
  const shape = scene.make.graphics({}, false).fillStyle(0xffffff).fillRectShape(rect);
  return shape.createGeometryMask();
}

function addGlows(scene: Phaser.Scene, layout: LightingLayout): { glows: Phaser.GameObjects.Image[]; masks: Phaser.Display.Masks.GeometryMask[] } {
  const { floorTop, wall, floor } = planeRects(layout);
  const wallMask = planeMask(scene, wall);
  const floorMask = planeMask(scene, floor);
  const glows = layout.torchPoints.flatMap((torch) => [
    addGlow(scene, layout.lightColor, torch.x, torch.flameY, layout.tile * WALL_GLOW_TILES, WALL_GLOW_ALPHA).setMask(wallMask),
    addGlow(scene, layout.lightColor, torch.x, floorTop, layout.tile * TORCH_FLOOR_POOL_TILES, FLOOR_GLOW_ALPHA, FLOOR_FORESHORTENING).setMask(floorMask),
  ]);
  for (const light of layout.floorLights) {
    glows.push(addGlow(scene, layout.lightColor, light.x, light.y, layout.tile * CANDLE_POOL_TILES, CANDLE_GLOW_ALPHA, FLOOR_FORESHORTENING).setMask(floorMask));
  }
  const flicker = layout.flicker === 'neon' ? neonFlicker : fireFlicker;
  if (!layout.steadyLight) for (const glow of glows) flicker(scene, glow);
  return { glows, masks: [wallMask, floorMask] };
}

function addEmbers(scene: Phaser.Scene, layout: LightingLayout): Phaser.GameObjects.Particles.ParticleEmitter[] {
  if (layout.steadyLight) return [];
  return layout.torchPoints.map((torch) =>
    scene.add
      .particles(torch.x, torch.flameY, EMBER_TEXTURE, {
        lifespan: EMBER_LIFESPAN_MS,
        frequency: EMBER_INTERVAL_MS,
        speedY: layout.flicker === 'neon' ? DATA_MOTE_SPEED : EMBER_SPEED,
        speedX: { min: -5, max: 5 },
        alpha: { start: 1, end: 0 },
        tint: [...layout.sparkColors],
        blendMode: Phaser.BlendModes.ADD,
      })
      .setDepth(GLOW_DEPTH),
  );
}

export function lightArena(scene: Phaser.Scene, layout: LightingLayout): ArenaLighting {
  ensureLightTexture(scene);
  ensureEmberTexture(scene);
  const darkness = paintDarkness(scene, layout);
  const { glows, masks } = addGlows(scene, layout);
  const embers = addEmbers(scene, layout);
  const parts: Phaser.GameObjects.GameObject[] = [darkness, ...glows, ...embers];
  return {
    setVisible(visible) {
      darkness.setVisible(visible);
      for (const glow of glows) glow.setVisible(visible);
      for (const emitter of embers) emitter.setVisible(visible).emitting = visible;
    },
    destroy() {
      scene.tweens.killTweensOf(glows);
      for (const part of parts) part.destroy();
      for (const mask of masks) mask.geometryMask.destroy();
    },
  };
}
