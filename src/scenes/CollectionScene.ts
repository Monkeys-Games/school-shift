import Phaser from 'phaser';
import { COLORS, GAME_HEIGHT, GAME_WIDTH, RARIDADE_INFO, SCENE_KEYS } from '@/config/constants';
import { collectionEntries, COLLECTION_TABS, UNKNOWN_LABEL, gridCells, gridRows, moveFocusInLayout, progressLabel, raritySections, sectionsHeight, type CollectionEntry, type CollectionTab, type LaidCard, type SectionMetrics } from '@/core/cardCollection';
import { Subscriptions } from '@/core/EventBus';
import { tr } from '@/core/i18n';
import { keyLabel } from '@/core/keyNames';
import { GUIDE_RESUME } from '@/core/screenGuides';
import { activeBinds, bus, save } from '@/core/services';
import { fillTemplate } from '@/core/textTemplate';
import { BUFFS, ENEMY_BUFFS } from '@/data/content';
import { BuffCard, type BuffCardContent } from '@/ui/buffCard';
import { drawRaritySection, SECTION_HEADER } from '@/ui/raritySection';
import { chalkText, INK } from '@/ui/text';

const PANEL = { width: 600, height: 324 } as const;
const DIM_ALPHA = 0.8;
const DIM_COVER = 4;
const CARD = { width: 104, height: 150 } as const;
const CARD_SCALE = 0.42;
const CARD_GAP = 6;
const VILLAIN_COLUMNS = 5;
const CELL = { width: CARD.width * CARD_SCALE, height: CARD.height * CARD_SCALE } as const;
const CENTER_SHIFT = (CARD.height - CELL.height) / 2;
const SECTION_METRICS: SectionMetrics = { cell: CELL, gap: 5, sectionGap: 16, header: SECTION_HEADER, padding: 3, rowGap: 5 };
const TITLE_OFFSET = 14;
const TABS_OFFSET = 34;
const TAB_SPACING = 130;
const GRID_OFFSET = 50;
const FOOTER_OFFSET = 12;
const HIDDEN_GLOW = 0x555555;
const UNKNOWN_BAND_PAD = 3;
const UNKNOWN_BAND_ALPHA = 0.75;
const BLOCKED_SCENES: readonly string[] = [SCENE_KEYS.boot, SCENE_KEYS.preload, SCENE_KEYS.options];
const KEEP_RUNNING: readonly string[] = [SCENE_KEYS.controls];

function firstKey(codes: readonly string[]): string {
  return codes[0] ? keyLabel(codes[0]) : '';
}

function cardContent(entry: CollectionEntry): BuffCardContent {
  const glowColor = entry.frame === 'vilao' ? COLORS.perigo : entry.known ? RARIDADE_INFO[entry.frame].cor : HIDDEN_GLOW;
  return { title: entry.title, subtitle: entry.subtitle, body: entry.body, frame: entry.frame, tag: entry.tag, illustrations: entry.illustrations, glowColor };
}

export class CollectionScene extends Phaser.Scene {
  private subs = new Subscriptions();
  private paused: Phaser.Scene[] = [];
  private root?: Phaser.GameObjects.Container;
  private cards: BuffCard[] = [];
  private laid: LaidCard[] = [];
  private tab: CollectionTab = 'turma';
  private focus = -1;

  constructor() {
    super(SCENE_KEYS.collection);
  }

