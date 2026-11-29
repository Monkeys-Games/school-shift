import Phaser from 'phaser';
import { COLORS, type Era } from '@/config/constants';
import { heroAnimPrefix } from '@/core/animations';
import { CARD_HEIGHT, CARD_WIDTH, cardOrigin, hpLabel, slotState, type Rect, type SlotState } from '@/core/hudLayout';
import type { HeroId } from '@/data/types';
import { chalkText, INK } from '@/ui/text';

const HUD_ATLAS = 'atlas:hud';
const PANEL_CORNER = 6;
const PORTRAIT_CROP = { x: 16, y: 6, width: 32, height: 36 };
const PORTRAIT_SCALE = 0.5;
const SLOT_SIZE = { width: 22, height: 24 };
const CONTENT_X = 25;
const TEXT_Y = 1;
const BAR_Y = 12;
const BAR_HEIGHT = 8;
const BAR_SLICE = { side: 3, edge: 2 };
const BAR_RIGHT_PAD = 3;
const FILL_INSET = { x: 3, y: 2 };
const LOW_HP_RATIO = 0.3;
const HP_TONES = { base: 0x4fb06d, light: 0x8fe08a, dark: 0x2f6b3a };
const LOW_HP_TONES = { base: COLORS.perigo, light: 0xff9a8a, dark: 0x8a2a24 };
const SEGMENT_EVERY = 8;
const SEGMENT_COLOR = 0x000000;
const SEGMENT_ALPHA = 0.35;
const FALLEN_ALPHA = 0.35;
const RING_RADIUS = 5;
const RING_WIDTH = 2;
const KEY_OFFSET = { x: -2, y: -3 };
const GEM_OFFSET = { x: 17, y: -2 };

export interface SlotView {
  id: HeroId;
  hp: number;
  hpMax: number;
  active: boolean;
  onCooldown: boolean;
  cooldownRatio: number;
  entradaReady: boolean;
}

interface Card {
  panel: Phaser.GameObjects.NineSlice;
  slot: Phaser.GameObjects.Image;
  portrait: Phaser.GameObjects.Image;
  hpText: Phaser.GameObjects.Text;
  bar: Phaser.GameObjects.NineSlice;
  fill: Phaser.GameObjects.Graphics;
  key: Phaser.GameObjects.Image;
  keyLabel: Phaser.GameObjects.Text;
  gem: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Graphics;
  heroId?: HeroId;
  era?: string;
}

export class PartyBar {
  private readonly cards: Card[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    count: number,
  ) {
    for (let i = 0; i < count; i++) this.cards.push(this.makeCard(i));
  }

  anchor(index: number): Phaser.Math.Vector2 | undefined {
    const card = this.cards[index];
    return card ? new Phaser.Math.Vector2(card.slot.x, card.panel.y) : undefined;
  }

  update(views: readonly SlotView[], era: Era, strip: Rect): void {
    const eraKey = era === 'FUTURO' ? 'futuro' : 'passado';
    this.cards.forEach((card, i) => {
      const view = views[i];
      this.setVisible(card, !!view);
      if (!view) return;
      const origin = cardOrigin(i, this.cards.length, strip);
      this.place(card, origin.x, origin.y);
      const state = slotState({ active: view.active, alive: view.hp > 0, onCooldown: view.onCooldown });
      this.paint(card, view, eraKey, state);
    });
  }

  private makeCard(index: number): Card {
    const s = this.scene;
    const panel = s.add.nineslice(0, 0, HUD_ATLAS, 'hud_panel_passado', CARD_WIDTH, CARD_HEIGHT, PANEL_CORNER, PANEL_CORNER, PANEL_CORNER, PANEL_CORNER).setOrigin(0, 0);
    const barWidth = CARD_WIDTH - CONTENT_X - BAR_RIGHT_PAD;
    return {
      panel,
      slot: s.add.image(0, 0, HUD_ATLAS, 'hud_slot_passado_espera').setOrigin(0, 0),
      portrait: s.add.image(0, 0, 'pixel'),
      hpText: chalkText(s, 0, 0, '', { size: 6 }),
      bar: s.add.nineslice(0, 0, HUD_ATLAS, 'hud_bar_passado', barWidth, BAR_HEIGHT, BAR_SLICE.side, BAR_SLICE.side, BAR_SLICE.edge, BAR_SLICE.edge).setOrigin(0, 0),
      fill: s.add.graphics(),
      key: s.add.image(0, 0, HUD_ATLAS, 'hud_key_passado').setOrigin(0, 0),
      keyLabel: chalkText(s, 0, 0, String(index + 1), { size: 6 }).setOrigin(0.5),
      gem: s.add.image(0, 0, HUD_ATLAS, 'hud_gem_passado').setOrigin(0, 0),
      ring: s.add.graphics(),
    };
  }

