import { describe, expect, it } from 'vitest';
import { arenaGroundTiles, groundFrameAt, obstacleTiles, type ArenaSize } from '@/core/arenaTiles';

const WALL_FACE = /^ts02_parede_(frente_\d|rachada_0|musgo_0|falha_0)$/;
const SIZE: ArenaSize = { cols: 30, rows: 17, marginCols: 4, marginRows: 3 };

describe('arena ground tiles (TS01/TS02)', () => {
  it('covers the room plus the margin around it, one tile per cell', () => {
    const tiles = arenaGroundTiles(SIZE);
    expect(tiles).toHaveLength((30 + 8) * (17 + 6));
    expect(new Set(tiles.map((t) => `${t.col},${t.row}`)).size).toBe(tiles.length);
  });

  it('fills everything outside the room with dungeon rock', () => {
    expect(groundFrameAt(-1, 5, SIZE)).toMatch(/^ts01_masmorra_\d$/);
    expect(groundFrameAt(10, 17, SIZE)).toMatch(/^ts01_masmorra_\d$/);
  });

  it('shows the brick face on the top wall and the wall top on the other walls', () => {
    expect(groundFrameAt(10, 0, SIZE)).toMatch(WALL_FACE);
    expect(groundFrameAt(0, 0, SIZE)).toMatch(/^ts02_parede_topo_\d$/);
    expect(groundFrameAt(29, 8, SIZE)).toMatch(/^ts02_parede_topo_\d$/);
    expect(groundFrameAt(10, 16, SIZE)).toMatch(/^ts02_parede_topo_\d$/);
  });

  it('raises the back wall above the room with a brick face capped by the wall top', () => {
    expect(groundFrameAt(10, -1, SIZE)).toMatch(WALL_FACE);
    expect(groundFrameAt(10, -2, SIZE)).toMatch(WALL_FACE);
    expect(groundFrameAt(10, -3, SIZE)).toMatch(/^ts02_parede_topo_\d$/);
    expect(groundFrameAt(-1, -2, SIZE)).toMatch(/^ts01_masmorra_\d$/);
  });

  it('mixes cracked, mossy and broken bricks into the wall face', () => {
    const faces = new Set(Array.from({ length: 30 }, (_, col) => groundFrameAt(col, 0, SIZE)));
    expect(faces.size).toBeGreaterThan(2);
  });

  it('casts the wall shadow on the floor next to the top and left walls', () => {
    expect(groundFrameAt(1, 1, SIZE)).toBe('ts01_piso_sombra_2');
    expect(groundFrameAt(10, 1, SIZE)).toBe('ts01_piso_sombra_0');
    expect(groundFrameAt(1, 10, SIZE)).toBe('ts01_piso_sombra_1');
    expect(groundFrameAt(10, 10, SIZE)).toMatch(/^ts01_piso_\d$/);
  });

  it('picks the same tile for the same cell every time', () => {
    expect(arenaGroundTiles(SIZE)).toEqual(arenaGroundTiles(SIZE));
  });
});

describe('obstacle tiles (PR01)', () => {
  it('draws a tall obstacle as a pillar with its top on the first row', () => {
    const tiles = obstacleTiles({ x: 4, y: 3, w: 2, h: 3, tipo: 'alto' });
    expect(tiles).toHaveLength(6);
    expect(tiles.filter((t) => t.row === 3).every((t) => t.frame === 'pr01_pilar_topo_0')).toBe(true);
    expect(tiles.filter((t) => t.row > 3).every((t) => t.frame === 'pr01_pilar_corpo_0')).toBe(true);
  });

  it('draws a low obstacle as one coherent pile: rubble or storage', () => {
    const tiles = obstacleTiles({ x: 2, y: 2, w: 4, h: 2, tipo: 'baixo' });
    expect(tiles).toHaveLength(8);
    const rubble = tiles.every((t) => /^pr01_pedras_\d$/.test(t.frame));
    const storage = tiles.every((t) => /^pr01_(caixote|barril|feno)_0$/.test(t.frame));
    expect(rubble || storage).toBe(true);
  });
});

