import { describe, expect, it } from 'vitest';
import { groundFrameAt, type ArenaSize } from '@/core/arenaTiles';
import { buildingHeight, rooftopFrame } from '@/core/futuroRooftop';
import { themeTileFrame } from '@/core/arenaTheme';

const SIZE: ArenaSize = { cols: 30, rows: 17, marginCols: 4, marginRows: 6 };
const at = (col: number, row: number) => ({ frame: groundFrameAt(col, row, SIZE), col, row });

describe('Futuro rooftop', () => {
  it('turns the raised back wall into a skyline of buildings of different heights', () => {
    const heights = new Set(Array.from({ length: 30 }, (_, col) => buildingHeight(col)));
    expect(heights.size).toBeGreaterThan(1);
    for (let col = 0; col < 30; col++) {
      const height = buildingHeight(col);
      expect(rooftopFrame(at(col, -height))).toMatch(/^ts04_predio_topo_\d$/);
      if (height < 3) expect(rooftopFrame(at(col, -3))).toMatch(/^ts03_ceu_\d$/);
    }
  });

  it('puts a parapet with railing where the Passado has its back wall face', () => {
    expect(rooftopFrame(at(10, 0))).toMatch(/^ts04_parapeito_\d$/);
  });

  it('edges the sides and the front of the roof with a ledge', () => {
    expect(rooftopFrame(at(0, 8))).toMatch(/^ts04_parapeito_topo_\d$/);
    expect(rooftopFrame(at(12, 16))).toMatch(/^ts04_parapeito_topo_\d$/);
  });

  it('shows sky above the skyline and the city far below around the roof', () => {
    expect(rooftopFrame(at(10, -5))).toMatch(/^ts03_ceu_\d$/);
    expect(rooftopFrame(at(-2, 8))).toMatch(/^ts03_abismo_\d$/);
    expect(rooftopFrame(at(10, 19))).toMatch(/^ts03_abismo_\d$/);
  });

  it('leaves the floor to the plain theme mapping', () => {
    expect(rooftopFrame(at(10, 8))).toBeNull();
    expect(themeTileFrame(at(10, 8), 'futuro')).toMatch(/^ts03_piso_\d$/);
    expect(themeTileFrame(at(10, 0), 'passado')).toMatch(/^ts02_/);
  });
});