  private parts(card: Card): Phaser.GameObjects.GameObject[] {
    return [card.panel, card.slot, card.portrait, card.hpText, card.bar, card.fill, card.key, card.keyLabel, card.gem, card.ring];
  }

  private setVisible(card: Card, visible: boolean): void {
    for (const part of this.parts(card)) (part as unknown as Phaser.GameObjects.Components.Visible).setVisible(visible);
  }

  private place(card: Card, x: number, y: number): void {
    card.panel.setPosition(x, y);
    const slotY = y + Math.round((CARD_HEIGHT - SLOT_SIZE.height) / 2);
    card.slot.setPosition(x, slotY);
    card.portrait.setPosition(x + SLOT_SIZE.width / 2, slotY + SLOT_SIZE.height / 2);
    card.hpText.setPosition(x + CONTENT_X, y + TEXT_Y);
    card.bar.setPosition(x + CONTENT_X, y + BAR_Y);
    card.fill.setPosition(x + CONTENT_X + FILL_INSET.x, y + BAR_Y + FILL_INSET.y);
    card.key.setPosition(x + KEY_OFFSET.x, slotY + KEY_OFFSET.y);
    card.keyLabel.setPosition(card.key.x + card.key.width / 2, card.key.y + card.key.height / 2);
    card.gem.setPosition(x + GEM_OFFSET.x, slotY + GEM_OFFSET.y);
    card.ring.setPosition(x + SLOT_SIZE.width / 2, slotY + SLOT_SIZE.height / 2);
  }

  private paint(card: Card, view: SlotView, era: string, state: SlotState): void {
    const alive = view.hp > 0;
    card.panel.setFrame(view.active ? `hud_card_${era}` : `hud_panel_${era}`);
    card.slot.setFrame(`hud_slot_${era}_${state}`);
    card.bar.setFrame(`hud_bar_${era}`);
    card.key.setFrame(`hud_key_${era}`);
    card.gem.setFrame(`hud_gem_${era}`);
    this.applyPortrait(card, view.id, era);
    card.portrait.setAlpha(alive ? 1 : FALLEN_ALPHA);
    card.hpText.setText(hpLabel(view.hp, view.hpMax)).setColor(view.active ? INK.dourado : alive ? INK.giz : INK.apagado);
    this.drawFill(card, Math.max(0, Math.min(1, view.hp / view.hpMax)));
    card.key.setVisible(!view.active);
    card.keyLabel.setVisible(!view.active);
    card.gem.setVisible(!view.active && alive && view.entradaReady);
    this.drawRing(card.ring, state === 'recarga' ? view.cooldownRatio : 0);
  }

  private drawFill(card: Card, ratio: number): void {
    const width = card.bar.width - FILL_INSET.x * 2;
    const height = BAR_HEIGHT - FILL_INSET.y * 2;
    const filled = Math.round(width * ratio);
    const tones = ratio < LOW_HP_RATIO ? LOW_HP_TONES : HP_TONES;
    const g = card.fill.clear();
    if (filled <= 0) return;
    g.fillStyle(tones.base).fillRect(0, 0, filled, height);
    g.fillStyle(tones.light).fillRect(0, 0, filled, 1);
    g.fillStyle(tones.dark).fillRect(0, height - 1, filled, 1);
    g.fillStyle(SEGMENT_COLOR, SEGMENT_ALPHA);
    for (let x = SEGMENT_EVERY; x < filled; x += SEGMENT_EVERY) g.fillRect(x, 0, 1, height);
  }

  private applyPortrait(card: Card, id: HeroId, era: string): void {
    if (card.heroId === id && card.era === era) return;
    card.heroId = id;
    card.era = era;
    const idle = this.scene.anims.get(`${heroAnimPrefix(id, era)}_idle_down`);
    const first = idle?.frames[0]?.frame;
    if (!first) {
      card.portrait.setTexture(`hero-${id}`).setCrop().setScale(1).setOrigin(0.5);
      return;
    }
    const originX = (PORTRAIT_CROP.x + PORTRAIT_CROP.width / 2) / first.width;
    const originY = (PORTRAIT_CROP.y + PORTRAIT_CROP.height / 2) / first.height;
    card.portrait
      .setTexture(first.texture.key, first.name)
      .setCrop(PORTRAIT_CROP.x, PORTRAIT_CROP.y, PORTRAIT_CROP.width, PORTRAIT_CROP.height)
      .setOrigin(originX, originY)
      .setScale(PORTRAIT_SCALE);
  }

  private drawRing(ring: Phaser.GameObjects.Graphics, ratio: number): void {
    ring.clear();
    if (ratio <= 0) return;
    const start = -Math.PI / 2;
    ring.lineStyle(RING_WIDTH, COLORS.giz, 0.9).beginPath().arc(0, 0, RING_RADIUS, start, start + Math.PI * 2 * ratio).strokePath();
  }
}
