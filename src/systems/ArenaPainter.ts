import Phaser from 'phaser';
import { depthForFeet } from '@/core/depthSort';
import { cellKey, floorDecals, TORCH_ROW, wallFixtureTiles, type DecorContext } from '@/core/arenaDecor';
import type { ArenaMood } from '@/core/arenaMood';
import { candleCells, candleTiles, carpetTiles, litTorchCols, moodFloorExtras, moodReservedCells, unlitTorchTiles, wallExtraTiles } from '@/core/arenaMoodDecor';
import { arenaGroundTiles, BACK_WALL_RISE, obstacleTiles, type ArenaObstacle, type ArenaSize, type ArenaTile } from '@/core/arenaTiles';
import { lightArena, TORCH_DEPTH, type ArenaLighting } from '@/systems/ArenaLighting';

const ATLAS_BY_PREFIX: Record<string, string> = {
  ts01: 'atlas:ts01_terreno_passado',
  ts02: 'atlas:ts02_paredes_passado',
  pr01: 'atlas:pr01_props_passado',
  pr05: 'atlas:pr05_decoracao_passado',
};
const DOOR_ATLAS = 'atlas:pr04_portas_passado';
const DOOR_OPEN = 'pr04_porta_aberta_0';
const DOOR_CLOSED = 'pr04_porta_fechada_0';
const LIGHT_COLORS = { warm: 0xffaf64, ember: 0xff5a3c } as const;
const CANDLE_FLAME_OFFSET_Y = 6;
const TORCH_FLAME_OFFSET_Y = 5;
const GROUND_DEPTH = -10;
const OBSTACLE_AMBIENT_TINT = 0xb8b4bc;
const DOOR_DEPTH = -4;
const SHADOW_COLOR = 0x0b0a12;
const CAST_SHADOW = {
  alto: { height: 6, alpha: 0.45, offsetX: 3 },
  baixo: { height: 3, alpha: 0.35, offsetX: 2 },
} as const;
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
  salt: number;
  steadyLight: boolean;
  mood: ArenaMood;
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

function castObstacleShadows(layer: Phaser.GameObjects.RenderTexture, layout: ArenaLayout): void {
  for (const obstacle of layout.obstacles) {
    const shadow = CAST_SHADOW[obstacle.tipo];
    const x = (obstacle.x + ARENA_MARGIN.cols) * layout.tile + shadow.offsetX;
    const y = (obstacle.y + obstacle.h + ARENA_MARGIN.rows) * layout.tile;
    layer.fill(SHADOW_COLOR, shadow.alpha, x, y, obstacle.w * layout.tile, shadow.height);
  }
}

function addObstacles(scene: Phaser.Scene, layout: ArenaLayout): Phaser.GameObjects.Image[] {
  return layout.obstacles.flatMap((obstacle) => {
    const depth = depthForFeet((obstacle.y + obstacle.h) * layout.tile);
    return obstacleTiles(obstacle).map((tile) =>
      scene.add.image(tile.col * layout.tile, tile.row * layout.tile, atlasFor(tile.frame), tile.frame).setOrigin(0).setDepth(depth).setTint(OBSTACLE_AMBIENT_TINT),
    );
  });
}

function addDoor(scene: Phaser.Scene, x: number, y: number, frame: string): Phaser.GameObjects.Image {
  return scene.add.image(x, y, DOOR_ATLAS, frame).setDepth(DOOR_DEPTH);
}

function addTorches(scene: Phaser.Scene, layout: ArenaLayout): Phaser.GameObjects.Sprite[] {
  const animation = `pr05_${layout.mood.torchFixture}_idle`;
  return litTorchCols(layout.cols, layout.mood).map((col) => {
    const torch = scene.add
      .sprite((col + 0.5) * layout.tile, (TORCH_ROW + 0.5) * layout.tile, ATLAS_BY_PREFIX.pr05, `${animation}_0`)
      .setDepth(TORCH_DEPTH);
    if (scene.anims.exists(animation)) torch.play({ key: animation, startFrame: col % 6 });
    return torch;
  });
}

