import { describe, expect, it } from 'vitest';
import { LOGO_MOTION, isLogoBlinking, logoOffsetY, logoShadowScale } from '@/core/logoMotion';

describe('logoOffsetY', () => {
  it('starts above its resting place and drops in', () => {
    expect(logoOffsetY(0)).toBe(-LOGO_MOTION.dropHeightPx);
  });

  it('lands exactly on its resting place when the drop ends', () => {
    expect(logoOffsetY(LOGO_MOTION.dropMs)).toBeCloseTo(0);
  });

  it('floats gently within the amplitude after landing', () => {
    for (let ms = LOGO_MOTION.dropMs; ms < LOGO_MOTION.dropMs + LOGO_MOTION.floatPeriodMs; ms += 50) {
      expect(Math.abs(logoOffsetY(ms))).toBeLessThanOrEqual(LOGO_MOTION.floatAmplitudePx);
    }
  });

  it('rises during the first half of each float', () => {
    expect(logoOffsetY(LOGO_MOTION.dropMs + LOGO_MOTION.floatPeriodMs / 4)).toBeCloseTo(-LOGO_MOTION.floatAmplitudePx);
  });
});

describe('logoShadowScale', () => {
  it('keeps the full shadow when the logo rests', () => {
    expect(logoShadowScale(0)).toBe(1);
  });

  it('shrinks the shadow as the logo rises', () => {
    expect(logoShadowScale(-LOGO_MOTION.floatAmplitudePx)).toBeLessThan(1);
  });

  it('never shrinks the shadow below the minimum during the drop', () => {
    expect(logoShadowScale(-LOGO_MOTION.dropHeightPx)).toBe(LOGO_MOTION.minShadowScale);
  });
});

describe('isLogoBlinking', () => {
  it('keeps the eyes open while dropping', () => {
    expect(isLogoBlinking(LOGO_MOTION.dropMs / 2)).toBe(false);
  });

  it('keeps the eyes open right after landing', () => {
    expect(isLogoBlinking(LOGO_MOTION.dropMs + 10)).toBe(false);
  });

  it('blinks briefly at the end of each cycle', () => {
    const blinkAt = LOGO_MOTION.dropMs + LOGO_MOTION.blinkEveryMs - LOGO_MOTION.blinkMs / 2;
    expect(isLogoBlinking(blinkAt)).toBe(true);
    expect(isLogoBlinking(blinkAt + LOGO_MOTION.blinkMs)).toBe(false);
  });
});
