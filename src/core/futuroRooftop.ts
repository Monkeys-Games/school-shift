import { cellPick } from '@/core/cellHash';
import { BACK_WALL_RISE, type ArenaTile } from '@/core/arenaTiles';

export const SKY_VARIANTS = 3;
export const CITY_BELOW_VARIANTS = 3;
export const FACADE_VARIANTS = 4;
export const ROOF_VARIANTS = 2;
export const PARAPET_VARIANTS = 2;
export const LEDGE_VARIANTS = 2;
const BUILDING_WIDTH_COLS = 3;
const BUILDING_HEIGHTS = [1, 2, 3, 3, 2] as const;
const WALL_FACE = /^ts02_parede_(frente|rachada|musgo|falha)_/;
const WALL_TOP = /^ts02_parede_topo_/;
const OUTSIDE = /^ts01_masmorra_/;

export function buildingHeight(col: number): number {
  const building = Math.floor(col / BUILDING_WIDTH_COLS);
  return BUILDING_HEIGHTS[cellPick(building, 0, BUILDING_HEIGHTS.length)];
}

function skylineFrame(col: number, row: number): string {
  const floorsUp = -row;
  const height = buildingHeight(col);
  if (floorsUp > height) return `ts03_ceu_${cellPick(col, row, SKY_VARIANTS)}`;
  if (floorsUp === height) return `ts04_predio_topo_${cellPick(col, row, ROOF_VARIANTS)}`;
  return `ts04_predio_${cellPick(col, row, FACADE_VARIANTS)}`;
}

export function rooftopFrame(tile: ArenaTile): string | null {
  const { frame, col, row } = tile;
  if (OUTSIDE.test(frame)) {
    return row < -BACK_WALL_RISE ? `ts03_ceu_${cellPick(col, row, SKY_VARIANTS)}` : `ts03_abismo_${cellPick(col, row, CITY_BELOW_VARIANTS)}`;
  }
  if (row < 0 && (WALL_FACE.test(frame) || WALL_TOP.test(frame))) return skylineFrame(col, row);
  if (row === 0 && WALL_FACE.test(frame)) return `ts04_parapeito_${cellPick(col, row, PARAPET_VARIANTS)}`;
  if (WALL_TOP.test(frame)) return `ts04_parapeito_topo_${cellPick(col, row, LEDGE_VARIANTS)}`;
  return null;
}
