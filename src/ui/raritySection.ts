import Phaser from 'phaser';
import { RARIDADE_INFO, type Raridade } from '@/config/constants';
import type { RaritySection } from '@/core/cardCollection';
import { tr } from '@/core/i18n';
import { chalkText, INK } from '@/ui/text';

export const SECTION_HEADER = 11;
const HEADER_SIZE = 8;
const HEADER_INSET = 2;
const RARE_LINE_ALPHA = 0.6;
const EPIC_FRAME_ALPHA = 0.8;
const EPIC_MARK = '◆';
const LEGEND_MARK = '✦';
const LEGEND_INNER_INSET = 3;
const LEGEND_INNER_ALPHA = 0.5;
const LEGEND_GLOW = { from: 0.05, to: 0.16, ms: 900 } as const;
const CORNER_SIZE = 7;

function hexColor(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

function header(scene: Phaser.Scene, section: RaritySection, label: string, color: string): Phaser.GameObjects.Text {
  return chalkText(scene, section.x + section.width / 2, section.y + HEADER_INSET, label, { size: HEADER_SIZE, align: 'center', color }).setOrigin(0.5, 0);
}

function frame(scene: Phaser.Scene, section: RaritySection, inset: number, width: number, color: number, alpha: number): Phaser.GameObjects.Rectangle {
  return scene.add
    .rectangle(section.x + inset, section.y + inset, section.width - inset * 2, section.height - inset * 2)
    .setOrigin(0)
    .setStrokeStyle(width, color, alpha);
}

function corners(scene: Phaser.Scene, section: RaritySection, color: string): Phaser.GameObjects.Text[] {
  const xs = [section.x, section.x + section.width];
  const ys = [section.y, section.y + section.height];
  return xs.flatMap((x) => ys.map((y) => chalkText(scene, x, y, LEGEND_MARK, { size: CORNER_SIZE, align: 'center', color }).setOrigin(0.5)));
}

const DECORATIONS: Record<Raridade, (scene: Phaser.Scene, section: RaritySection, calm: boolean) => Phaser.GameObjects.GameObject[]> = {
  comum: (scene, section) => [header(scene, section, tr(RARIDADE_INFO.comum.nome), INK.apagado)],
  raro: (scene, section) => {
    const color = RARIDADE_INFO.raro.cor;
    const line = scene.add.rectangle(section.x, section.y + SECTION_HEADER, section.width, 1, color, RARE_LINE_ALPHA).setOrigin(0);
    return [header(scene, section, tr(RARIDADE_INFO.raro.nome), hexColor(color)), line];
  },
  epico: (scene, section) => {
    const color = RARIDADE_INFO.epico.cor;
    const label = `${EPIC_MARK} ${tr(RARIDADE_INFO.epico.nome)} ${EPIC_MARK}`;
    return [frame(scene, section, 0, 1, color, EPIC_FRAME_ALPHA), header(scene, section, label, hexColor(color))];
  },
  lendario: (scene, section, calm) => {
    const color = RARIDADE_INFO.lendario.cor;
    const glow = scene.add.rectangle(section.x, section.y, section.width, section.height, color, LEGEND_GLOW.from).setOrigin(0);
    if (!calm) scene.tweens.add({ targets: glow, fillAlpha: LEGEND_GLOW.to, duration: LEGEND_GLOW.ms, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    const label = `${LEGEND_MARK} ${tr(RARIDADE_INFO.lendario.nome)} ${LEGEND_MARK}`;
    return [
      glow,
      frame(scene, section, 0, 2, color, 1),
      frame(scene, section, LEGEND_INNER_INSET, 1, color, LEGEND_INNER_ALPHA),
      header(scene, section, label, hexColor(color)),
      ...corners(scene, section, hexColor(color)),
    ];
  },
};

export function drawRaritySection(scene: Phaser.Scene, section: RaritySection, calm: boolean): Phaser.GameObjects.GameObject[] {
  return DECORATIONS[section.raridade](scene, section, calm);
}
