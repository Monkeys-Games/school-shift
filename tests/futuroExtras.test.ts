import { describe, expect, it } from 'vitest';
import type { DecorContext } from '@/core/arenaDecor';
import { emblemCenter, exitArrowTiles, extrasReservedCells, machineSlots, neonRingTiles, ventCells } from '@/core/futuroExtras';

const SIZE = { cols: 30, rows: 17, marginCols: 4, marginRows: 3 };
const CONTEXT: DecorContext = { size: SIZE, obstacles: [], doorRow: 8, salt: 5 };

describe('Futuro floor neon', () => {
  it('draws a closed neon ring inside the arena with four corners', () => {
    const ring = neonRingTiles(CONTEXT);
    expect(ring.filter((t) => t.frame.startsWith('ts01_neon_canto_'))).toHaveLength(4);
    expect(ring.find((t) => t.col === 2 && t.row === 2)?.frame).toBe('ts01_neon_canto_0');
    expect(ring.find((t) => t.col === 27 && t.row === 14)?.frame).toBe('ts01_neon_canto_2');
    expect(ring.filter((t) => t.row === 2 && t.frame === 'ts01_neon_h_0')).toHaveLength(24);
  });

  it('opens the ring in front of both doors', () => {
    const ring = neonRingTiles(CONTEXT);
    for (const row of [7, 8, 9]) {
      expect(ring.some((t) => t.row === row && (t.col === 2 || t.col === 27))).toBe(false);
    }
  });

  it('never draws neon under an obstacle', () => {
    const pillar = { x: 10, y: 2, w: 1, h: 3, tipo: 'alto' as const };
    expect(neonRingTiles({ ...CONTEXT, obstacles: [pillar] }).some((t) => t.col === 10 && t.row === 2)).toBe(false);
  });

  it('points neon arrows to the exit on the door row', () => {
    const arrows = exitArrowTiles(CONTEXT);
    expect(arrows).toHaveLength(2);
    expect(arrows.every((t) => t.row === 8 && t.col > 20)).toBe(true);
  });
});

describe('Futuro emblem, vents and machines', () => {
  it('puts the hologram emblem in the center when the floor is free', () => {
    expect(emblemCenter(CONTEXT)).toEqual({ col: 15, row: 8 });
    const pillar = { x: 15, y: 7, w: 1, h: 3, tipo: 'alto' as const };
    expect(emblemCenter({ ...CONTEXT, obstacles: [pillar] })).toBeNull();
  });

  it('places at most three steam vents along the edges', () => {
    const vents = ventCells(CONTEXT);
    expect(vents.length).toBeGreaterThan(0);
    expect(vents.length).toBeLessThanOrEqual(3);
    expect(vents.every(({ col, row }) => col === 1 || col === 28 || row === 15)).toBe(true);
  });

  it('stands machines on the parapet away from torches and billboards', () => {
    const slots = machineSlots(30);
    expect(slots.length).toBeGreaterThanOrEqual(3);
    expect(slots.map((s) => s.col)).not.toContain(5);
    expect(slots.map((s) => s.col)).not.toContain(8);
    expect(new Set(slots.map((s) => s.kind)).size).toBe(3);
  });

  it('keeps the regular decals off the neon, the emblem and the vents', () => {
    const reserved = extrasReservedCells(CONTEXT);
    expect(reserved.has('2,2')).toBe(true);
    expect(reserved.has('15,8')).toBe(true);
    expect(reserved.has('14,7')).toBe(true);
  });
});
