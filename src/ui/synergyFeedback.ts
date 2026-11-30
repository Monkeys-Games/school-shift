import Phaser from 'phaser';
import { COLORS } from '@/config/constants';
import type { SynergyDef, SynergyLevel } from '@/data/types';
import { writeInChalk } from './chalkWriter';
import { FONT_FAMILY, hexToNumber, INK } from './text';

export interface SynergyLevelStyle {
  ink: string;
  color: number;
  labelOffsetY: number;
  ringScale: number;
}

export const SYNERGY_LEVEL_STYLE: Record<SynergyLevel, SynergyLevelStyle> = {
  par: { ink: INK.giz, color: COLORS.giz, labelOffsetY: 28, ringScale: 3 },
  trio: { ink: INK.azul, color: hexToNumber(INK.azul), labelOffsetY: 38, ringScale: 4 },
  quarteto: { ink: INK.dourado, color: COLORS.dourado, labelOffsetY: 48, ringScale: 5 },
};

const LABEL_SIZE = 9;
const LABEL_DEPTH = 50;
const LABEL_CHARS_PER_SECOND = 120;
const LABEL_RISE = 10;
const LABEL_FLOAT_MS = 600;
const RING_RADIUS = 8;
const RING_MS = 300;
const RING_DEPTH = 12;
const ICON_SIZE = 8;
const ICON_MS = 900;
const ICON_GLYPH = '◆';
const ICON_BELOW_LABEL_Y = 10;

export function showSynergyFeedback(scene: Phaser.Scene, at: { x: number; y: number }, synergy: SynergyDef, reduceFlashes: boolean): void {
  const style = SYNERGY_LEVEL_STYLE[synergy.nivel];
  const { x, y } = at;
  writeSynergyName(scene, x, y - style.labelOffsetY, synergy.nome, style.ink);
  if (reduceFlashes) {
    showFixedIcon(scene, x, y - style.labelOffsetY + ICON_BELOW_LABEL_Y, style);
    return;
  }
  const ring = scene.add.circle(x, y, RING_RADIUS).setStrokeStyle(2, style.color).setDepth(RING_DEPTH);
  scene.tweens.add({ targets: ring, scale: style.ringScale, alpha: 0, duration: RING_MS, onComplete: () => ring.destroy() });
}

function showFixedIcon(scene: Phaser.Scene, x: number, y: number, style: SynergyLevelStyle): void {
  const icon = scene.add
    .text(x, y, ICON_GLYPH, { fontFamily: FONT_FAMILY, fontSize: `${ICON_SIZE}px`, color: style.ink })
    .setOrigin(0.5)
    .setDepth(RING_DEPTH);
  scene.time.delayedCall(ICON_MS, () => icon.destroy());
}

function writeSynergyName(scene: Phaser.Scene, x: number, y: number, name: string, ink: string): void {
  const writing = writeInChalk(scene, x, y, name, { size: LABEL_SIZE, color: ink, align: 'center', charsPerSecond: LABEL_CHARS_PER_SECOND });
  const label = writing.text.setOrigin(0.5).setDepth(LABEL_DEPTH);
  scene.time.delayedCall(writing.durationMs, () => {
    if (!label.active) return;
    scene.tweens.add({ targets: label, y: y - LABEL_RISE, alpha: 0, duration: LABEL_FLOAT_MS, onComplete: () => label.destroy() });
  });
}
