import Phaser from 'phaser';
import { COLORS } from '@/config/constants';
import { chalkText, INK } from '@/ui/text';

const TEXT_SIZE = 10;
const PADDING_X = 10;
const PADDING_Y = 5;
const PLATE_FILL = 0x2a0d0d;
const PLATE_FILL_ALPHA = 0.95;
const PLATE_STROKE_WIDTH = 2;
const POP_SCALE = 1.3;
const POP_MS = 160;
const NUDGE_PX = 3;
const NUDGE_MS = 45;
const NUDGE_REPEATS = 2;
const HOLD_MS = 1500;
const FADE_MS = 250;

export interface WarningPlateOptions {
  readonly x: number;
  readonly y: number;
  readonly depth: number;
  readonly pop: boolean;
  readonly nudge: boolean;
}

export function showWarningPlate(scene: Phaser.Scene, text: string, options: WarningPlateOptions): Phaser.GameObjects.Container {
  const label = chalkText(scene, 0, 0, text, { size: TEXT_SIZE, color: INK.giz, align: 'center' }).setOrigin(0.5);
  const plate = scene.add
    .rectangle(0, 0, label.width + PADDING_X * 2, label.height + PADDING_Y * 2, PLATE_FILL, PLATE_FILL_ALPHA)
    .setStrokeStyle(PLATE_STROKE_WIDTH, COLORS.perigo);
  const container = scene.add.container(options.x, options.y, [plate, label]).setDepth(options.depth);
  if (options.pop) popIn(scene, container);
  if (options.nudge) nudge(scene, container, options.x);
  scene.tweens.add({ targets: container, alpha: 0, delay: HOLD_MS, duration: FADE_MS, onComplete: () => container.destroy() });
  return container;
}

function popIn(scene: Phaser.Scene, container: Phaser.GameObjects.Container): void {
  container.setScale(POP_SCALE);
  scene.tweens.add({ targets: container, scale: 1, duration: POP_MS, ease: 'Back.Out' });
}

function nudge(scene: Phaser.Scene, container: Phaser.GameObjects.Container, x: number): void {
  scene.tweens.add({ targets: container, x: x + NUDGE_PX, duration: NUDGE_MS, yoyo: true, repeat: NUDGE_REPEATS, onComplete: () => container.setX(x) });
}
