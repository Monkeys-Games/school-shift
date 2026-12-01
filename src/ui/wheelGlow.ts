import Phaser from 'phaser';
import { COLORS, RARIDADE_INFO } from '@/config/constants';
import type { WheelResult } from '@/systems/RouletteSystem';

const GLOW_ALPHA = { low: 0.3, high: 0.75, calm: 0.55 } as const;
const GLOW_PULSE_MS = 420;
const VILLAIN_STROKE = 2;
const TIP_INSET = 4;
const BURST_COUNT = 6;
const BURST_DISTANCE = 14;
const BURST_MS = 380;
const BURST_SIZE = 2;

export function glowPointerSlices(scene: Phaser.Scene, wheel: Phaser.GameObjects.Container, result: WheelResult, radius: number, calm: boolean): void {
  const sliceDeg = 360 / result.fatias.length;
  const glow = scene.add.graphics();
  for (const pointer of result.ponteiros) {
    const start = Phaser.Math.DegToRad(-90 + pointer.fatia * sliceDeg);
    const end = Phaser.Math.DegToRad(-90 + (pointer.fatia + 1) * sliceDeg);
    glow.fillStyle(RARIDADE_INFO[pointer.raridade].cor, 1).slice(0, 0, radius, start, end, false).fillPath();
    if (pointer.dono === 'vilao') glow.lineStyle(VILLAIN_STROKE, COLORS.perigo, 1).slice(0, 0, radius, start, end, false).strokePath();
  }
  wheel.add(glow);
  if (calm) {
    glow.setAlpha(GLOW_ALPHA.calm);
    return;
  }
  glow.setAlpha(GLOW_ALPHA.low);
  const pulse = scene.tweens.add({ targets: glow, alpha: GLOW_ALPHA.high, duration: GLOW_PULSE_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  glow.once(Phaser.GameObjects.Events.DESTROY, () => pulse.remove());
}

export function chalkBurstAtPointers(scene: Phaser.Scene, layer: Phaser.GameObjects.Container, result: WheelResult, cx: number, cy: number, radius: number): void {
  const total = result.ponteiros.length;
  result.ponteiros.forEach((pointer, k) => {
    const angle = Phaser.Math.DegToRad(-90 + (k * 360) / total);
    const tipX = cx + Math.cos(angle) * (radius - TIP_INSET);
    const tipY = cy + Math.sin(angle) * (radius - TIP_INSET);
    const color = pointer.dono === 'vilao' ? COLORS.perigo : COLORS.giz;
    for (let i = 0; i < BURST_COUNT; i++) {
      const spread = angle + Math.PI + ((i - (BURST_COUNT - 1) / 2) * Math.PI) / BURST_COUNT;
      const dust = scene.add.rectangle(tipX, tipY, BURST_SIZE, BURST_SIZE, color);
      layer.add(dust);
      scene.tweens.add({
        targets: dust,
        x: tipX + Math.cos(spread) * BURST_DISTANCE,
        y: tipY + Math.sin(spread) * BURST_DISTANCE,
        alpha: 0,
        duration: BURST_MS,
        ease: 'Quad.easeOut',
        onComplete: () => dust.destroy(),
      });
    }
  });
}
