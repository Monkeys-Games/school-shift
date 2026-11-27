import { describe, expect, it } from 'vitest';
import { HURTBOX, hurtboxFromFeet, muzzlePoint, rectHitsCircle } from '@/core/bodyAnchors';
import { depthForAirborne, depthForFeet } from '@/core/depthSort';

describe('hurtbox', () => {
  it('stands on the feet and covers legs and torso', () => {
    const box = hurtboxFromFeet(100, 156);
    expect(box.y + box.height).toBe(156);
    expect(box.height).toBe(HURTBOX.height);
    expect(box.x + box.width / 2).toBe(100);
  });

  it('is hit by a shot at chest height, not only at the feet', () => {
    const box = hurtboxFromFeet(100, 156);
    expect(rectHitsCircle(box, 100, 140, 3)).toBe(true);
    expect(rectHitsCircle(box, 100, 155, 3)).toBe(true);
    expect(rectHitsCircle(box, 100, 120, 3)).toBe(false);
    expect(rectHitsCircle(box, 120, 145, 3)).toBe(false);
  });
});

describe('muzzle', () => {
  it('pushes attacks out of the body in the aim direction', () => {
    expect(muzzlePoint(100, 140, 0, -1).y).toBeLessThan(140 - 10);
    expect(muzzlePoint(100, 140, 1, 0).x).toBeGreaterThan(105);
  });
});

describe('airborne depth', () => {
  it('draws a shot flying above the hero behind the hero', () => {
    const heroFeet = 156;
    const shotAboveHead = 120;
    expect(depthForAirborne(shotAboveHead)).toBeLessThan(depthForFeet(heroFeet));
  });

  it('draws a shot flying below the hero in front of the hero', () => {
    expect(depthForAirborne(160)).toBeGreaterThan(depthForFeet(156));
  });
});
