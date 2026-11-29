import { cellPick } from '@/core/cellHash';
import { cellKey, isOpenFloor, torchCols, wallFixtures, type DecorContext } from '@/core/arenaDecor';
import type { ArenaObstacle, ArenaTile } from '@/core/arenaTiles';

export interface Cell {
  col: number;
  row: number;
}

export const NEON_RING_INSET = 2;
export const MACHINE_KINDS = ['gerador', 'venda', 'servidor'] as const;
export type MachineKind = (typeof MACHINE_KINDS)[number];
const DOOR_GAP_HALF = 1;
const EMBLEM_HALF = 1;
const MAX_VENTS = 3;
const VENT_ONE_IN = 9;
const EXIT_ARROWS = 2;
const EXIT_ARROW_GAP = 5;
const CORNER_FRAMES = { topLeft: 0, topRight: 1, bottomRight: 2, bottomLeft: 3 } as const;

function covers(obstacles: readonly ArenaObstacle[], col: number, row: number): boolean {
  return obstacles.some((o) => col >= o.x && col < o.x + o.w && row >= o.y && row < o.y + o.h);
}

function ringBounds(context: DecorContext) {
  const { cols, rows } = context.size;
  return { left: NEON_RING_INSET, right: cols - 1 - NEON_RING_INSET, top: NEON_RING_INSET, bottom: rows - 1 - NEON_RING_INSET };
}

function ringFrame(col: number, row: number, context: DecorContext): string | null {
  const { left, right, top, bottom } = ringBounds(context);
  const onSide = col === left || col === right;
  const onTopOrBottom = row === top || row === bottom;
  if (onSide && onTopOrBottom) {
    if (row === top) return `ts01_neon_canto_${col === left ? CORNER_FRAMES.topLeft : CORNER_FRAMES.topRight}`;
    return `ts01_neon_canto_${col === left ? CORNER_FRAMES.bottomLeft : CORNER_FRAMES.bottomRight}`;
  }
  if (onTopOrBottom && col > left && col < right) return 'ts01_neon_h_0';
  if (onSide && row > top && row < bottom) {
    const doorGap = Math.abs(row - context.doorRow) <= DOOR_GAP_HALF;
    return doorGap ? null : 'ts01_neon_v_0';
  }
  return null;
}

export function neonRingTiles(context: DecorContext): ArenaTile[] {
  const tiles: ArenaTile[] = [];
  const { left, right, top, bottom } = ringBounds(context);
  for (let row = top; row <= bottom; row++) {
    for (let col = left; col <= right; col++) {
      if (covers(context.obstacles, col, row)) continue;
      const frame = ringFrame(col, row, context);
      if (frame) tiles.push({ frame, col, row });
    }
  }
  return tiles;
}

export function exitArrowTiles(context: DecorContext): ArenaTile[] {
  const tiles: ArenaTile[] = [];
  for (let i = 0; i < EXIT_ARROWS; i++) {
    const col = context.size.cols - 1 - EXIT_ARROW_GAP + i;
    if (!covers(context.obstacles, col, context.doorRow)) tiles.push({ frame: 'ts01_neon_seta_0', col, row: context.doorRow });
  }
  return tiles;
}

export function emblemCenter(context: DecorContext): Cell | null {
  const col = Math.floor(context.size.cols / 2);
  const row = Math.floor(context.size.rows / 2);
  for (let dy = -EMBLEM_HALF; dy <= EMBLEM_HALF; dy++) {
    for (let dx = -EMBLEM_HALF; dx <= EMBLEM_HALF; dx++) {
      if (covers(context.obstacles, col + dx, row + dy)) return null;
    }
  }
  return { col, row };
}

export function ventCells(context: DecorContext): Cell[] {
  const { cols, rows } = context.size;
  const cells: Cell[] = [];
  const edge = (col: number, row: number) => col === 1 || col === cols - 2 || row === rows - 2;
  for (let row = 1; row < rows - 1 && cells.length < MAX_VENTS; row++) {
    for (let col = 1; col < cols - 1 && cells.length < MAX_VENTS; col++) {
      if (!edge(col, row) || !isOpenFloor(col, row, context)) continue;
      if (cellPick(col, row, VENT_ONE_IN, context.salt + 1) === 0) cells.push({ col, row });
    }
  }
  return cells;
}

export function machineSlots(cols: number): { col: number; kind: MachineKind }[] {
  const busy = new Set(wallFixtures(cols).map((f) => f.col));
  const candidates = [2, ...torchCols(cols).map((c) => c + 1), cols - 3];
  const free = candidates.filter((col, i) => col > 0 && col < cols - 1 && !busy.has(col) && candidates.indexOf(col) === i);
  return free.map((col, i) => ({ col, kind: MACHINE_KINDS[i % MACHINE_KINDS.length] }));
}

export function extrasReservedCells(context: DecorContext): Set<string> {
  const cells: Cell[] = [...neonRingTiles(context), ...exitArrowTiles(context), ...ventCells(context)];
  const emblem = emblemCenter(context);
  if (emblem) {
    for (let dy = -EMBLEM_HALF; dy <= EMBLEM_HALF; dy++) {
      for (let dx = -EMBLEM_HALF; dx <= EMBLEM_HALF; dx++) cells.push({ col: emblem.col + dx, row: emblem.row + dy });
    }
  }
  return new Set(cells.map(({ col, row }) => cellKey(col, row)));
}
