import { describe, expect, it } from 'vitest';
import type { DecorContext } from '@/core/arenaDecor';
import { arenaMood, BOSS_DEPTH } from '@/core/arenaMood';
import { candleCells, carpetTiles, litTorchCols, moodFloorExtras, unlitTorchTiles, wallExtraTiles } from '@/core/arenaMoodDecor';

const SIZE = { cols: 30, rows: 17, marginCols: 4, marginRows: 3 };
const CONTEXT: DecorContext = { size: SIZE, obstacles: [], doorRow: 8, salt: 3 };

describe('mood decor', () => {
  it('lights every torch in the first rooms', () => {
    expect(litTorchCols(30, arenaMood(0))).toEqual([5, 11, 18, 24]);
    expect(unlitTorchTiles(30, arenaMood(0))).toEqual([]);
  });

  it('leaves the outer torches burnt out deeper in the dungeon', () => {
    expect(litTorchCols(30, arenaMood(4))).toEqual([11, 18]);
    expect(unlitTorchTiles(30, arenaMood(4)).map((t) => t.col)).toEqual([5, 24]);
  });

  it('hangs chains or claw marks next to the torches only after the first rooms', () => {
    expect(wallExtraTiles(30, arenaMood(0), 1)).toEqual([]);
    const extras = wallExtraTiles(30, arenaMood(4), 1);
    expect(extras.map((t) => t.col)).toEqual([3, 9, 20, 26]);
    expect(extras.every((t) => /^pr05_(correntes|garras)_0$/.test(t.frame))).toBe(true);
  });

  it('rolls a carpet from door to door in the boss room, around the obstacles', () => {
    const pillar = { x: 10, y: 8, w: 1, h: 1, tipo: 'alto' as const };
    const carpet = carpetTiles({ ...CONTEXT, obstacles: [pillar] }, arenaMood(BOSS_DEPTH));
    expect(carpet.some((t) => t.col === 10 && t.row === 8)).toBe(false);
    expect(carpet.filter((t) => t.row === 9)).toHaveLength(28);
    expect(carpetTiles(CONTEXT, arenaMood(3))).toEqual([]);
  });

  it('adds more candles as the rooms get darker', () => {
    expect(candleCells(CONTEXT, arenaMood(0))).toHaveLength(0);
    expect(candleCells(CONTEXT, arenaMood(2))).toHaveLength(2);
    expect(candleCells(CONTEXT, arenaMood(4))).toHaveLength(4);
  });

  it('scatters bones and skulls only in the deeper rooms', () => {
    expect(moodFloorExtras(CONTEXT, arenaMood(0), new Set())).toEqual([]);
    const extras = moodFloorExtras(CONTEXT, arenaMood(4), new Set());
    expect(extras.length).toBeGreaterThan(0);
    expect(extras.every((t) => /^pr05_(ossos_\d|cranio_0|mancha_0)$/.test(t.frame))).toBe(true);
  });
});
