import { describe, expect, it } from 'vitest';
import { BOSS_BAR_FADED_ALPHA, bossBarTargetAlpha, stepAlpha } from '@/core/bossBarFade';

const BAR = { x: 100, y: -30, width: 240, height: 25 };

describe('boss bar fade', () => {
  it('stays solid while nobody is under the bar', () => {
    expect(bossBarTargetAlpha(BAR, [{ x: 100, y: 40, width: 16, height: 32 }])).toBe(1);
  });

  it('fades when a sprite reaches under the bar', () => {
    expect(bossBarTargetAlpha(BAR, [{ x: 200, y: -12, width: 16, height: 32 }])).toBe(BOSS_BAR_FADED_ALPHA);
  });

  it('ignores a sprite that only touches the bar edge', () => {
    expect(bossBarTargetAlpha(BAR, [{ x: 200, y: -5, width: 16, height: 32 }])).toBe(1);
  });

  it('eases toward the target over a few frames instead of popping', () => {
    const next = stepAlpha(1, BOSS_BAR_FADED_ALPHA, 16);
    expect(next).toBeLessThan(1);
    expect(next).toBeGreaterThan(BOSS_BAR_FADED_ALPHA);
    expect(stepAlpha(next, BOSS_BAR_FADED_ALPHA, 1000)).toBe(BOSS_BAR_FADED_ALPHA);
    expect(stepAlpha(BOSS_BAR_FADED_ALPHA, 1, 1000)).toBe(1);
  });
});
