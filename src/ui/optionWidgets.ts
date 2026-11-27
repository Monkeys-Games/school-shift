import Phaser from 'phaser';
import { COLORS } from '@/config/constants';
import type { BindSlotView } from '@/config/options';
import { drawKeycap, type KeycapStyle } from './keycapHint';
import { chalkText, INK } from './text';

const DIMMED_STROKE = 0x9aa39c;
const SLIDER = { width: 72, height: 6, gap: 6, percentWidth: 24 } as const;
const TOGGLE = { width: 22, height: 10, knob: 3.5, gap: 6 } as const;
const KEY_GAP = 4;

const KEYCAP_STYLES = {
  normal: { text: INK.giz, stroke: COLORS.giz },
  selected: { text: INK.dourado, stroke: COLORS.dourado },
  empty: { text: INK.apagado, stroke: DIMMED_STROKE },
} as const satisfies Record<string, KeycapStyle>;

function ink(selected: boolean, dimmed = false): string {
  if (selected) return INK.dourado;
  return dimmed ? INK.apagado : INK.giz;
}

export function drawSliderBar(scene: Phaser.Scene, right: number, y: number, fraction: number, percent: string, selected: boolean): Phaser.GameObjects.Container {
  const text = chalkText(scene, right, y, percent, { size: 9, color: ink(selected) }).setOrigin(1, 0.5);
  const barRight = right - SLIDER.percentWidth - SLIDER.gap;
  const barLeft = barRight - SLIDER.width;
  const g = scene.add.graphics();
  g.fillStyle(COLORS.noite, 0.45);
  g.fillRoundedRect(barLeft, y - SLIDER.height / 2, SLIDER.width, SLIDER.height, 2);
  if (fraction > 0) {
    g.fillStyle(selected ? COLORS.dourado : COLORS.giz, 0.9);
    g.fillRoundedRect(barLeft, y - SLIDER.height / 2, Math.max(SLIDER.height, SLIDER.width * fraction), SLIDER.height, 2);
  }
  g.lineStyle(1, selected ? COLORS.dourado : COLORS.giz, 0.5);
  g.strokeRoundedRect(barLeft, y - SLIDER.height / 2, SLIDER.width, SLIDER.height, 2);
  return scene.add.container(0, 0, [g, text]);
}

export function drawToggle(scene: Phaser.Scene, right: number, y: number, on: boolean, label: string, selected: boolean): Phaser.GameObjects.Container {
  const left = right - TOGGLE.width;
  const g = scene.add.graphics();
  g.fillStyle(on ? COLORS.dourado : COLORS.noite, on ? 0.85 : 0.45);
  g.fillRoundedRect(left, y - TOGGLE.height / 2, TOGGLE.width, TOGGLE.height, TOGGLE.height / 2);
  g.lineStyle(1, selected ? COLORS.dourado : COLORS.giz, 0.6);
  g.strokeRoundedRect(left, y - TOGGLE.height / 2, TOGGLE.width, TOGGLE.height, TOGGLE.height / 2);
  g.fillStyle(on ? COLORS.lousa : COLORS.giz, 1);
  g.fillCircle(on ? right - TOGGLE.height / 2 : left + TOGGLE.height / 2, y, TOGGLE.knob);
  const text = chalkText(scene, left - TOGGLE.gap, y, label, { size: 9, color: ink(selected, !on) }).setOrigin(1, 0.5);
  return scene.add.container(0, 0, [g, text]);
}

export function drawKeySlots(scene: Phaser.Scene, right: number, y: number, slots: readonly BindSlotView[], dimmed: boolean): Phaser.GameObjects.Container {
  const parts: Phaser.GameObjects.GameObject[] = [];
  let x = right;
  [...slots].reverse().forEach((slot, i) => {
    if (i > 0) {
      const slash = chalkText(scene, x - KEY_GAP, y, '/', { size: 8, color: INK.apagado }).setOrigin(1, 0.5);
      parts.push(slash);
      x = slash.x - slash.width - KEY_GAP;
    }
    const style = slot.selected ? KEYCAP_STYLES.selected : slot.empty || dimmed ? KEYCAP_STYLES.empty : KEYCAP_STYLES.normal;
    const cap = drawKeycap(scene, slot.label, style);
    cap.setPosition(x - cap.width / 2, y - 1);
    parts.push(cap);
    x -= cap.width;
  });
  return scene.add.container(0, 0, parts);
}
