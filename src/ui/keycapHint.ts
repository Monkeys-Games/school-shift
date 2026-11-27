import Phaser from 'phaser';
import { COLORS } from '@/config/constants';
import type { HintAnchor, HintContent } from '@/core/onboardingHints';
import { chalkText, INK } from './text';

const PADDING = 4;
const GAP = 5;
const KEYCAP_PADDING_X = 4;
const KEYCAP_HEIGHT = 14;
const PULSE_SCALE = 1.08;
const PULSE_MS = 450;
const BUBBLE_ALPHA = 0.85;

const ORIGIN_X: Record<HintAnchor, number> = { left: 0, center: 0.5, right: 1 };

export function drawKeycapHint(scene: Phaser.Scene, x: number, y: number, content: HintContent, reduceFlashes: boolean): Phaser.GameObjects.Container {
  const parts: Phaser.GameObjects.GameObject[] = [];
  let cursor = PADDING;
  let keycap: Phaser.GameObjects.Container | null = null;
  if (content.keys) {
    keycap = drawKeycap(scene, content.keys);
    keycap.setPosition(cursor + keycap.width / 2, 0);
    cursor += keycap.width + GAP;
  }
  const text = chalkText(scene, cursor, 0, content.text, { size: 8, color: INK.dourado }).setOrigin(0, 0.5);
  cursor += text.width + PADDING;
  const height = KEYCAP_HEIGHT + PADDING * 2;
  const bubble = scene.add.rectangle(0, 0, cursor, height, COLORS.noite, BUBBLE_ALPHA).setOrigin(0, 0.5).setStrokeStyle(1, COLORS.giz);
  parts.push(bubble, text);
  if (keycap) parts.push(keycap);

  const container = scene.add.container(x - cursor * ORIGIN_X[content.anchor], y, parts);
  if (keycap && !reduceFlashes) scene.tweens.add({ targets: keycap, scale: PULSE_SCALE, duration: PULSE_MS, yoyo: true, repeat: -1 });
  return container;
}

export interface KeycapStyle {
  text: string;
  stroke: number;
}

const DEFAULT_KEYCAP_STYLE: KeycapStyle = { text: INK.giz, stroke: COLORS.giz };

export function drawKeycap(scene: Phaser.Scene, keys: string, style: KeycapStyle = DEFAULT_KEYCAP_STYLE): Phaser.GameObjects.Container {
  const label = chalkText(scene, 0, 0, keys, { size: 8, color: style.text }).setOrigin(0.5);
  const width = label.width + KEYCAP_PADDING_X * 2;
  const cap = scene.add.rectangle(0, 0, width, KEYCAP_HEIGHT, COLORS.lousa).setStrokeStyle(1, style.stroke);
  const shadow = scene.add.rectangle(0, 2, width, KEYCAP_HEIGHT, COLORS.lousaBorda);
  return scene.add.container(0, 0, [shadow, cap, label]).setSize(width, KEYCAP_HEIGHT);
}
