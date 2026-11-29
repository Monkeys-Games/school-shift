import Phaser from 'phaser';
import { depthForFeet } from '@/core/depthSort';
import { cellKey, floorDecals, TORCH_ROW, wallFixtureTiles, type DecorContext } from '@/core/arenaDecor';
import type { ArenaMood } from '@/core/arenaMood';
import { candleCells, candleTiles, carpetTiles, litTorchCols, moodFloorExtras, moodReservedCells, unlitTorchTiles, wallExtraTiles } from '@/core/arenaMoodDecor';
import { arenaGroundTiles, BACK_WALL_RISE, obstacleTiles, type ArenaObstacle, type ArenaSize, type ArenaTile } from '@/core/arenaTiles';
import { ARENA_THEMES, themeAtlas, themeFrame, themeTileFrame, type ArenaTheme } from '@/core/arenaTheme';
import { exitArrowTiles, extrasReservedCells, neonRingTiles } from '@/core/futuroExtras';
import { addFuturoExtras, FUTURO_EXTRA_ATLASES, type FuturoExtras } from '@/systems/FuturoExtras';
import { lightArena, TORCH_DEPTH, type ArenaLighting } from '@/systems/ArenaLighting';

const DOOR_OPEN = 'pr04_porta_aberta_0';
const DOOR_CLOSED = 'pr04_porta_fechada_0';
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
  theme: ArenaTheme;
}

export function canPaintArena(scene: Phaser.Scene, theme: ArenaTheme): boolean {
  const extras = theme === 'futuro' ? FUTURO_EXTRA_ATLASES : [];
  return [...Object.values(ARENA_THEMES[theme].atlases), ...extras].every((key) => scene.textures.exists(key));
}

function themed(frame: string, layout: ArenaLayout): { atlas: string; frame: string } {
  const name = themeFrame(frame, layout.theme);
  return { atlas: themeAtlas(name, layout.theme), frame: name };
}

function stampTiles(layer: Phaser.GameObjects.RenderTexture, tiles: readonly ArenaTile[], layout: ArenaLayout): void {
  for (const tile of tiles) {
    const x = (tile.col + ARENA_MARGIN.cols) * layout.tile;
    const y = (tile.row + ARENA_MARGIN.rows) * layout.tile;
    const frame = themeTileFrame(tile, layout.theme);
    layer.drawFrame(themeAtlas(frame, layout.theme), frame, x, y);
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
    return obstacleTiles(obstacle).map((tile) => {
      const art = themed(tile.frame, layout);
      return scene.add.image(tile.col * layout.tile, tile.row * layout.tile, art.atlas, art.frame).setOrigin(0).setDepth(depth).setTint(OBSTACLE_AMBIENT_TINT);
    });
  });
}

function addDoor(scene: Phaser.Scene, layout: ArenaLayout, x: number, y: number): Phaser.GameObjects.Image {
  const art = themed(DOOR_CLOSED, layout);
  return scene.add.image(x, y, art.atlas, art.frame).setDepth(DOOR_DEPTH);
}

function addTorches(scene: Phaser.Scene, layout: ArenaLayout): Phaser.GameObjects.Sprite[] {
  const animation = themeFrame(`pr05_${layout.mood.torchFixture}_idle`, layout.theme);
  const art = themed(`pr05_${layout.mood.torchFixture}_idle_0`, layout);
  return litTorchCols(layout.cols, layout.mood).map((col) => {
    const torch = scene.add.sprite((col + 0.5) * layout.tile, (TORCH_ROW + 0.5) * layout.tile, art.atlas, art.frame).setDepth(TORCH_DEPTH);
    if (scene.anims.exists(animation)) torch.play({ key: animation, startFrame: col % 6 });
    return torch;
  });
}

function lightLayout(layout: ArenaLayout, decor: DecorContext, extraLights: readonly { x: number; y: number }[]) {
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
    floorLights: [
      ...candleCells(decor, layout.mood).map(({ col, row }) => ({ x: (col + 0.5) * layout.tile, y: row * layout.tile + CANDLE_FLAME_OFFSET_Y })),
      ...extraLights,
    ],
    ambientDarkness: layout.mood.ambientDarkness * ARENA_THEMES[layout.theme].darknessScale,
    roomLight: layout.mood.roomLight,
    lightColor: ARENA_THEMES[layout.theme].lightColors[layout.mood.tier],
    darknessColor: ARENA_THEMES[layout.theme].darknessColor,
    sparkColors: ARENA_THEMES[layout.theme].sparkColors,
    flicker: ARENA_THEMES[layout.theme].flicker,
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
  if (layout.theme === 'futuro') {
    stampTiles(layer, [...neonRingTiles(decor), ...exitArrowTiles(decor)], layout);
    for (const cell of extrasReservedCells(decor)) reserved.add(cell);
  }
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
  const entranceDoor = addDoor(scene, layout, layout.tile / 2, layout.doorY);
  const exitDoor = addDoor(scene, layout, layout.cols * layout.tile - layout.tile / 2, layout.doorY);
  const torches = addTorches(scene, layout);
  const obstacles = addObstacles(scene, layout);
  const extras: FuturoExtras | null =
    layout.theme === 'futuro'
      ? addFuturoExtras(scene, {
          tile: layout.tile,
          cols: layout.cols,
          context: decor,
          lightColor: ARENA_THEMES.futuro.lightColors[layout.mood.tier],
          steadyLight: layout.steadyLight,
        })
      : null;
  const lighting: ArenaLighting = lightArena(scene, lightLayout(layout, decor, extras?.floorLights ?? []));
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
      extras?.setVisible(visible);
    },
    setExitOpen(open) {
      exitDoor.setFrame(themeFrame(open ? DOOR_OPEN : DOOR_CLOSED, layout.theme));
    },
    destroy() {
      layer.destroy();
      entranceDoor.destroy();
      exitDoor.destroy();
      for (const torch of torches) torch.destroy();
      for (const obstacle of obstacles) obstacle.destroy();
      lighting.destroy();
      extras?.destroy();
    },
  };
}