function lightLayout(layout: ArenaLayout, decor: DecorContext) {
  const flameY = TORCH_ROW * layout.tile + TORCH_FLAME_OFFSET_Y;
  return {
    tile: layout.tile,
    left: 0,
    top: -BACK_WALL_RISE * layout.tile,
    width: layout.cols * layout.tile,
    height: (layout.rows + BACK_WALL_RISE) * layout.tile,
    roomWidth: layout.cols * layout.tile,
    roomHeight: layout.rows * layout.tile,
    torchPoints: litTorchCols(layout.cols, layout.mood).map((col) => ({ x: (col + 0.5) * layout.tile, flameY })),
    floorLights: candleCells(decor, layout.mood).map(({ col, row }) => ({ x: (col + 0.5) * layout.tile, y: row * layout.tile + CANDLE_FLAME_OFFSET_Y })),
    ambientDarkness: layout.mood.ambientDarkness,
    roomLight: layout.mood.roomLight,
    lightColor: LIGHT_COLORS[layout.mood.lightTone],
    steadyLight: layout.steadyLight,
  };
}

function stampMoodDecor(layer: Phaser.GameObjects.RenderTexture, layout: ArenaLayout, decor: DecorContext): void {
  const { mood } = layout;
  stampTiles(layer, carpetTiles(decor, mood), layout);
  stampTiles(layer, wallFixtureTiles(layout.cols, mood.banner), layout);
  stampTiles(layer, unlitTorchTiles(layout.cols, mood), layout);
  stampTiles(layer, wallExtraTiles(layout.cols, mood, layout.salt), layout);
  const reserved = moodReservedCells(decor, mood);
  const decals = floorDecals({ ...decor, edgeDecalOneIn: mood.edgeDecalOneIn, reserved });
  stampTiles(layer, decals, layout);
  const taken = new Set([...reserved, ...decals.map(({ col, row }) => cellKey(col, row))]);
  stampTiles(layer, moodFloorExtras(decor, mood, taken), layout);
  stampTiles(layer, candleTiles(decor, mood), layout);
}

export function paintArena(scene: Phaser.Scene, layout: ArenaLayout): PaintedArena {
  const size: ArenaSize = { cols: layout.cols, rows: layout.rows, marginCols: ARENA_MARGIN.cols, marginRows: ARENA_MARGIN.rows };
  const width = (layout.cols + ARENA_MARGIN.cols * 2) * layout.tile;
  const height = (layout.rows + ARENA_MARGIN.rows * 2) * layout.tile;
  const layer = scene.add
    .renderTexture(-ARENA_MARGIN.cols * layout.tile, -ARENA_MARGIN.rows * layout.tile, width, height)
    .setOrigin(0)
    .setDepth(GROUND_DEPTH);
  const doorRow = Math.floor(layout.doorY / layout.tile);
  stampTiles(layer, arenaGroundTiles(size), layout);
  const decor: DecorContext = { size, obstacles: layout.obstacles, doorRow, salt: layout.salt };
  stampMoodDecor(layer, layout, decor);
  castObstacleShadows(layer, layout);
  const entranceDoor = addDoor(scene, layout.tile / 2, layout.doorY, DOOR_CLOSED);
  const exitDoor = addDoor(scene, layout.cols * layout.tile - layout.tile / 2, layout.doorY, DOOR_CLOSED);
  const torches = addTorches(scene, layout);
  const obstacles = addObstacles(scene, layout);
  const lighting: ArenaLighting = lightArena(scene, lightLayout(layout, decor));
  return {
    layer,
    entranceDoor,
    exitDoor,
    setVisible(visible) {
      layer.setVisible(visible);
      entranceDoor.setVisible(visible);
      exitDoor.setVisible(visible);
      for (const torch of torches) torch.setVisible(visible);
      for (const obstacle of obstacles) obstacle.setVisible(visible);
      lighting.setVisible(visible);
    },
    setExitOpen(open) {
      exitDoor.setFrame(open ? DOOR_OPEN : DOOR_CLOSED);
    },
    destroy() {
      layer.destroy();
      entranceDoor.destroy();
      exitDoor.destroy();
      for (const torch of torches) torch.destroy();
      for (const obstacle of obstacles) obstacle.destroy();
      lighting.destroy();
    },
  };
}