  create(): void {
    this.subs.add(bus.on('input:collection', () => (this.root ? this.close() : this.open())));
    this.subs.add(bus.on('ui:openCollection', () => this.open()));
    this.subs.add(bus.on('input:pause', () => this.close()));
    this.subs.add(bus.on('input:option1', () => this.showTab('turma')));
    this.subs.add(bus.on('input:option2', () => this.showTab('vilao')));
    this.subs.add(bus.on('input:moveLeft', () => this.moveFocus(-1, 0)));
    this.subs.add(bus.on('input:moveRight', () => this.moveFocus(1, 0)));
    this.subs.add(bus.on('input:moveUp', () => this.moveFocus(0, -1)));
    this.subs.add(bus.on('input:moveDown', () => this.moveFocus(0, 1)));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.subs.dispose());
  }

  get isOpen(): boolean {
    return this.root !== undefined;
  }

  private canOpen(): boolean {
    if (this.scene.isPaused()) return false;
    const active = this.scene.manager.getScenes(true).map((s) => s.scene.key);
    return active.length > 0 && !active.some((key) => BLOCKED_SCENES.includes(key));
  }

  private open(): void {
    if (this.root || !this.canOpen()) return;
    this.paused = this.scene.manager.getScenes(true).filter((s) => s !== this && !KEEP_RUNNING.includes(s.scene.key));
    for (const scene of this.paused) scene.scene.pause();
    this.scene.bringToTop();
    this.focus = -1;
    this.draw();
  }

  private close(): void {
    if (!this.root) return;
    this.root.destroy();
    this.root = undefined;
    this.cards = [];
    const paused = this.paused;
    this.paused = [];
    this.time.delayedCall(0, () => {
      for (const scene of paused) if (scene.scene.isPaused()) this.scene.resume(scene.scene.key, GUIDE_RESUME);
      bus.emit('ui:collectionClosed');
    });
  }

  private showTab(tab: CollectionTab): void {
    if (!this.root || tab === this.tab) return;
    this.tab = tab;
    this.focus = -1;
    this.draw();
  }

  private moveFocus(dx: number, dy: number): void {
    if (!this.root) return;
    const next = moveFocusInLayout(this.focus, this.laid, dx, dy);
    this.setFocus(next);
  }

  private setFocus(index: number): void {
    if (index === this.focus) return;
    this.cards[this.focus]?.setFocused(false);
    this.focus = index;
    this.cards[index]?.setFocused(true);
  }

  private draw(): void {
    this.root?.destroy();
    this.cards = [];
    const cx = GAME_WIDTH / 2;
    const cy = GAME_HEIGHT / 2;
    const top = cy - PANEL.height / 2;
    const dim = this.add.rectangle(cx, cy, GAME_WIDTH * DIM_COVER, GAME_HEIGHT * DIM_COVER, COLORS.noite, DIM_ALPHA).setInteractive();
    const panel = this.add.rectangle(cx, cy, PANEL.width, PANEL.height, COLORS.lousa).setStrokeStyle(3, COLORS.lousaBorda);
    const title = chalkText(this, cx, top + TITLE_OFFSET, tr('Coleção de cartas'), { size: 12, align: 'center', color: INK.dourado }).setOrigin(0.5);
    const seen = save.data.diario;
    const totals = Object.fromEntries(COLLECTION_TABS.map((t) => [t, progressLabel(collectionEntries(t, BUFFS, ENEMY_BUFFS, seen))])) as Record<CollectionTab, string>;
    const tabs = COLLECTION_TABS.map((t, i) => this.tabLabel(t, totals[t], cx + (i - 0.5) * TAB_SPACING, top + TABS_OFFSET));
    const grid = this.add.container(0, 0);
    const binds = activeBinds();
    const footerText = fillTemplate(tr('{abas}: abas · setas: escolher · {fechar}: fechar'), {
      abas: `${firstKey(binds.option1)}/${firstKey(binds.option2)}`,
      fechar: `${firstKey(binds.collection)}/${firstKey(binds.pause)}`,
    });
    const footer = chalkText(this, cx, top + PANEL.height - FOOTER_OFFSET, footerText, { size: 7, align: 'center', color: INK.apagado }).setOrigin(0.5);
    this.root = this.add.container(0, 0, [dim, panel, title, ...tabs, grid, footer]);
    this.fillGrid(grid, top + GRID_OFFSET, top + PANEL.height - FOOTER_OFFSET * 2);
  }

  private unknownMark(x: number, y: number): Phaser.GameObjects.Container {
    const label = chalkText(this, 0, 0, UNKNOWN_LABEL, { size: 12, align: 'center', color: INK.giz }).setOrigin(0.5);
    const band = this.add.rectangle(0, 0, label.width + UNKNOWN_BAND_PAD * 2, label.height, COLORS.noite, UNKNOWN_BAND_ALPHA);
    return this.add.container(x, y, [band, label]);
  }

  private tabLabel(tab: CollectionTab, total: string, x: number, y: number): Phaser.GameObjects.Text {
    const name = tab === 'turma' ? tr('Turma') : tr('Vilão');
    const active = tab === this.tab;
    const text = chalkText(this, x, y, `${name} ${total}`, { size: 9, align: 'center', color: active ? INK.dourado : INK.apagado }).setOrigin(0.5);
    text.setInteractive({ useHandCursor: true }).on(Phaser.Input.Events.POINTER_UP, () => this.showTab(tab));
    return text;
  }

  private fillGrid(grid: Phaser.GameObjects.Container, areaTop: number, areaBottom: number): void {
    const entries = collectionEntries(this.tab, BUFFS, ENEMY_BUFFS, save.data.diario);
    this.laid = this.tab === 'turma' ? this.layoutSections(grid, entries, areaTop, areaBottom) : this.layoutVillain(entries, areaTop, areaBottom);
    this.cards = entries.map((entry, i) => {
      const at = this.laid[i];
      const card = new BuffCard(this, grid, at.x, at.y - CENTER_SHIFT, CARD.width, CARD.height, cardContent(entry), CARD_SCALE, (focused) => focused && this.setFocus(i));
      if (entry.known) card.revealNow();
      else grid.add(this.unknownMark(at.x + CELL.width / 2, at.y + CELL.height / 2));
      return card;
    });
  }

  private layoutSections(grid: Phaser.GameObjects.Container, entries: CollectionEntry[], areaTop: number, areaBottom: number): LaidCard[] {
    const top = areaTop + Math.max(0, (areaBottom - areaTop - sectionsHeight(SECTION_METRICS)) / 2);
    const { sections, cards } = raritySections(entries, SECTION_METRICS, GAME_WIDTH / 2, top);
    for (const section of sections) grid.add(drawRaritySection(this, section, save.data.opcoes.reduzirFlashes));
    return cards;
  }

  private layoutVillain(entries: CollectionEntry[], areaTop: number, areaBottom: number): LaidCard[] {
    const gridWidth = VILLAIN_COLUMNS * CELL.width + (VILLAIN_COLUMNS - 1) * CARD_GAP;
    const rows = Math.ceil(entries.length / VILLAIN_COLUMNS);
    const gridHeight = rows * CELL.height + (rows - 1) * CARD_GAP;
    const top = areaTop + Math.max(0, (areaBottom - areaTop - gridHeight) / 2);
    return gridRows(gridCells(entries.length, VILLAIN_COLUMNS, CELL, CARD_GAP, { x: GAME_WIDTH / 2 - gridWidth / 2, y: top }), VILLAIN_COLUMNS);
  }

}
