import Phaser from 'phaser';
import { COLORS, type Era } from '@/config/constants';
import { bossBarTargetAlpha, stepAlpha } from '@/core/bossBarFade';
import { bossHealthFraction, phaseMarkers } from '@/core/bossHealth';
import type { Rect } from '@/core/hudLayout';
import { drawHpFill, type FillTones } from '@/ui/hpFill';
import { chalkText, INK } from '@/ui/text';

const HUD_ATLAS = 'atlas:hud';
const BAR_WIDTH = 240;
const BAR_HEIGHT = 10;
const BAR_SLICE = { side: 3, edge: 2 };
const FILL_INSET = { x: 3, y: 2 };
const SEGMENT_EVERY = 20;
const PANEL_CORNER = 6;
const PLATE_PADDING = { x: 6, y: 2 };
const NAME_GAP = 2;
const GEM_SIZE = 5;
const PASSED_ALPHA = 0.35;
const DEPTH = 60;
const OBJECTIVE_GAP = 2;
const BOSS_TONES: FillTones = { base: COLORS.perigo, light: 0xff9a8a, dark: 0x8a2a24 };
const SHIELD_TONES: FillTones = { base: 0x808080, light: 0xb8b8b8, dark: 0x4a4a4a };

export class BossBar {
  private readonly bar: Phaser.GameObjects.NineSlice;
  private readonly plate: Phaser.GameObjects.NineSlice;
  private readonly name: Phaser.GameObjects.Text;
  private readonly fill: Phaser.GameObjects.Graphics;
  private readonly gems: Phaser.GameObjects.Image[];
  private readonly objective: Phaser.GameObjects.Text;
  private readonly objectivePlate: Phaser.GameObjects.NineSlice;
  private readonly container: Phaser.GameObjects.Container;

  constructor(
    scene: Phaser.Scene,
    centerX: number,
    barY: number,
    nome: string,
    private readonly marks: readonly number[],
  ) {
    const x0 = Math.round(centerX - BAR_WIDTH / 2);
    this.bar = scene.add.nineslice(x0, barY, HUD_ATLAS, 'hud_bar_passado', BAR_WIDTH, BAR_HEIGHT, BAR_SLICE.side, BAR_SLICE.side, BAR_SLICE.edge, BAR_SLICE.edge).setOrigin(0, 0);
    this.fill = scene.add.graphics({ x: x0 + FILL_INSET.x, y: barY + FILL_INSET.y });
    this.name = chalkText(scene, centerX, 0, nome, { size: 8, align: 'center', color: INK.perigo }).setOrigin(0.5, 1);
    this.name.setY(barY - NAME_GAP - PLATE_PADDING.y);
    const plateWidth = Math.ceil(this.name.width + PLATE_PADDING.x * 2);
    const plateHeight = Math.ceil(this.name.height + PLATE_PADDING.y * 2);
    this.plate = scene.add
      .nineslice(Math.round(centerX - plateWidth / 2), barY - NAME_GAP - plateHeight, HUD_ATLAS, 'hud_panel_passado', plateWidth, plateHeight, PANEL_CORNER, PANEL_CORNER, PANEL_CORNER, PANEL_CORNER)
      .setOrigin(0, 0);
    const innerWidth = BAR_WIDTH - FILL_INSET.x * 2;
    this.gems = phaseMarkers(marks, 1).map((m) =>
      scene.add.image(Math.round(x0 + FILL_INSET.x + innerWidth * m.fraction - GEM_SIZE / 2), Math.round(barY + (BAR_HEIGHT - GEM_SIZE) / 2), HUD_ATLAS, 'hud_gem_passado').setOrigin(0, 0),
    );
    this.objective = chalkText(scene, centerX, barY + BAR_HEIGHT + OBJECTIVE_GAP + PLATE_PADDING.y, '', { size: 7, align: 'center', color: INK.dourado }).setOrigin(0.5, 0);
    this.objectivePlate = scene.add
      .nineslice(0, barY + BAR_HEIGHT + OBJECTIVE_GAP, HUD_ATLAS, 'hud_panel_passado', PANEL_CORNER * 2, PANEL_CORNER * 2, PANEL_CORNER, PANEL_CORNER, PANEL_CORNER, PANEL_CORNER)
      .setOrigin(0, 0)
      .setVisible(false);
    this.container = scene.add.container(0, 0, [this.plate, this.bar, this.fill, ...this.gems, this.name, this.objectivePlate, this.objective]).setDepth(DEPTH);
  }

  update(hp: number, hpMax: number, shielded: boolean, era: Era, objective = ''): void {
    if (this.objective.text !== objective) this.showObjective(objective);
    const eraKey = era === 'FUTURO' ? 'futuro' : 'passado';
    this.bar.setFrame(`hud_bar_${eraKey}`);
    this.plate.setFrame(`hud_panel_${eraKey}`);
    this.objectivePlate.setFrame(`hud_panel_${eraKey}`);
    const ratio = bossHealthFraction(hp, hpMax);
    drawHpFill(this.fill, BAR_WIDTH - FILL_INSET.x * 2, BAR_HEIGHT - FILL_INSET.y * 2, ratio, shielded ? SHIELD_TONES : BOSS_TONES, SEGMENT_EVERY);
    phaseMarkers(this.marks, ratio).forEach((m, i) => this.gems[i]?.setFrame(`hud_gem_${eraKey}`).setAlpha(m.passed ? PASSED_ALPHA : 1));
  }

  private showObjective(text: string): void {
    this.objective.setText(text);
    this.objectivePlate.setVisible(text !== '');
    if (text === '') return;
    const width = Math.ceil(this.objective.width + PLATE_PADDING.x * 2);
    const height = Math.ceil(this.objective.height + PLATE_PADDING.y * 2);
    this.objectivePlate.setSize(width, height).setX(Math.round(this.objective.x - width / 2));
  }

  fadeUnder(occupants: readonly Rect[], deltaMs: number): void {
    const bounds = Phaser.Geom.Rectangle.Union(this.plate.getBounds(), this.bar.getBounds());
    if (this.objectivePlate.visible) Phaser.Geom.Rectangle.Union(bounds, this.objectivePlate.getBounds(), bounds);
    const target = bossBarTargetAlpha(bounds, occupants);
    this.container.setAlpha(stepAlpha(this.container.alpha, target, deltaMs));
  }

  destroy(): void {
    this.container.destroy();
  }
}
