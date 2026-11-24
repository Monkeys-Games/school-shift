import { describe, expect, it } from 'vitest';
import { COLOR_FILTERS, correctionMatrix, isColorFilter, multiply, simulationMatrix, toColorMatrix20, transform, type Rgb } from '@/core/colorFilters';

const RED: Rgb = [0.85, 0.2, 0.2];
const GREEN: Rgb = [0.25, 0.65, 0.25];
const BLUE: Rgb = [0.2, 0.35, 0.85];
const YELLOW: Rgb = [0.85, 0.8, 0.25];

const distance = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

function seenAfterCorrection(filter: (typeof COLOR_FILTERS)[number], color: Rgb): Rgb {
  return transform(multiply(simulationMatrix(filter), correctionMatrix(filter)), color);
}

describe('colorFilters (GDD 14.4)', () => {
  it('leaves the picture untouched when the filter is off', () => {
    expect(transform(correctionMatrix('nenhum'), RED)).toEqual(RED);
  });

  it.each(['protanopia', 'deuteranopia', 'tritanopia'] as const)('keeps white and grey neutral under %s', (filter) => {
    for (const grey of [1, 0.5]) {
      const corrected = transform(correctionMatrix(filter), [grey, grey, grey]);
      for (const channel of corrected) expect(channel).toBeCloseTo(grey, 1);
    }
  });

  it.each(['protanopia', 'deuteranopia'] as const)('pulls red and green apart for a viewer with %s', (filter) => {
    const before = distance(transform(simulationMatrix(filter), RED), transform(simulationMatrix(filter), GREEN));
    const after = distance(seenAfterCorrection(filter, RED), seenAfterCorrection(filter, GREEN));
    expect(after).toBeGreaterThan(before);
  });

  it('pulls blue and green apart for a viewer with tritanopia', () => {
    const before = distance(transform(simulationMatrix('tritanopia'), BLUE), transform(simulationMatrix('tritanopia'), GREEN));
    const after = distance(seenAfterCorrection('tritanopia', BLUE), seenAfterCorrection('tritanopia', GREEN));
    expect(after).toBeGreaterThan(before);
    expect(distance(seenAfterCorrection('tritanopia', YELLOW), YELLOW)).toBeLessThan(0.5);
  });

  it('expands to the 4x5 layout of a WebGL color matrix with no offsets', () => {
    const matrix = toColorMatrix20(correctionMatrix('protanopia'));
    expect(matrix).toHaveLength(20);
    expect([matrix[4], matrix[9], matrix[14], matrix[18], matrix[19]]).toEqual([0, 0, 0, 1, 0]);
  });

  it('recognizes only the saved filter names', () => {
    expect(COLOR_FILTERS.every(isColorFilter)).toBe(true);
    expect(isColorFilter('sepia')).toBe(false);
  });
});
