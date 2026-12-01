import Phaser from 'phaser';
import type { Enemy } from '@/entities/Enemy';
import { chalkText, INK } from '@/ui/text';

const ARROW = '▼';
const GAP_ABOVE = 4;
const BOB_PX = 3;
const BOB_MS = 350;
const DEPTH = 55;

export function markAsTarget(target: Enemy): void {
  const scene = target.scene;
  const y = target.getBounds().top - GAP_ABOVE;
  const arrow = chalkText(scene, target.x, y, ARROW, { size: 8, color: INK.dourado }).setOrigin(0.5, 1).setDepth(DEPTH);
  scene.tweens.add({ targets: arrow, y: y - BOB_PX, duration: BOB_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  arrow.once(Phaser.GameObjects.Events.DESTROY, () => scene.tweens.killTweensOf(arrow));
  target.extras.push(arrow);
}
