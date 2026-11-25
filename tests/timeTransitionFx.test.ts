import { describe, expect, it } from 'vitest';
import { BALANCE } from '@/config/balance';
import { returnHueStartDegrees, transitionFxFrame, type TransitionFxRequest } from '@/core/timeTransitionFx';

const FX = BALANCE.timeShift.transitionFx;

function frame(overrides: Partial<TransitionFxRequest>) {
  return transitionFxFrame({ direction: 'exit', progress: 0, reduceFlashes: false, hueStartDegrees: 0, ...overrides });
}

describe('time transition fx (GDD 3.2.3)', () => {
  describe('exit', () => {
    it('starts in full color with no aberration', () => {
      expect(frame({ progress: 0 })).toEqual({ desaturation: 0, aberration: 0, hueDegrees: 0 });
    });

    it('is fully desaturated once the brake phase ends', () => {
      expect(frame({ progress: FX.exitBrakeFraction }).desaturation).toBe(1);
      expect(frame({ progress: 1 }).desaturation).toBe(1);
    });

    it('peaks the aberration mid-transition and fades it out at the end', () => {
      expect(frame({ progress: 0.5 }).aberration).toBeCloseTo(FX.exitAberration);
      expect(frame({ progress: 1 }).aberration).toBeCloseTo(0);
    });

    it('keeps aberration lighter than on the return', () => {
      expect(FX.exitAberration).toBeLessThan(FX.returnAberration);
    });
  });

  describe('return', () => {
    const hueStartDegrees = 40;

    it('starts gray, hue-shifted and with the strongest aberration', () => {
      expect(frame({ direction: 'return', progress: 0, hueStartDegrees })).toEqual({
        desaturation: 1,
        aberration: FX.returnAberration,
        hueDegrees: hueStartDegrees,
      });
    });

    it('brings the era palette back by the end of the color phase', () => {
      const f = frame({ direction: 'return', progress: FX.returnColorFraction, hueStartDegrees });
      expect(f.desaturation).toBe(0);
      expect(f.hueDegrees).toBe(0);
    });

    it('ends clean', () => {
      expect(frame({ direction: 'return', progress: 1, hueStartDegrees })).toEqual({ desaturation: 0, aberration: 0, hueDegrees: 0 });
    });
  });

  describe('reduce flashes', () => {
    it('is a plain fade with no aberration or hue shift', () => {
      for (const progress of [0, 0.25, 0.5, 1]) {
        const exit = frame({ progress, reduceFlashes: true, hueStartDegrees: 180 });
        const back = frame({ direction: 'return', progress, reduceFlashes: true, hueStartDegrees: 180 });
        expect(exit).toEqual({ desaturation: progress, aberration: 0, hueDegrees: 0 });
        expect(back).toEqual({ desaturation: 1 - progress, aberration: 0, hueDegrees: 0 });
      }
    });
  });

  it('clamps progress outside 0..1', () => {
    expect(frame({ progress: -1 })).toEqual(frame({ progress: 0 }));
    expect(frame({ progress: 2 })).toEqual(frame({ progress: 1 }));
  });

  it('never leaves desaturation or aberration out of range along the curve', () => {
    for (const direction of ['exit', 'return'] as const) {
      for (let i = 0; i <= 100; i++) {
        const f = frame({ direction, progress: i / 100, hueStartDegrees: 180 });
        expect(f.desaturation).toBeGreaterThanOrEqual(0);
        expect(f.desaturation).toBeLessThanOrEqual(1);
        expect(f.aberration).toBeGreaterThanOrEqual(0);
      }
    }
  });

  describe('return hue start', () => {
    it('shifts the eras toward opposite directions', () => {
      expect(returnHueStartDegrees('PASSADO', false)).toBe(FX.returnHueDegrees);
      expect(returnHueStartDegrees('FUTURO', false)).toBe(-FX.returnHueDegrees);
    });

    it('uses the full red-blue swing when the Convergence flips the era', () => {
      expect(returnHueStartDegrees('PASSADO', true)).toBe(180);
      expect(returnHueStartDegrees('FUTURO', true)).toBe(180);
    });
  });
});
