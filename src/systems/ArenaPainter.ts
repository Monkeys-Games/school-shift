import Phaser from 'phaser';
import { arenaGroundTiles, obstacleTiles, type ArenaObstacle, type ArenaSize, type ArenaTile } from '@/core/arenaTiles';
import { depthForBaseY } from '@/core/depthSort';

const ATLAS_BY_PREFIX: Record<string, string> = {
  ts01: 'atlas:ts01_terreno_passado',
  ts02: 'atlas:ts02_paredes_passado',
  pr01: 'atlas:pr01_props_passado',
};
const DOOR_ATLAS = 'atlas:pr04_portas_passado';
const DOOR_OPEN = 'pr04_porta_aberta_0';
const DOOR_CLOSED = 'pr04_porta_fechada_0';
const GROUND_DEPTH = -10;
const DOOR_DEPTH = -4;
export const ARENA_BACKGROUND = 0x1b1a21;
export const ARENA_MARGIN = { cols: 24, rows: 12 } as const;

export interface PaintedArena {
  layer: Phaser.GameObjects.RenderTexture;
  entranceDoor: Phaser.GameObjects.Image;
  exitDoor: Phaser.GameObjects.Image;
  setVisible(visible: boolean): void;
  setExitOpen(open: boolean): void;
  destroy(): void;
}

export interface ArenaLayout {
  tile: number;
  cols: number;
  rows: number;
  doorY: number;
  obstacles: readonly ArenaObstacle[];
}

export function canPaintArena(scene: Phaser.Scene): boolean {
  return [...Object.values(ATLAS_BY_PREFIX), DOOR_ATLAS].every((key) => scene.textures.exists(key));
}

function atlasFor(frame: string): string {
  return ATLAS_BY_PREFIX[frame.slice(0, frame.indexOf('_'))];
}

function stampTiles(layer: Phaser.GameObjects.RenderTexture, tiles: readonly ArenaTile[], layout: ArenaLayout): void {
  for (const tile of tiles) {
    const x = (tile.col + ARENA_MARGIN.cols) * layout.tile;
    const y = (tile.row + ARENA_MARGIN.rows) * layout.tile;
    layer.drawFrame(atlasFor(tile.frame), tile.frame, x, y);
  }
}

function addStandingTiles(scene: Phaser.Scene, obstacle: ArenaObstacle, tile: number): Phaser.GameObjects.Image[] {
  const depth = depthForBaseY((obstacle.y + obstacle.h) * tile);
  return obstacleTiles(obstacle).map((t) => scene.add.image(t.col * tile, t.row * tile, atlasFor(t.frame), t.frame).setOrigin(0).setDepth(depth));
}

function addDoor(scene: Phaser.Scene, x: number, y: number, frame: string): Phaser.GameObjects.Image {
  return scene.add.image(x, y, DOOR_ATLAS, frame).setDepth(DOOR_DEPTH);
}

export function paintArena(scene: Phaser.Scene, layout: ArenaLayout): PaintedArena {
  const size: ArenaSize = { cols: layout.cols, rows: layout.rows, marginCols: ARENA_MARGIN.cols, marginRows: ARENA_MARGIN.rows };
  const width = (layout.cols + ARENA_MARGIN.cols * 2) * layout.tile;
  const height = (layout.rows + ARENA_MARGIN.rows * 2) * layout.tile;
  const layer = scene.add
    .renderTexture(-ARENA_MARGIN.cols * layout.tile, -ARENA_MARGIN.rows * layout.tile, width, height)
    .setOrigin(0)
    .setDepth(GROUND_DEPTH);
  stampTiles(layer, arenaGroundTiles(size), layout);
  const standing: Phaser.GameObjects.Image[] = [];
  for (const obstacle of layout.obstacles) {
    if (obstacle.tipo === 'alto') standing.push(...addStandingTiles(scene, obstacle, layout.tile));
    else stampTiles(layer, obstacleTiles(obstacle), layout);
  }
  const entranceDoor = addDoor(scene, layout.tile / 2, layout.doorY, DOOR_CLOSED);
  const exitDoor = addDoor(scene, layout.cols * layout.tile - layout.tile / 2, layout.doorY, DOOR_CLOSED);
  return {
    layer,
    entranceDoor,
    exitDoor,
    setVisible(visible) {
      layer.setVisible(visible);
      entranceDoor.setVisible(visible);
      exitDoor.setVisible(visible);
      for (const image of standing) image.setVisible(visible);
    },
    setExitOpen(open) {
      exitDoor.setFrame(open ? DOOR_OPEN : DOOR_CLOSED);
    },
    destroy() {
      layer.destroy();
      entranceDoor.destroy();
      exitDoor.destroy();
      for (const image of standing) image.destroy();
    },
  };
}
