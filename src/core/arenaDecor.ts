import { cellPick } from '@/core/cellHash';
import type { ArenaObstacle, ArenaSize, ArenaTile } from '@/core/arenaTiles';

export type WallFixtureKind = 'torch' | 'banner';

export interface WallFixture {
  kind: WallFixtureKind;
  col: number;
}

export interface DecorContext {
  size: ArenaSize;
  obstacles: readonly ArenaObstacle[];
  doorRow: number;
  salt: number;
  edgeDecalOneIn?: number;
  reserved?: ReadonlySet<string>;
}

export const TORCH_ROW = -1;
export const BANNER_TOP_ROW = -2;
const TORCH_DISTANCES_FROM_CENTER = [3, 9] as const;
const MIN_TORCH_COL = 2;
const DOOR_LANE_HALF_HEIGHT = 1;
const DOOR_LANE_DEPTH = 3;
const EDGE_DECAL_ONE_IN = 5;
const MIDDLE_DECAL_ONE_IN = 16;
const CENTER_DECAL_ONE_IN = 45;
const CENTER_DISTANCE = 4;
const CHALK_DOODLES = 3;
const CHALK_PER_ROOM = 2;
const EDGE_DECALS = ['pr05_pedrinhas_0', 'pr05_pedrinhas_1', 'pr05_musgo_0', 'pr05_musgo_1', 'pr05_entulho_0'] as const;
const MIDDLE_DECALS = ['pr05_rachadura_0', 'pr05_rachadura_1', 'pr05_pedrinhas_0', 'pr05_poca_0'] as const;
const CENTER_DECALS = ['pr05_rachadura_0', 'pr05_rachadura_1'] as const;

export function torchCols(cols: number): number[] {
  const center = (cols - 1) / 2;
  const result: number[] = [];
  for (const distance of TORCH_DISTANCES_FROM_CENTER) {
    const left = Math.floor(center - distance);
    if (left < MIN_TORCH_COL) continue;
    result.push(left, cols - 1 - left);
  }
  return result.sort((a, b) => a - b);
}

function bannerColsBetween(left: number, right: number): number[] {
  const middle = (left + right) / 2;
  return Number.isInteger(middle) ? [middle] : [Math.floor(middle), Math.ceil(middle)];
}

export function wallFixtures(cols: number): WallFixture[] {
  const torches = torchCols(cols);
  const fixtures: WallFixture[] = torches.map((col) => ({ kind: 'torch', col }));
  for (let i = 1; i < torches.length; i++) {
    for (const col of bannerColsBetween(torches[i - 1], torches[i])) fixtures.push({ kind: 'banner', col });
  }
  return fixtures;
}

export function wallFixtureTiles(cols: number, banner = 'pr05_estandarte'): ArenaTile[] {
  return wallFixtures(cols).flatMap((fixture): ArenaTile[] =>
    fixture.kind === 'banner'
      ? [
          { frame: `${banner}_0`, col: fixture.col, row: BANNER_TOP_ROW },
          { frame: `${banner}_1`, col: fixture.col, row: BANNER_TOP_ROW + 1 },
        ]
      : [],
  );
}

export function cellKey(col: number, row: number): string {
  return `${col},${row}`;
}

function distanceToWall(col: number, row: number, size: ArenaSize): number {
  return Math.min(col - 1, size.cols - 2 - col, row - 1, size.rows - 2 - row);
}

function isBlocked(col: number, row: number, obstacles: readonly ArenaObstacle[]): boolean {
  return obstacles.some((o) => col >= o.x - 1 && col < o.x + o.w + 1 && row >= o.y - 1 && row < o.y + o.h + 1);
}

function isDoorLane(col: number, row: number, context: DecorContext): boolean {
  const nearDoorRow = Math.abs(row - context.doorRow) <= DOOR_LANE_HALF_HEIGHT;
  const nearSide = col <= DOOR_LANE_DEPTH || col >= context.size.cols - 1 - DOOR_LANE_DEPTH;
  return nearDoorRow && nearSide;
}

function cornerDecals(size: ArenaSize): ArenaTile[] {
  const right = size.cols - 2;
  const bottom = size.rows - 2;
  return [
    { frame: 'pr05_teia_0', col: 1, row: 1 },
    { frame: 'pr05_teia_1', col: right, row: 1 },
    { frame: 'pr05_entulho_0', col: 1, row: bottom },
    { frame: 'pr05_pedrinhas_1', col: right, row: bottom },
  ];
}

function isCorner(col: number, row: number, size: ArenaSize): boolean {
  return (col === 1 || col === size.cols - 2) && (row === 1 || row === size.rows - 2);
}

function scatteredDecal(col: number, row: number, context: DecorContext): string | null {
  const distance = distanceToWall(col, row, context.size);
  const roll = (count: number) => cellPick(col, row, count, context.salt);
  if (distance === 0) return roll(context.edgeDecalOneIn ?? EDGE_DECAL_ONE_IN) === 0 ? EDGE_DECALS[cellPick(row, col, EDGE_DECALS.length, context.salt)] : null;
  if (distance < CENTER_DISTANCE) return roll(MIDDLE_DECAL_ONE_IN) === 0 ? MIDDLE_DECALS[cellPick(row, col, MIDDLE_DECALS.length, context.salt)] : null;
  return roll(CENTER_DECAL_ONE_IN) === 0 ? CENTER_DECALS[cellPick(row, col, CENTER_DECALS.length, context.salt)] : null;
}

function openCenterCells(context: DecorContext): { col: number; row: number }[] {
  const cells: { col: number; row: number }[] = [];
  for (let row = 1; row < context.size.rows - 1; row++) {
    for (let col = 1; col < context.size.cols - 1; col++) {
      if (distanceToWall(col, row, context.size) < CENTER_DISTANCE) continue;
      if (isBlocked(col, row, context.obstacles)) continue;
      cells.push({ col, row });
    }
  }
  return cells;
}

function chalkDoodles(context: DecorContext, taken: Set<string>): ArenaTile[] {
  const cells = openCenterCells(context).filter(({ col, row }) => !taken.has(cellKey(col, row)));
  const doodles: ArenaTile[] = [];
  for (let i = 0; i < CHALK_PER_ROOM && cells.length > 0; i++) {
    const [cell] = cells.splice(cellPick(i, cells.length, cells.length, context.salt), 1);
    doodles.push({ frame: `pr05_giz_${cellPick(cell.col, cell.row, CHALK_DOODLES, context.salt)}`, ...cell });
  }
  return doodles;
}

export function isOpenFloor(col: number, row: number, context: DecorContext): boolean {
  return !isBlocked(col, row, context.obstacles) && !isDoorLane(col, row, context);
}

export function floorDecals(context: DecorContext): ArenaTile[] {
  const { size, obstacles } = context;
  const decals = cornerDecals(size);
  for (let row = 1; row < size.rows - 1; row++) {
    for (let col = 1; col < size.cols - 1; col++) {
      if (isCorner(col, row, size) || isBlocked(col, row, obstacles) || isDoorLane(col, row, context)) continue;
      if (context.reserved?.has(cellKey(col, row))) continue;
      const frame = scatteredDecal(col, row, context);
      if (frame) decals.push({ frame, col, row });
    }
  }
  const taken = new Set([...decals.map(({ col, row }) => cellKey(col, row)), ...(context.reserved ?? [])]);
  return [...decals, ...chalkDoodles(context, taken)];
}
