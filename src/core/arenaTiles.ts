import { cellPick } from '@/core/cellHash';
import type { RoomTemplate } from '@/data/types';

export interface ArenaTile {
  frame: string;
  col: number;
  row: number;
}

export interface ArenaSize {
  cols: number;
  rows: number;
  marginCols: number;
  marginRows: number;
}

export type ArenaObstacle = RoomTemplate['obstaculos'][number];

export const BACK_WALL_RISE = 3;
const FLOOR_VARIANTS = [0, 0, 1, 2, 3, 0, 3] as const;
const DUNGEON_VARIANTS = 2;
const WALL_VARIANTS = 2;
const ROCK_VARIANTS = 2;
const WALL_FACE_VARIANTS = 20;
const LOW_THEMES = 2;
const STORAGE_FRAMES = ['pr01_caixote_0', 'pr01_caixote_0', 'pr01_barril_0', 'pr01_feno_0'] as const;

function pick(col: number, row: number, count: number): number {
  return cellPick(col, row, count);
}

function isOutside(col: number, row: number, size: ArenaSize): boolean {
  return col < 0 || row < 0 || col >= size.cols || row >= size.rows;
}

function isBackWallRise(col: number, row: number, size: ArenaSize): boolean {
  return col >= 0 && col < size.cols && row < 0 && row >= -BACK_WALL_RISE;
}

function wallFaceFrame(col: number, row: number): string {
  const roll = pick(col, row, WALL_FACE_VARIANTS);
  if (roll < 2) return 'ts02_parede_rachada_0';
  if (roll < 4 && row === 0) return 'ts02_parede_musgo_0';
  if (roll === 4) return 'ts02_parede_falha_0';
  return `ts02_parede_frente_${pick(row, col, WALL_VARIANTS)}`;
}

function backWallRiseFrame(col: number, row: number): string {
  if (row === -BACK_WALL_RISE) return `ts02_parede_topo_${pick(col, row, WALL_VARIANTS)}`;
  return wallFaceFrame(col, row);
}

function isSideOrBottomWall(col: number, row: number, size: ArenaSize): boolean {
  return col === 0 || col === size.cols - 1 || row === size.rows - 1;
}

function floorFrame(col: number, row: number): string {
  if (row === 1 && col === 1) return 'ts01_piso_sombra_2';
  if (row === 1) return 'ts01_piso_sombra_0';
  if (col === 1) return 'ts01_piso_sombra_1';
  return `ts01_piso_${FLOOR_VARIANTS[pick(col, row, FLOOR_VARIANTS.length)]}`;
}

export function groundFrameAt(col: number, row: number, size: ArenaSize): string {
  if (isBackWallRise(col, row, size)) return backWallRiseFrame(col, row);
  if (isOutside(col, row, size)) return `ts01_masmorra_${pick(col, row, DUNGEON_VARIANTS)}`;
  if (isSideOrBottomWall(col, row, size)) return `ts02_parede_topo_${pick(col, row, WALL_VARIANTS)}`;
  if (row === 0) return wallFaceFrame(col, row);
  return floorFrame(col, row);
}

export function arenaGroundTiles(size: ArenaSize): ArenaTile[] {
  const tiles: ArenaTile[] = [];
  for (let row = -size.marginRows; row < size.rows + size.marginRows; row++) {
    for (let col = -size.marginCols; col < size.cols + size.marginCols; col++) {
      tiles.push({ frame: groundFrameAt(col, row, size), col, row });
    }
  }
  return tiles;
}

function obstacleFrame(obstacle: ArenaObstacle, col: number, row: number): string {
  if (obstacle.tipo === 'alto') return row === obstacle.y ? 'pr01_pilar_topo_0' : 'pr01_pilar_corpo_0';
  const isStorage = pick(obstacle.x, obstacle.y, LOW_THEMES) === 0;
  if (isStorage) return STORAGE_FRAMES[pick(col, row, STORAGE_FRAMES.length)];
  return `pr01_pedras_${pick(row, col, ROCK_VARIANTS)}`;
}

export function obstacleTiles(obstacle: ArenaObstacle): ArenaTile[] {
  const tiles: ArenaTile[] = [];
  for (let row = obstacle.y; row < obstacle.y + obstacle.h; row++) {
    for (let col = obstacle.x; col < obstacle.x + obstacle.w; col++) {
      tiles.push({ frame: obstacleFrame(obstacle, col, row), col, row });
    }
  }
  return tiles;
}
