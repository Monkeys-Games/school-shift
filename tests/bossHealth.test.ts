import { describe, expect, it } from 'vitest';
import { bossHealthFraction } from '@/core/bossHealth';

describe('bossHealthFraction', () => {
  it('is the remaining share of health', () => {
    expect(bossHealthFraction(400, 1600)).toBe(0.25);
  });

  it('empties the bar when the killing blow overshoots', () => {
    expect(bossHealthFraction(-50, 1600)).toBe(0);
  });

  it('never overfills the bar when healing passes the maximum', () => {
    expect(bossHealthFraction(1700, 1600)).toBe(1);
  });

  it('treats a boss without maximum health as empty', () => {
    expect(bossHealthFraction(10, 0)).toBe(0);
  });
});
