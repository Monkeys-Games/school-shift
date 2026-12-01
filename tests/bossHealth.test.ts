import { describe, expect, it } from 'vitest';
import { bossHealthFraction, phaseMarkers } from '@/core/bossHealth';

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

describe('phaseMarkers', () => {
  it('marks a phase as passed once health drops to its threshold', () => {
    expect(phaseMarkers([0.66, 0.33], 0.5)).toEqual([
      { fraction: 0.66, passed: true },
      { fraction: 0.33, passed: false },
    ]);
  });

  it('skips thresholds at the ends of the bar', () => {
    expect(phaseMarkers([0, 0.5, 1], 1)).toEqual([{ fraction: 0.5, passed: false }]);
  });
});
