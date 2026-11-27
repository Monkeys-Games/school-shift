import { describe, expect, it } from 'vitest';
import { floorDecals, torchCols, wallFixtureTiles, wallFixtures, type DecorContext } from '@/core/arenaDecor';
import type { ArenaObstacle } from '@/core/arenaTiles';

const SIZE = { cols: 30, rows: 17, marginCols: 4, marginRows: 3 };
const PILLAR: ArenaObstacle = { x: 15, y: 7, w: 1, h: 3, tipo: 'alto' };

function context(obstacles: ArenaObstacle[] = [], salt = 0): DecorContext {
  return { size: SIZE, obstacles, doorRow: 8, salt };
}

describe('back wall fixtures', () => {
  it('places the torches in mirrored pairs around the center of the wall', () => {
    const cols = torchCols(SIZE.cols);
    expect(cols).toEqual([5, 11, 18, 24]);
    for (const col of cols) expect(cols).toContain(SIZE.cols - 1 - col);
  });

  it('hangs a banner between each pair of neighbouring torches', () => {
    const banners = wallFixtures(SIZE.cols).filter((f) => f.kind === 'banner').map((f) => f.col);
    expect(banners).toEqual([8, 14, 15, 21]);
  });

  it('splits each banner into a top and a bottom tile stacked on the wall face', () => {
    const tiles = wallFixtureTiles(SIZE.cols).filter((t) => t.col === 8);
    expect(tiles).toEqual([
      { frame: 'pr05_estandarte_0', col: 8, row: -2 },
      { frame: 'pr05_estandarte_1', col: 8, row: -1 },
    ]);
  });

  it('keeps torches away from the corners on narrow rooms', () => {
    expect(torchCols(8).every((col) => col >= 2 && col <= 5)).toBe(true);
  });
});

describe('floor decals', () => {
  const inside = (col: number, row: number) => col >= 1 && col <= SIZE.cols - 2 && row >= 1 && row <= SIZE.rows - 2;

  it('only decorates floor cells inside the room', () => {
    expect(floorDecals(context()).every(({ col, row }) => inside(col, row))).toBe(true);
  });

  it('puts cobwebs in the two corners under the back wall', () => {
    const decals = floorDecals(context());
    expect(decals).toContainEqual({ frame: 'pr05_teia_0', col: 1, row: 1 });
    expect(decals).toContainEqual({ frame: 'pr05_teia_1', col: 28, row: 1 });
  });

  it('keeps the door lanes and the cells around obstacles clean', () => {
    const decals = floorDecals(context([PILLAR]));
    const nearPillar = decals.filter(({ col, row }) => col >= 14 && col <= 16 && row >= 6 && row <= 10);
    const inDoorLane = decals.filter(({ col, row }) => Math.abs(row - 8) <= 1 && (col <= 3 || col >= 26));
    expect(nearPillar).toEqual([]);
    expect(inDoorLane).toEqual([]);
  });

  it('concentrates wear near the walls and leaves the combat center mostly clear', () => {
    const decals = floorDecals(context());
    const edge = decals.filter(({ col, row }) => Math.min(col - 1, 28 - col, row - 1, 15 - row) === 0).length;
    const center = decals.filter(({ col, row, frame }) => Math.min(col - 1, 28 - col, row - 1, 15 - row) >= 4 && !frame.startsWith('pr05_giz'));
    expect(edge).toBeGreaterThan(center.length * 2);
  });

  it('draws exactly two chalk doodles per room', () => {
    expect(floorDecals(context()).filter((d) => d.frame.startsWith('pr05_giz_'))).toHaveLength(2);
  });

  it('decorates each room differently but the same room the same way every time', () => {
    expect(floorDecals(context([], 7))).toEqual(floorDecals(context([], 7)));
    expect(floorDecals(context([], 7))).not.toEqual(floorDecals(context([], 8)));
  });
});
