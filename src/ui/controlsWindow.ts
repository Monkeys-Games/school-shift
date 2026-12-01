import Phaser from 'phaser';
import { COLORS } from '@/config/constants';
import type { ControlRow } from '@/core/controlsPanel';
import { chalkText, INK } from './text';

export interface PanelAnchor {
  x: number;
  bottom: number;
  width: number;
}

const PADDING = 3;
const TITLE_GAP = 3;
const ROW_GAP = 2;
const KEYS_INDENT = 2;
const FONT_SIZE = 6;
const TITLE_SIZE = 7;
const BACKGROUND_ALPHA = 0.85;

function framed(scene: Phaser.Scene, anchor: PanelAnchor, parts: Phaser.GameObjects.Text[], height: number): Phaser.GameObjects.Container {
  const background = scene.add.rectangle(0, 0, anchor.width, height, COLORS.noite, BACKGROUND_ALPHA).setOrigin(0).setStrokeStyle(1, COLORS.giz, 0.6);
  return scene.add.container(anchor.x, anchor.bottom - height, [background, ...parts]);
}

export function drawControlsPanel(scene: Phaser.Scene, anchor: PanelAnchor, title: string, rows: readonly ControlRow[]): Phaser.GameObjects.Container {
  const inner = anchor.width - PADDING * 2;
  const heading = chalkText(scene, PADDING, PADDING, title, { size: TITLE_SIZE, color: INK.dourado });
  const parts: Phaser.GameObjects.Text[] = [heading];
  let y = heading.y + heading.height + TITLE_GAP;
  for (const row of rows) {
    const label = chalkText(scene, PADDING, y, row.label, { size: FONT_SIZE, wrap: inner });
    const keys = chalkText(scene, PADDING + KEYS_INDENT, label.y + label.height, row.keys, { size: FONT_SIZE, color: INK.dourado, wrap: inner - KEYS_INDENT });
    parts.push(label, keys);
    y = keys.y + keys.height + ROW_GAP;
  }
  return framed(scene, anchor, parts, Math.ceil(y + PADDING - ROW_GAP));
}

export function drawHiddenTab(scene: Phaser.Scene, anchor: PanelAnchor, text: string): Phaser.GameObjects.Container {
  const label = chalkText(scene, PADDING, PADDING, text, { size: FONT_SIZE, color: INK.apagado, wrap: anchor.width - PADDING * 2 });
  return framed(scene, anchor, [label], Math.ceil(label.height + PADDING * 2));
}
