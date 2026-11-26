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

const FLOOR_VARIANTS = [0, 0, 1, 2, 3, 0, 3] as const;
const DUNGEON_VARIANTS = 2;
const WALL_VARIANTS = 2;
const ROCK_VARIANTS = 2;
const HAY_ONE_IN = 3;
const COL_OFFSET = 1013;
const ROW_OFFSET = 2027;
const COL_PRIME = 73856093;
const ROW_PRIME = 19349663;

function hash(col: number, row: number): number {
  const mixed = Math.imul(col + COL_OFFSET, COL_PRIME) ^ Math.imul(row + ROW_OFFSET, ROW_PRIME);
  return mixed >>> 0;
}

function pick(col: number, row: number, count: number): number {
  return hash(col, row) % count;
}

function isOutside(col: number, row: number, size: ArenaSize): boolean {
  return col < 0 || row < 0 || col >= size.cols || row >= size.rows;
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
  if (isOutside(col, row, size)) return `ts01_masmorra_${pick(col, row, DUNGEON_VARIANTS)}`;
  if (isSideOrBottomWall(col, row, size)) return `ts02_parede_topo_${pick(col, row, WALL_VARIANTS)}`;
  if (row === 0) return `ts02_parede_frente_${pick(col, row, WALL_VARIANTS)}`;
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
  return pick(col, row, HAY_ONE_IN) === 0 ? 'pr01_feno_0' : `pr01_pedras_${pick(row, col, ROCK_VARIANTS)}`;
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
