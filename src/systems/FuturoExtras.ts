import Phaser from 'phaser';
import type { DecorContext } from '@/core/arenaDecor';
import { emblemCenter, machineSlots, NEON_RING_INSET, ventCells, type Cell } from '@/core/futuroExtras';

const EMISSIVE_DEPTH = -3.45;
const MACHINE_ATLAS = 'atlas:pr08_maquinas_futuro';
const EMBLEM_ATLAS = 'atlas:pr09_chao_futuro';
const VENT_ATLAS = 'atlas:pr10_vapor_futuro';
const LIGHT_TEXTURE = 'arena:light';
const PULSE_COUNT = 2;
const PULSE_LAP_MS = 6000;
const PULSE_SCALE = 0.12;
const PULSE_ALPHA = 0.9;
export const FUTURO_EXTRA_ATLASES = [MACHINE_ATLAS, EMBLEM_ATLAS, VENT_ATLAS] as const;

export interface FuturoExtrasLayout {
  tile: number;
  cols: number;
  context: DecorContext;
  lightColor: number;
  steadyLight: boolean;
}

export interface FuturoExtras {
  floorLights: { x: number; y: number }[];
  setVisible(visible: boolean): void;
  destroy(): void;
}

function animated(scene: Phaser.Scene, x: number, y: number, atlas: string, key: string): Phaser.GameObjects.Sprite {
  const sprite = scene.add.sprite(x, y, atlas, `${key}_0`).setDepth(EMISSIVE_DEPTH);
  if (scene.anims.exists(key)) sprite.play({ key, startFrame: Math.floor(x) % 4 });
  return sprite;
}

function cellCenter(cell: Cell, tile: number): { x: number; y: number } {
  return { x: (cell.col + 0.5) * tile, y: (cell.row + 0.5) * tile };
}

function ringPoint(t: number, rect: Phaser.Geom.Rectangle): Phaser.Geom.Point {
  return Phaser.Geom.Rectangle.GetPoint(rect, t % 1, new Phaser.Geom.Point());
}

interface Pulses {
  images: Phaser.GameObjects.Image[];
  tweens: Phaser.Tweens.Tween[];
}

function addPulses(scene: Phaser.Scene, layout: FuturoExtrasLayout): Pulses {
  const pulses: Pulses = { images: [], tweens: [] };
  if (layout.steadyLight || !scene.textures.exists(LIGHT_TEXTURE)) return pulses;
  const inset = (NEON_RING_INSET + 0.5) * layout.tile;
  const { cols, rows } = layout.context.size;
  const rect = new Phaser.Geom.Rectangle(inset, inset, cols * layout.tile - inset * 2, rows * layout.tile - inset * 2);
  for (let i = 0; i < PULSE_COUNT; i++) {
    const pulse = scene.add
      .image(0, 0, LIGHT_TEXTURE)
      .setScale(PULSE_SCALE)
      .setTint(layout.lightColor)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setAlpha(PULSE_ALPHA)
      .setDepth(EMISSIVE_DEPTH);
    const progress = { t: i / PULSE_COUNT };
    const tween = scene.tweens.add({
      targets: progress,
      t: progress.t + 1,
      duration: PULSE_LAP_MS,
      repeat: -1,
      onUpdate: () => {
        if (!pulse.active) return;
        const p = ringPoint(progress.t, rect);
        pulse.setPosition(p.x, p.y);
      },
    });
    pulses.images.push(pulse);
    pulses.tweens.push(tween);
  }
  return pulses;
}

export function addFuturoExtras(scene: Phaser.Scene, layout: FuturoExtrasLayout): FuturoExtras {
  const { tile, context } = layout;
  const parts: Phaser.GameObjects.GameObject[] = [];
  const floorLights: { x: number; y: number }[] = [];
  const emblem = emblemCenter(context);
  if (emblem) {
    const c = cellCenter(emblem, tile);
    parts.push(animated(scene, c.x, c.y, EMBLEM_ATLAS, 'pr09_emblema_idle'));
    floorLights.push(c);
  }
  for (const vent of ventCells(context)) {
    const c = cellCenter(vent, tile);
    parts.push(animated(scene, c.x, c.y, VENT_ATLAS, 'pr10_vapor_idle'));
  }
  for (const slot of machineSlots(layout.cols)) {
    parts.push(animated(scene, (slot.col + 0.5) * tile, tile, MACHINE_ATLAS, `pr08_${slot.kind}_idle`).setOrigin(0.5, 1));
  }
  const pulses = addPulses(scene, layout);
  parts.push(...pulses.images);
  return {
    floorLights,
    setVisible(visible) {
      for (const part of parts) (part as Phaser.GameObjects.Sprite).setVisible(visible);
    },
    destroy() {
      for (const tween of pulses.tweens) tween.remove();
      for (const part of parts) part.destroy();
    },
  };
}
