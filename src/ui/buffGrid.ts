import Phaser from 'phaser';
import type { Tag } from '@/config/constants';
import { BUFF_TILE, buffTileOrigins, stackLabel } from '@/core/hudLists';
import { chalkText } from '@/ui/text';

const CARD_ATLAS = 'atlas:cartas_buff';
const PARTY_TILE_EDGE = 0x2b1d14;
const TILE_FILL = 0x0b120e;
const COUNT_STROKE = '#000000';
const COUNT_STROKE_WIDTH = 2;

export interface BuffTileEntry {
  id: string;
  tag: Tag;
  pilhas: number;
}

interface Tile {
  edge: Phaser.GameObjects.Rectangle;
  art: Phaser.GameObjects.Image;
  count: Phaser.GameObjects.Text;
  frame?: string;
}

export class BuffGrid {
  readonly container: Phaser.GameObjects.Container;
  readonly area: Phaser.GameObjects.Rectangle;
  private readonly tiles: Tile[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly edgeColor = PARTY_TILE_EDGE,
  ) {
    this.container = scene.add.container(0, 0);
    this.area = scene.add.rectangle(0, 0, 1, 1).setOrigin(0).setAlpha(0);
  }

  update(entries: readonly BuffTileEntry[], x: number, y: number, columnWidth: number): number {
    const origins = buffTileOrigins(entries.length, columnWidth);
    this.container.setPosition(x, y).setVisible(origins.length > 0);
    while (this.tiles.length < origins.length) this.tiles.push(this.makeTile());
    this.tiles.forEach((tile, i) => {
      const origin = origins[i];
      const entry = entries[i];
      const visible = origin !== undefined && entry !== undefined;
      tile.edge.setVisible(visible);
      tile.art.setVisible(visible);
      tile.count.setVisible(visible);
      if (visible) this.paint(tile, entry, origin.x, origin.y);
    });
    const last = origins.at(-1);
    const height = last ? last.y + BUFF_TILE.height : 0;
    const width = Math.max(0, ...origins.map((o) => o.x + BUFF_TILE.width));
    this.area.setPosition(x, y).setSize(Math.max(1, width), Math.max(1, height)).setVisible(origins.length > 0);
    return height;
  }

  private makeTile(): Tile {
    const tile: Tile = {
      edge: this.scene.add.rectangle(0, 0, BUFF_TILE.width, BUFF_TILE.height, TILE_FILL).setOrigin(0).setStrokeStyle(1, this.edgeColor),
      art: this.scene.add.image(0, 0, CARD_ATLAS),
      count: chalkText(this.scene, 0, 0, '', { size: 6 }).setOrigin(1, 1).setStroke(COUNT_STROKE, COUNT_STROKE_WIDTH),
    };
    this.container.add([tile.edge, tile.art, tile.count]);
    return tile;
  }

  private paint(tile: Tile, entry: BuffTileEntry, x: number, y: number): void {
    tile.edge.setPosition(x, y);
    tile.count.setPosition(x + BUFF_TILE.width - 1, y + BUFF_TILE.height).setText(stackLabel(entry.pilhas));
    const frame = this.artFrame(entry);
    if (frame !== tile.frame) {
      tile.frame = frame;
      if (frame) tile.art.setTexture(CARD_ATLAS, frame);
    }
    tile.art.setVisible(frame !== undefined).setPosition(x + BUFF_TILE.width / 2, y + BUFF_TILE.height / 2);
    if (frame?.startsWith('ilustra_')) tile.art.setDisplaySize(BUFF_TILE.width - 2, BUFF_TILE.height - 2);
    else tile.art.setScale(1);
  }

  private artFrame(entry: BuffTileEntry): string | undefined {
    const candidates = [`ilustra_${entry.id}`, `ilustra_tag_${entry.tag}`, `tag_${entry.tag}`];
    if (!this.scene.textures.exists(CARD_ATLAS)) return undefined;
    const texture = this.scene.textures.get(CARD_ATLAS);
    return candidates.find((name) => texture.has(name));
  }
}
