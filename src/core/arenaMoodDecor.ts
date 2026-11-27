import { cellPick } from '@/core/cellHash';
import { cellKey, isOpenFloor, TORCH_ROW, torchCols, type DecorContext } from '@/core/arenaDecor';
import type { ArenaMood } from '@/core/arenaMood';
import type { ArenaTile } from '@/core/arenaTiles';

export interface FloorLight {
  col: number;
  row: number;
}

const WALL_EXTRA_ROW = -2;
const WALL_EXTRA_OFFSET = 2;
const CARPET_FRAMES = ['pr05_tapete_0', 'pr05_tapete_1'] as const;
const CANDLE_FRAME = 'pr05_velas_0';
const UNLIT_TORCH_FRAME = 'pr05_tocha_apagada_0';
const CANDLE_CORNER_ROW = 2;
const CANDLE_CORNER_COL = 2;
const CANDLE_CARPET_INSET = 5;

function distanceFromCenter(col: number, cols: number): number {
  return Math.abs(col - (cols - 1) / 2);
}

function isLitAt(col: number, cols: number, mood: ArenaMood): boolean {
  const distance = distanceFromCenter(col, cols);
  return mood.litTorchDistances.some((d) => Math.abs(distance - d) < 1);
}

export function litTorchCols(cols: number, mood: ArenaMood): number[] {
  return torchCols(cols).filter((col) => isLitAt(col, cols, mood));
}

export function unlitTorchTiles(cols: number, mood: ArenaMood): ArenaTile[] {
  return torchCols(cols)
    .filter((col) => !isLitAt(col, cols, mood))
    .map((col) => ({ frame: UNLIT_TORCH_FRAME, col, row: TORCH_ROW }));
}

export function wallExtraTiles(cols: number, mood: ArenaMood, salt: number): ArenaTile[] {
  if (mood.wallExtras.length === 0) return [];
  return torchCols(cols).map((col) => {
    const outward = col < cols / 2 ? -WALL_EXTRA_OFFSET : WALL_EXTRA_OFFSET;
    const frame = mood.wallExtras[cellPick(col, WALL_EXTRA_ROW, mood.wallExtras.length, salt)];
    return { frame, col: col + outward, row: WALL_EXTRA_ROW };
  });
}

function carpetRows(context: DecorContext): readonly [number, number] {
  return [context.doorRow, context.doorRow + 1];
}

export function carpetTiles(context: DecorContext, mood: ArenaMood): ArenaTile[] {
  if (!mood.carpet) return [];
  const tiles: ArenaTile[] = [];
  carpetRows(context).forEach((row, edge) => {
    for (let col = 1; col < context.size.cols - 1; col++) {
      const blocked = context.obstacles.some((o) => col >= o.x && col < o.x + o.w && row >= o.y && row < o.y + o.h);
      if (!blocked) tiles.push({ frame: CARPET_FRAMES[edge], col, row });
    }
  });
  return tiles;
}

function candidateCandles(context: DecorContext, mood: ArenaMood): FloorLight[] {
  const { cols, rows } = context.size;
  if (mood.carpet) {
    const [top, bottom] = carpetRows(context);
    const left = CANDLE_CARPET_INSET;
    const right = cols - 1 - CANDLE_CARPET_INSET;
    return [
      { col: left, row: top - 1 },
      { col: right, row: top - 1 },
      { col: left, row: bottom + 1 },
      { col: right, row: bottom + 1 },
    ];
  }
  return [
    { col: CANDLE_CORNER_COL, row: CANDLE_CORNER_ROW },
    { col: cols - 1 - CANDLE_CORNER_COL, row: CANDLE_CORNER_ROW },
    { col: CANDLE_CORNER_COL, row: rows - 1 - CANDLE_CORNER_ROW },
    { col: cols - 1 - CANDLE_CORNER_COL, row: rows - 1 - CANDLE_CORNER_ROW },
  ];
}

export function candleCells(context: DecorContext, mood: ArenaMood): FloorLight[] {
  return candidateCandles(context, mood)
    .filter(({ col, row }) => isOpenFloor(col, row, context))
    .slice(0, mood.candles);
}

export function candleTiles(context: DecorContext, mood: ArenaMood): ArenaTile[] {
  return candleCells(context, mood).map(({ col, row }) => ({ frame: CANDLE_FRAME, col, row }));
}

export function moodReservedCells(context: DecorContext, mood: ArenaMood): Set<string> {
  const cells = [...carpetTiles(context, mood), ...candleTiles(context, mood)];
  return new Set(cells.map(({ col, row }) => cellKey(col, row)));
}

export function moodFloorExtras(context: DecorContext, mood: ArenaMood, taken: ReadonlySet<string>): ArenaTile[] {
  if (mood.floorExtras.length === 0) return [];
  const extras: ArenaTile[] = [];
  for (let row = 1; row < context.size.rows - 1; row++) {
    for (let col = 1; col < context.size.cols - 1; col++) {
      if (taken.has(cellKey(col, row)) || !isOpenFloor(col, row, context)) continue;
      if (cellPick(col + 101, row + 37, mood.floorExtraOneIn, context.salt) !== 0) continue;
      extras.push({ frame: mood.floorExtras[cellPick(row, col + 7, mood.floorExtras.length, context.salt)], col, row });
    }
  }
  return extras;
}
