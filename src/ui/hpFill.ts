import Phaser from 'phaser';

export interface FillTones {
  base: number;
  light: number;
  dark: number;
}

const SEGMENT_COLOR = 0x000000;
const SEGMENT_ALPHA = 0.35;

export function drawHpFill(g: Phaser.GameObjects.Graphics, width: number, height: number, ratio: number, tones: FillTones, segmentEvery: number): void {
  g.clear();
  const filled = Math.round(width * Math.max(0, Math.min(1, ratio)));
  if (filled <= 0) return;
  g.fillStyle(tones.base).fillRect(0, 0, filled, height);
  g.fillStyle(tones.light).fillRect(0, 0, filled, 1);
  g.fillStyle(tones.dark).fillRect(0, height - 1, filled, 1);
  g.fillStyle(SEGMENT_COLOR, SEGMENT_ALPHA);
  for (let x = segmentEvery; x < filled; x += segmentEvery) g.fillRect(x, 0, 1, height);
}
