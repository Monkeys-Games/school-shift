import Phaser from 'phaser';
import { COLORS } from '@/config/constants';

type Point = readonly [number, number];

const CHALK_ALPHA = 0.85;
const CHALK_DUST_ALPHA = 0.3;
const CHALK_DUST_OFFSET = 0.6;
const CRACK_GLOW_COLOR = 0xf2c14e;
const CRACK_PULSE_MS = 1400;
const CRACK_SCALE = 1.7;

function strokeChalk(g: Phaser.GameObjects.Graphics, points: readonly Point[], width = 1.5, color: number = COLORS.giz): void {
  g.lineStyle(width, color, CHALK_ALPHA);
  g.strokePoints(points.map(([x, y]) => new Phaser.Math.Vector2(x, y)));
  g.lineStyle(width, color, CHALK_DUST_ALPHA);
  g.strokePoints(points.map(([x, y]) => new Phaser.Math.Vector2(x + CHALK_DUST_OFFSET, y + CHALK_DUST_OFFSET)));
}

function arcPoints(cx: number, cy: number, radius: number, fromDeg: number, toDeg: number, steps = 10): Point[] {
  const points: Point[] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = Phaser.Math.DegToRad(fromDeg + ((toDeg - fromDeg) * i) / steps);
    points.push([cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius]);
  }
  return points;
}

export function drawChalkBell(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  strokeChalk(g, [[x - 9, y + 8], [x - 7, y - 2], ...arcPoints(x, y - 3, 7, 180, 360, 8), [x + 7, y - 2], [x + 9, y + 8], [x - 9, y + 8]]);
  strokeChalk(g, arcPoints(x, y + 10, 2, 0, 360, 8));
  strokeChalk(g, [[x, y - 10], [x, y - 13]]);
  for (const side of [-1, 1]) {
    strokeChalk(g, arcPoints(x, y - 1, 13, side < 0 ? 200 : -20, side < 0 ? 160 : 20, 4), 1);
    strokeChalk(g, arcPoints(x, y - 1, 17, side < 0 ? 205 : -25, side < 0 ? 155 : 25, 4), 1);
  }
  return g;
}

export function drawChalkStick(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  g.fillStyle(COLORS.giz, 0.9);
  g.fillRoundedRect(x - 12, y - 2, 22, 5, 2);
  g.fillStyle(COLORS.giz, 0.35);
  g.fillCircle(x + 14, y + 3, 1);
  g.fillCircle(x + 17, y + 1, 0.8);
  g.fillCircle(x + 19, y + 4, 0.6);
  return g;
}

export function drawChalkStar(scene: Phaser.Scene, x: number, y: number, radius = 4): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  const tips: Point[] = [];
  for (let i = 0; i <= 5; i++) {
    const angle = Phaser.Math.DegToRad(-90 + i * 144);
    tips.push([x + Math.cos(angle) * radius, y + Math.sin(angle) * radius]);
  }
  strokeChalk(g, tips, 1);
  return g;
}

export function drawChalkCheck(scene: Phaser.Scene, x: number, y: number): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  strokeChalk(g, [[x - 5, y], [x - 1, y + 4], [x + 6, y - 5]], 2, CRACK_GLOW_COLOR);
  return g;
}

export function drawChalkUnderline(scene: Phaser.Scene, x: number, y: number, width: number): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  const half = width / 2;
  strokeChalk(g, [[x - half, y], [x - half / 3, y + 1], [x + half / 3, y - 1], [x + half, y]], 1);
  return g;
}

export function drawGlowingCrack(scene: Phaser.Scene, x: number, y: number, reduceFlashes: boolean): Phaser.GameObjects.Graphics {
  const g = scene.add.graphics();
  const place = (points: readonly Point[]): Point[] => points.map(([dx, dy]) => [x + dx * CRACK_SCALE, y + dy * CRACK_SCALE]);
  const crack = place([[-40, -6], [-22, 2], [-12, -4], [2, 5], [14, -2], [28, 4], [42, -3]]);
  const branch = place([[2, 5], [6, 14], [2, 20]]);
  g.lineStyle(7, CRACK_GLOW_COLOR, 0.18);
  g.strokePoints(crack.map(([px, py]) => new Phaser.Math.Vector2(px, py)));
  strokeChalk(g, crack, 2, CRACK_GLOW_COLOR);
  strokeChalk(g, branch, 1.5, CRACK_GLOW_COLOR);
  if (!reduceFlashes) {
    scene.tweens.add({ targets: g, alpha: { from: 1, to: 0.55 }, duration: CRACK_PULSE_MS, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  }
  return g;
}
