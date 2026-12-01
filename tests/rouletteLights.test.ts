import { describe, expect, it } from 'vitest';
import { CHASE_SPACING, isBulbLit } from '@/core/rouletteLights';

describe('isBulbLit', () => {
  it('lights one bulb in every group of three', () => {
    const lit = Array.from({ length: 9 }, (_, i) => isBulbLit(i, 0));
    expect(lit.filter(Boolean)).toHaveLength(9 / CHASE_SPACING);
    expect(lit[0]).toBe(true);
    expect(lit[1]).toBe(false);
  });

  it('moves the lit bulbs forward one position per step', () => {
    expect(isBulbLit(1, 1)).toBe(true);
    expect(isBulbLit(0, 1)).toBe(false);
  });

  it('keeps chasing when the step goes past the bulb count or below zero', () => {
    expect(isBulbLit(2, 302)).toBe(true);
    expect(isBulbLit(2, -1)).toBe(true);
  });
});
